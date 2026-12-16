import dns from "node:dns";
import http from "node:http";
import https from "node:https";
import { isIP } from "node:net";
import { createBrotliDecompress, createGunzip, createInflate } from "node:zlib";
import { pipeline, type Readable } from "node:stream";

import { ConvertError } from "@/lib/errors";
import { isBlockedIp } from "@/lib/net-guard";

export type FetchPageOptions = {
  /** 요청 전체(redirect 포함)에 거는 시간 상한 */
  timeoutMs?: number;
  /** 읽는 본문 크기 상한(압축 해제 후) */
  maxBytes?: number;
  maxRedirects?: number;
  /** 연결해서는 안 되는 주소인지 판단한다. 테스트에서만 바꾼다. */
  isBlocked?: (ip: string) => boolean;
};

export const FETCH_TIMEOUT_MS = 10_000;
export const FETCH_MAX_BYTES = 5 * 1024 * 1024;
const MAX_REDIRECTS = 5;

class BlockedAddressError extends Error {
  code = "EBLOCKED";
}

/** 연결 시점에 주소를 해석하고 막아야 할 주소면 거절한다. 해석 이후 재해석이 없어 DNS rebinding도 막는다. */
function guardedLookup(isBlocked: (ip: string) => boolean): net_lookup {
  return (hostname, options, callback) => {
    dns.lookup(hostname, { all: true, verbatim: true }, (err, addresses) => {
      if (err) return callback(err, "", 0);
      if (addresses.some((a) => isBlocked(a.address))) {
        return callback(new BlockedAddressError(`blocked address for ${hostname}`), "", 0);
      }
      if ((options as { all?: boolean }).all) {
        return (callback as unknown as (e: null, a: dns.LookupAddress[]) => void)(null, addresses);
      }
      callback(null, addresses[0].address, addresses[0].family);
    });
  };
}
type net_lookup = NonNullable<http.RequestOptions["lookup"]>;

function charsetOf(contentType: string, head: Buffer): string {
  const fromHeader = /charset=["']?([\w-]+)/i.exec(contentType)?.[1];
  const fromMeta = /<meta[^>]+charset=["']?([\w-]+)/i.exec(head.subarray(0, 2048).toString("latin1"))?.[1];
  const label = (fromHeader ?? fromMeta ?? "utf-8").toLowerCase();
  try {
    new TextDecoder(label);
    return label;
  } catch {
    return "utf-8";
  }
}

function decompress(res: http.IncomingMessage): Readable {
  const encoding = res.headers["content-encoding"]?.toLowerCase();
  const inflater =
    encoding === "gzip" || encoding === "x-gzip"
      ? createGunzip()
      : encoding === "br"
        ? createBrotliDecompress()
        : encoding === "deflate"
          ? createInflate()
          : null;
  if (!inflater) return res;
  // pipeline은 원본 응답의 오류(시간 초과로 인한 중단 등)를 압축 해제 스트림에 전달한다.
  // pipe()를 쓰면 전달되지 않아 읽기가 끝나지 않고 처리하지 않은 error 이벤트도 남는다.
  return pipeline(res, inflater, () => {});
}

function requestOnce(url: URL, signal: AbortSignal, isBlocked: (ip: string) => boolean): Promise<http.IncomingMessage> {
  return new Promise((resolve, reject) => {
    const lib = url.protocol === "https:" ? https : http;
    const req = lib.request(
      url,
      {
        method: "GET",
        signal,
        lookup: guardedLookup(isBlocked),
        headers: {
          accept: "text/html,application/xhtml+xml;q=0.9,*/*;q=0.5",
          "accept-encoding": "gzip, br, deflate",
          "accept-language": "ko,en;q=0.8",
          "user-agent": "Mozilla/5.0 (compatible; feedme-clone/0.1; +markdown-converter)",
        },
      },
      resolve
    );
    req.on("error", reject);
    req.end();
  });
}

async function readBody(stream: Readable, maxBytes: number): Promise<Buffer> {
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of stream) {
    size += (chunk as Buffer).length;
    if (size > maxBytes) {
      stream.destroy();
      throw new ConvertError("fetch_failed", "response too large");
    }
    chunks.push(chunk as Buffer);
  }
  return Buffer.concat(chunks);
}

export async function fetchPage(
  rawUrl: string,
  options: FetchPageOptions = {}
): Promise<{ html: string; finalUrl: string }> {
  const {
    timeoutMs = FETCH_TIMEOUT_MS,
    maxBytes = FETCH_MAX_BYTES,
    maxRedirects = MAX_REDIRECTS,
    isBlocked = isBlockedIp,
  } = options;

  let url: URL;
  try {
    url = new URL(rawUrl);
  } catch {
    throw new ConvertError("invalid_url");
  }

  const signal = AbortSignal.timeout(timeoutMs);

  try {
    for (let hop = 0; hop <= maxRedirects; hop++) {
      if (url.protocol !== "http:" && url.protocol !== "https:") throw new ConvertError("invalid_url");
      // IP 리터럴은 lookup을 거치지 않으므로 여기서 먼저 검사한다.
      const bare = url.hostname.replace(/^\[|\]$/g, "");
      if (isIP(bare) && isBlocked(bare)) throw new ConvertError("forbidden_address");

      const res = await requestOnce(url, signal, isBlocked);
      const status = res.statusCode ?? 0;

      if (status >= 300 && status < 400 && res.headers.location) {
        res.resume();
        try {
          url = new URL(res.headers.location, url);
        } catch {
          throw new ConvertError("fetch_failed");
        }
        continue;
      }
      if (status < 200 || status >= 300) {
        res.resume();
        throw new ConvertError("fetch_failed", `status ${status}`);
      }

      const contentType = String(res.headers["content-type"] ?? "");
      if (contentType && !/html/i.test(contentType)) {
        res.resume();
        throw new ConvertError("not_html");
      }

      const body = await readBody(decompress(res), maxBytes);
      return { html: new TextDecoder(charsetOf(contentType, body)).decode(body), finalUrl: url.href };
    }
    throw new ConvertError("fetch_failed", "too many redirects");
  } catch (e) {
    if (e instanceof ConvertError) throw e;
    if ((e as { code?: string }).code === "EBLOCKED") throw new ConvertError("forbidden_address");
    throw new ConvertError("fetch_failed", e instanceof Error ? e.message : undefined);
  }
}

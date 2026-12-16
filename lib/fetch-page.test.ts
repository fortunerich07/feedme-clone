// @vitest-environment node
import http from "node:http";
import type { AddressInfo } from "node:net";
import { afterAll, beforeAll, expect, test } from "vitest";
import { ConvertError } from "@/lib/errors";
import { fetchPage } from "@/lib/fetch-page";

let server: http.Server;
let base: string;
const open = { isBlocked: () => false };

beforeAll(async () => {
  server = http.createServer((req, res) => {
    const path = req.url ?? "/";
    if (path === "/ok") {
      res.writeHead(200, { "content-type": "text/html; charset=utf-8" });
      res.end("<html><body>안녕</body></html>");
    } else if (path === "/euckr") {
      res.writeHead(200, { "content-type": "text/html" });
      // "한글" in EUC-KR
      res.end(Buffer.concat([Buffer.from('<meta charset="euc-kr">'), Buffer.from([0xc7, 0xd1, 0xb1, 0xdb])]));
    } else if (path === "/redirect") {
      res.writeHead(302, { location: "/ok" });
      res.end();
    } else if (path === "/loop") {
      res.writeHead(302, { location: "/loop" });
      res.end();
    } else if (path === "/to-metadata") {
      res.writeHead(302, { location: "http://169.254.169.254/latest/meta-data" });
      res.end();
    } else if (path === "/404") {
      res.writeHead(404, { "content-type": "text/html" });
      res.end("nope");
    } else if (path === "/pdf") {
      res.writeHead(200, { "content-type": "application/pdf" });
      res.end("%PDF");
    } else if (path === "/big") {
      res.writeHead(200, { "content-type": "text/html" });
      res.end("a".repeat(2000));
    } else if (path === "/slow-gzip") {
      res.writeHead(200, { "content-type": "text/html", "content-encoding": "gzip" });
      res.write(Buffer.from([0x1f, 0x8b, 0x08, 0x00]));
      // 압축 스트림을 끝내지 않는다
    } else if (path === "/slow") {
      res.writeHead(200, { "content-type": "text/html" });
      res.write("<html>");
      // 응답을 끝내지 않는다
    } else {
      res.writeHead(500);
      res.end();
    }
  });
  await new Promise<void>((r) => server.listen(0, "127.0.0.1", r));
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});
afterAll(() => {
  server.closeAllConnections();
  server.close();
});

const code = async (p: Promise<unknown>) => {
  try {
    await p;
  } catch (e) {
    return e instanceof ConvertError ? e.code : `other:${e}`;
  }
  return "no-error";
};

test("HTML 본문을 UTF-8로 읽는다", async () => {
  const r = await fetchPage(`${base}/ok`, open);
  expect(r.html).toContain("안녕");
});
test("meta charset이 euc-kr이면 그 인코딩으로 읽는다", async () => {
  const r = await fetchPage(`${base}/euckr`, open);
  expect(r.html).toContain("한글");
});
test("redirect를 따라가고 최종 주소를 돌려준다", async () => {
  const r = await fetchPage(`${base}/redirect`, open);
  expect(r.finalUrl).toBe(`${base}/ok`);
  expect(r.html).toContain("안녕");
});
test("redirect가 끝없이 이어지면 fetch_failed", async () => {
  expect(await code(fetchPage(`${base}/loop`, open))).toBe("fetch_failed");
});
test("redirect가 내부 주소로 향하면 forbidden_address", async () => {
  expect(
    await code(fetchPage(`${base}/to-metadata`, { isBlocked: (ip) => ip.startsWith("169.254.") }))
  ).toBe("forbidden_address");
});
test("4xx 응답은 fetch_failed", async () => {
  expect(await code(fetchPage(`${base}/404`, open))).toBe("fetch_failed");
});
test("HTML이 아니면 not_html", async () => {
  expect(await code(fetchPage(`${base}/pdf`, open))).toBe("not_html");
});
test("응답 크기 상한을 넘으면 fetch_failed", async () => {
  expect(await code(fetchPage(`${base}/big`, { ...open, maxBytes: 1000 }))).toBe("fetch_failed");
});
test("시간 상한을 넘으면 fetch_failed", async () => {
  expect(await code(fetchPage(`${base}/slow`, { ...open, timeoutMs: 200 }))).toBe("fetch_failed");
});
test("압축 응답이 도중에 멈춰도 시간 상한에서 fetch_failed로 끝난다", async () => {
  expect(await code(fetchPage(`${base}/slow-gzip`, { ...open, timeoutMs: 300 }))).toBe("fetch_failed");
}, 3000);
test("연결이 안 되면 fetch_failed", async () => {
  expect(await code(fetchPage("http://127.0.0.1:1/", open))).toBe("fetch_failed");
});
test("기본 설정에서는 loopback·사설 IP 리터럴을 거절한다", async () => {
  expect(await code(fetchPage(`${base}/ok`))).toBe("forbidden_address");
  expect(await code(fetchPage("http://192.168.0.12/admin"))).toBe("forbidden_address");
  expect(await code(fetchPage("http://[::1]/"))).toBe("forbidden_address");
  expect(await code(fetchPage("http://[::ffff:127.0.0.1]/"))).toBe("forbidden_address");
});
test("호스트 이름이 내부 주소로 해석되면 거절한다", async () => {
  expect(await code(fetchPage(`http://localhost:${new URL(base).port}/ok`))).toBe("forbidden_address");
});
test("http·https가 아니면 invalid_url", async () => {
  expect(await code(fetchPage("file:///etc/passwd", open))).toBe("invalid_url");
});

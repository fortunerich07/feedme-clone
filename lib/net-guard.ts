import { isIP } from "node:net";

function parseIpv4(ip: string): number[] {
  return ip.split(".").map(Number);
}

function isBlockedIpv4([a, b]: number[]): boolean {
  return (
    a === 0 || // 0.0.0.0/8
    a === 10 ||
    a === 127 ||
    (a === 100 && b >= 64 && b <= 127) || // CGNAT
    (a === 169 && b === 254) || // link-local, 클라우드 메타데이터 포함
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 168) ||
    (a === 192 && b === 0) || // 192.0.0.0/24, 192.0.2.0/24
    (a === 198 && (b === 18 || b === 19)) ||
    a >= 224 // multicast, reserved, broadcast
  );
}

/** "::ffff:7f00:1" 같은 IPv4-mapped 주소에서 IPv4 부분을 꺼낸다. */
function mappedIpv4(ip: string): number[] | null {
  const m = /^::ffff:(.+)$/i.exec(ip);
  if (!m) return null;
  const tail = m[1];
  if (isIP(tail) === 4) return parseIpv4(tail);
  const hex = /^([0-9a-f]{1,4}):([0-9a-f]{1,4})$/i.exec(tail);
  if (!hex) return null;
  const hi = parseInt(hex[1], 16);
  const lo = parseInt(hex[2], 16);
  return [hi >> 8, hi & 255, lo >> 8, lo & 255];
}

/** 서버가 연결해서는 안 되는 주소(loopback, 사설, link-local 등)인지 판단한다. IP가 아니면 막는다. */
export function isBlockedIp(ip: string): boolean {
  const family = isIP(ip);
  if (family === 4) return isBlockedIpv4(parseIpv4(ip));
  if (family !== 6) return true;

  const lower = ip.toLowerCase();
  const mapped = mappedIpv4(lower);
  if (mapped) return isBlockedIpv4(mapped);
  if (lower === "::" || lower === "::1") return true;
  const first = parseInt(lower.split(":")[0] || "0", 16);
  return (
    (first & 0xfe00) === 0xfc00 || // fc00::/7 unique local
    (first & 0xffc0) === 0xfe80 || // fe80::/10 link-local
    (first & 0xff00) === 0xff00 // multicast
  );
}

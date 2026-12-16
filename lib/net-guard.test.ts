import { expect, test } from "vitest";
import { isBlockedIp } from "@/lib/net-guard";

test.each([
  "127.0.0.1", "127.8.8.8", "10.0.0.1", "172.16.0.1", "172.31.255.255",
  "192.168.0.12", "169.254.169.254", "0.0.0.0", "100.64.0.1",
  "::1", "::", "fe80::1", "fc00::1", "fd12:3456::1",
  "::ffff:127.0.0.1", "::ffff:10.0.0.1", "::ffff:7f00:1",
  "224.0.0.1", "255.255.255.255",
])("%s 는 막는다", (ip) => {
  expect(isBlockedIp(ip)).toBe(true);
});

test.each(["93.184.216.34", "8.8.8.8", "172.32.0.1", "2606:4700:4700::1111", "::ffff:8.8.8.8"])(
  "%s 는 허용한다",
  (ip) => {
    expect(isBlockedIp(ip)).toBe(false);
  }
);

test("IP로 해석되지 않는 값은 막는다", () => {
  expect(isBlockedIp("not-an-ip")).toBe(true);
});

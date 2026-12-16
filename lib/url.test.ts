import { expect, test } from "vitest";
import { normalizeUrl } from "@/lib/url";

test("스킴 없는 입력에는 https://를 붙인다", () => {
  expect(normalizeUrl("example.com/post")).toBe("https://example.com/post");
});
test("http와 https는 그대로 통과한다", () => {
  expect(normalizeUrl("http://example.com/a")).toBe("http://example.com/a");
  expect(normalizeUrl("  https://example.com/a?x=1 ")).toBe("https://example.com/a?x=1");
});
test("포트가 붙은 호스트도 스킴 없이 처리한다", () => {
  expect(normalizeUrl("example.com:8080/x")).toBe("https://example.com:8080/x");
});
test("http·https가 아닌 스킴은 거절한다", () => {
  expect(normalizeUrl("ftp://example.com/a")).toBeNull();
  expect(normalizeUrl("javascript:alert(1)")).toBeNull();
  expect(normalizeUrl("mailto:a@example.com")).toBeNull();
  expect(normalizeUrl("file:///etc/passwd")).toBeNull();
});
test("URL 형식이 아니거나 비어 있으면 거절한다", () => {
  expect(normalizeUrl("")).toBeNull();
  expect(normalizeUrl("   ")).toBeNull();
  expect(normalizeUrl("그냥 문장입니다")).toBeNull();
  expect(normalizeUrl("localhostonly")).toBeNull();
});

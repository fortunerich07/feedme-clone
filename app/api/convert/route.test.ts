// @vitest-environment node
import { beforeEach, expect, test, vi } from "vitest";
import { ConvertError } from "@/lib/errors";

const convertUrl = vi.fn();
vi.mock("@/lib/convert", () => ({ convertUrl: (u: string) => convertUrl(u) }));

import { POST } from "@/app/api/convert/route";

const call = (body: unknown) =>
  POST(new Request("http://localhost/api/convert", { method: "POST", body: typeof body === "string" ? body : JSON.stringify(body) }));

beforeEach(() => {
  convertUrl.mockReset();
});

test("변환 결과를 JSON으로 돌려준다", async () => {
  convertUrl.mockResolvedValue({ url: "https://e.com/", title: "t", author: "", markdown: "m" });
  const res = await call({ url: "https://e.com/" });
  expect(res.status).toBe(200);
  expect(await res.json()).toEqual({ article: { url: "https://e.com/", title: "t", author: "", markdown: "m" } });
});
test("http(s)가 아닌 주소는 변환을 시도하지 않고 invalid_url", async () => {
  const res = await call({ url: "ftp://e.com/" });
  expect(res.status).toBe(400);
  expect(await res.json()).toEqual({ error: "invalid_url" });
  expect(convertUrl).not.toHaveBeenCalled();
});
test("본문이 JSON이 아니거나 url이 없으면 invalid_url", async () => {
  expect((await call("not json")).status).toBe(400);
  expect((await call({})).status).toBe(400);
  expect((await call({ url: 3 })).status).toBe(400);
});
test.each([
  ["forbidden_address", 403],
  ["fetch_failed", 502],
  ["not_html", 422],
  ["no_content", 422],
] as const)("%s 오류는 코드와 상태로 구분해 돌려준다", async (code, status) => {
  convertUrl.mockImplementation(async () => { throw new ConvertError(code); });
  const res = await call({ url: "https://e.com/" });
  expect(res.status).toBe(status);
  expect(await res.json()).toEqual({ error: code });
});
test("예상하지 못한 예외는 fetch_failed로 숨긴다", async () => {
  convertUrl.mockImplementation(async () => { throw new Error("boom"); });
  const res = await call({ url: "https://e.com/" });
  expect(await res.json()).toEqual({ error: "fetch_failed" });
});

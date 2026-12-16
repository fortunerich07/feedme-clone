import { beforeEach, expect, test, vi } from "vitest";

const state = vi.hoisted(() => ({
  claims: { sub: "user-a" } as { sub: string } | null,
  upsert: vi.fn(),
  result: { data: { id: "row-1" }, error: null } as { data: unknown; error: unknown },
}));

vi.mock("@/lib/supabase/server", () => ({
  createClient: async () => ({
    auth: { getClaims: async () => ({ data: state.claims ? { claims: state.claims } : null }) },
    from: () => ({
      upsert: (...args: unknown[]) => {
        state.upsert(...args);
        return { select: () => ({ single: async () => state.result }) };
      },
    }),
  }),
}));

import { POST } from "@/app/api/saved/route";

const article = { url: "https://blog.example.com/post", title: "제목", author: "작성자", markdown: "본문" };
const post = (body: unknown) =>
  POST(new Request("http://localhost/api/saved", { method: "POST", body: JSON.stringify(body) }));

beforeEach(() => {
  state.claims = { sub: "user-a" };
  state.upsert.mockReset();
  state.result = { data: { id: "row-1" }, error: null };
});

test("로그인하지 않은 저장 요청은 401로 거절하고 아무것도 쓰지 않는다", async () => {
  state.claims = null;
  const res = await post(article);
  expect(res.status).toBe(401);
  expect(state.upsert).not.toHaveBeenCalled();
});

test("올바른 요청은 (사용자, URL) 기준으로 upsert하고 id를 돌려준다", async () => {
  const res = await post(article);
  expect(res.status).toBe(200);
  expect(await res.json()).toEqual({ id: "row-1" });
  const [row, options] = state.upsert.mock.calls[0];
  expect(row).toMatchObject({ user_id: "user-a", ...article });
  expect(typeof row.saved_at).toBe("string");
  expect(options).toEqual({ onConflict: "user_id,url" });
});

test("본문이 잘못되면 400이고 쓰지 않는다", async () => {
  const res = await post({ ...article, markdown: "" });
  expect(res.status).toBe(400);
  expect(state.upsert).not.toHaveBeenCalled();
});

test("JSON이 아닌 본문도 400이다", async () => {
  const res = await POST(new Request("http://localhost/api/saved", { method: "POST", body: "not json" }));
  expect(res.status).toBe(400);
});

test("DB 오류는 500으로 알린다", async () => {
  state.result = { data: null, error: { message: "boom" } };
  const res = await post(article);
  expect(res.status).toBe(500);
});

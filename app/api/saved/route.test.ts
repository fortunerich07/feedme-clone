import { beforeEach, expect, test, vi } from "vitest";

const state = vi.hoisted(() => ({
  claims: { sub: "user-a" } as { sub: string } | null,
  upsert: vi.fn(),
  result: { data: { id: "row-1" }, error: null } as { data: unknown; error: unknown },
  eq: [] as [string, unknown][],
  found: { data: null, error: null } as { data: unknown; error: unknown },
}));

vi.mock("@/lib/supabase/server", () => ({
  createClient: async () => ({
    auth: { getClaims: async () => ({ data: state.claims ? { claims: state.claims } : null }) },
    from: () => ({
      select: () => {
        const q = {
          eq: (c: string, v: unknown) => {
            state.eq.push([c, v]);
            return q;
          },
          maybeSingle: async () => state.found,
        };
        return q;
      },
      upsert: (...args: unknown[]) => {
        state.upsert(...args);
        return { select: () => ({ single: async () => state.result }) };
      },
    }),
  }),
}));

import { GET, POST } from "@/app/api/saved/route";

const article = { url: "https://blog.example.com/post", title: "제목", author: "작성자", markdown: "본문" };
const post = (body: unknown) =>
  POST(new Request("http://localhost/api/saved", { method: "POST", body: JSON.stringify(body) }));

beforeEach(() => {
  state.claims = { sub: "user-a" };
  state.upsert.mockReset();
  state.result = { data: { id: "row-1" }, error: null };
  state.eq = [];
  state.found = { data: null, error: null };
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

const get = (url = "https://blog.example.com/post") =>
  GET(new Request(`http://localhost/api/saved?url=${encodeURIComponent(url)}`));

test("로그인하지 않은 조회는 401이다", async () => {
  state.claims = null;
  expect((await get()).status).toBe(401);
});

test("이미 저장한 URL이면 exists가 true이고, 정규화한 URL과 소유자로 좁혀 조회한다", async () => {
  state.found = { data: { id: "row-1" }, error: null };
  const res = await get("Blog.Example.com/post");
  expect(await res.json()).toEqual({ exists: true });
  expect(state.eq).toEqual([
    ["user_id", "user-a"],
    ["url", "https://blog.example.com/post"],
  ]);
});

test("저장하지 않은 URL이면 exists가 false이다", async () => {
  expect(await (await get()).json()).toEqual({ exists: false });
});

test("올바르지 않은 url 파라미터는 400이다", async () => {
  expect((await get("ftp://example.com/a")).status).toBe(400);
});

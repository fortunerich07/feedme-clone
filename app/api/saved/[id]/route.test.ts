import { beforeEach, expect, test, vi } from "vitest";

const state = vi.hoisted(() => ({
  claims: { sub: "user-a" } as { sub: string } | null,
  eq: [] as [string, unknown][],
  result: { data: [{ id: "row-1" }], error: null } as { data: unknown; error: unknown },
}));

vi.mock("@/lib/supabase/server", () => ({
  createClient: async () => ({
    auth: { getClaims: async () => ({ data: state.claims ? { claims: state.claims } : null }) },
    from: () => ({
      delete: () => {
        const q = {
          eq: (c: string, v: unknown) => {
            state.eq.push([c, v]);
            return q;
          },
          select: async () => state.result,
        };
        return q;
      },
    }),
  }),
}));

import { DELETE } from "@/app/api/saved/[id]/route";

const del = () =>
  DELETE(new Request("http://localhost/api/saved/row-1", { method: "DELETE" }), {
    params: Promise.resolve({ id: "row-1" }),
  });

beforeEach(() => {
  state.claims = { sub: "user-a" };
  state.eq = [];
  state.result = { data: [{ id: "row-1" }], error: null };
});

test("로그인하지 않은 삭제 요청은 401이다", async () => {
  state.claims = null;
  expect((await del()).status).toBe(401);
  expect(state.eq).toEqual([]);
});

test("본인 글 삭제는 id와 소유자로 좁혀 지우고 200을 준다", async () => {
  expect((await del()).status).toBe(200);
  expect(state.eq).toEqual([
    ["id", "row-1"],
    ["user_id", "user-a"],
  ]);
});

test("지워진 행이 없으면(남의 글이거나 이미 삭제) 404이다", async () => {
  state.result = { data: [], error: null };
  expect((await del()).status).toBe(404);
});

test("DB 오류는 500이다", async () => {
  state.result = { data: null, error: { message: "boom" } };
  expect((await del()).status).toBe(500);
});

import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";

import { SaveButton } from "@/components/save-button";

const article = { url: "https://blog.example.com/post", title: "제목", author: "작성자", markdown: "본문" };

type Handler = (init: RequestInit | undefined) => Response | Promise<Response> | Promise<never>;

/** GET(이미 저장했는지 조회)과 POST(저장)를 나눠 응답하는 fetch 목. */
function mockApi(handlers: { get?: Handler; post?: Handler }) {
  const fetchMock = vi.fn(async (_url: string, init?: RequestInit) => {
    const method = init?.method ?? "GET";
    const h = method === "POST" ? handlers.post : handlers.get;
    return h ? h(init) : new Response(JSON.stringify({ exists: false }), { status: 200 });
  });
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });
const posts = (m: ReturnType<typeof mockApi>) =>
  m.mock.calls.filter(([, init]) => (init as RequestInit | undefined)?.method === "POST");

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

test("로그인하지 않으면 저장 버튼 대신 로그인 안내와 로그인 버튼이 보이고 서버에 묻지 않는다", () => {
  const fetchMock = mockApi({});
  render(<SaveButton article={article} signedIn={false} />);
  expect(screen.queryByRole("button", { name: "저장" })).not.toBeInTheDocument();
  expect(screen.getByText("로그인하면 저장할 수 있습니다.")).toBeInTheDocument();
  expect(screen.getByRole("link", { name: "로그인" })).toHaveAttribute("href", "/auth/login");
  expect(fetchMock).not.toHaveBeenCalled();
});

test("저장을 누르면 글을 /api/saved로 보내고, 저장 중에는 중복 클릭이 막히며, 끝나면 저장됨을 알린다", async () => {
  let resolve!: (r: Response) => void;
  const fetchMock = mockApi({ post: () => new Promise<Response>((r) => (resolve = r)) });
  render(<SaveButton article={article} signedIn />);

  fireEvent.click(await screen.findByRole("button", { name: "저장" }));
  expect(screen.getByRole("button", { name: "저장 중" })).toBeDisabled();
  const [url, init] = posts(fetchMock)[0] as unknown as [string, RequestInit];
  expect(url).toBe("/api/saved");
  expect(JSON.parse(init.body as string)).toEqual(article);

  resolve(json({ id: "row-1" }));
  expect(await screen.findByText("저장됨")).toBeInTheDocument();
  expect(screen.getByRole("link", { name: "저장한 글 보기" })).toHaveAttribute("href", "/saved");
});

test("이미 저장한 글이면 '다시 저장(갱신)' 안내와 버튼을 보이고, 끝나면 갱신됨을 알린다", async () => {
  const fetchMock = mockApi({ get: () => json({ exists: true }), post: () => json({ id: "row-1" }) });
  render(<SaveButton article={article} signedIn />);

  expect(await screen.findByText(/이미 저장한 글입니다/)).toBeInTheDocument();
  expect(fetchMock.mock.calls[0][0]).toBe(`/api/saved?url=${encodeURIComponent(article.url)}`);
  fireEvent.click(screen.getByRole("button", { name: "다시 저장(갱신)" }));
  expect(await screen.findByText("갱신됨")).toBeInTheDocument();
});

test("저장에 실패하면 변환 내용이 남아 있음을 알리고 '다시 시도'로 재저장할 수 있다", async () => {
  let fail = true;
  const fetchMock = mockApi({ post: () => (fail ? json({}, 500) : json({ id: "row-1" })) });
  render(<SaveButton article={article} signedIn />);
  fireEvent.click(await screen.findByRole("button", { name: "저장" }));

  const alert = await screen.findByRole("alert");
  expect(alert).toHaveTextContent("저장하지 못했습니다");
  expect(alert).toHaveTextContent("변환한 내용은 그대로 남아 있습니다");
  fail = false;
  fireEvent.click(screen.getByRole("button", { name: "다시 시도" }));
  expect(await screen.findByText("저장됨")).toBeInTheDocument();
  expect(posts(fetchMock)).toHaveLength(2);
});

test("세션이 만료돼 401을 받으면 로그인 안내 문구를 보인다", async () => {
  mockApi({ post: () => json({}, 401) });
  render(<SaveButton article={article} signedIn />);
  fireEvent.click(await screen.findByRole("button", { name: "저장" }));
  expect(await screen.findByRole("alert")).toHaveTextContent("로그인");
});

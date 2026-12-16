import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";

import { SaveButton } from "@/components/save-button";

const article = { url: "https://blog.example.com/post", title: "제목", author: "작성자", markdown: "본문" };

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

test("로그인하지 않으면 저장 버튼 대신 로그인 안내와 링크가 보인다", () => {
  render(<SaveButton article={article} signedIn={false} />);
  expect(screen.queryByRole("button", { name: "저장" })).not.toBeInTheDocument();
  expect(screen.getByText("로그인하면 저장할 수 있습니다")).toBeInTheDocument();
  expect(screen.getByRole("link", { name: "로그인" })).toHaveAttribute("href", "/auth/login");
});

test("저장을 누르면 글을 /api/saved로 보내고, 저장 중에는 중복 클릭이 막히며, 끝나면 저장됨을 알린다", async () => {
  let resolve!: (r: Response) => void;
  const fetchMock = vi.fn(() => new Promise<Response>((r) => (resolve = r)));
  vi.stubGlobal("fetch", fetchMock);
  render(<SaveButton article={article} signedIn />);

  fireEvent.click(screen.getByRole("button", { name: "저장" }));
  const busy = screen.getByRole("button", { name: "저장 중" });
  expect(busy).toBeDisabled();
  const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
  expect(url).toBe("/api/saved");
  expect(init.method).toBe("POST");
  expect(JSON.parse(init.body as string)).toEqual(article);

  resolve(new Response(JSON.stringify({ id: "row-1" }), { status: 200 }));
  expect(await screen.findByText("저장됨")).toBeInTheDocument();
  expect(screen.getByRole("link", { name: "저장한 글 보기" })).toHaveAttribute("href", "/saved");
});

test("저장에 실패하면 알아볼 수 있는 문구를 보이고 다시 시도할 수 있다", async () => {
  vi.stubGlobal("fetch", vi.fn(async () => new Response("{}", { status: 500 })));
  render(<SaveButton article={article} signedIn />);
  fireEvent.click(screen.getByRole("button", { name: "저장" }));
  expect(await screen.findByRole("alert")).toHaveTextContent("저장하지 못했습니다");
  expect(screen.getByRole("button", { name: "저장" })).toBeEnabled();
});

test("세션이 만료돼 401을 받으면 로그인 안내 문구를 보인다", async () => {
  vi.stubGlobal("fetch", vi.fn(async () => new Response("{}", { status: 401 })));
  render(<SaveButton article={article} signedIn />);
  fireEvent.click(screen.getByRole("button", { name: "저장" }));
  expect(await screen.findByRole("alert")).toHaveTextContent("로그인");
});

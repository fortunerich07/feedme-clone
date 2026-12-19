import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";

import { Converter } from "@/components/converter";
import { LINK_LIMIT } from "@/lib/export";

const article = {
  url: "https://blog.example.com/post",
  title: "테스트 글",
  author: "홍길동",
  markdown: "첫 문단입니다.\n\n## 소제목\n\n- 하나\n- 둘\n\n<script>window.__pwned = 1</script>\n\n<img src=x onerror=\"window.__pwned = 2\">",
};

function mockApi(body: unknown, status = 200) {
  const fetchMock = vi.fn(async () => new Response(JSON.stringify(body), { status }));
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

async function convertWith(a = article, url = "https://blog.example.com/post") {
  mockApi({ article: a });
  fireEvent.change(screen.getByLabelText("페이지 URL"), { target: { value: url } });
  fireEvent.click(screen.getByRole("button", { name: "변환" }));
  await screen.findByRole("heading", { name: a.title || /./ });
}

let writeText: ReturnType<typeof vi.fn>;
let open: ReturnType<typeof vi.fn>;

beforeEach(() => {
  writeText = vi.fn(async () => {});
  Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
  open = vi.fn(() => null);
  vi.stubGlobal("open", open);
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

test("처음에는 안내 화면이 보이고 변환 버튼은 비활성이다", () => {
  render(<Converter />);
  expect(screen.getByText("변환한 본문이 여기에 표시됩니다")).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "변환" })).toBeDisabled();
  expect(screen.queryByRole("button", { name: "지우기" })).not.toBeInTheDocument();
});

test("http·https가 아닌 값은 서버에 요청하지 않고 입력란 옆에 오류를 보여 준다", () => {
  const fetchMock = mockApi({});
  render(<Converter />);
  fireEvent.change(screen.getByLabelText("페이지 URL"), { target: { value: "ftp://example.com/a" } });
  fireEvent.click(screen.getByRole("button", { name: "변환" }));
  expect(screen.getByText(/올바른 웹 주소를 입력하세요/)).toBeInTheDocument();
  expect(fetchMock).not.toHaveBeenCalled();
});

test("스킴 없는 입력은 https://를 붙여 요청하고, 변환 중에는 loading과 중복 실행 방지가 보인다", async () => {
  let resolve!: (r: Response) => void;
  const fetchMock = vi.fn(() => new Promise<Response>((r) => (resolve = r)));
  vi.stubGlobal("fetch", fetchMock);
  render(<Converter />);
  fireEvent.change(screen.getByLabelText("페이지 URL"), { target: { value: "example.com/post" } });
  fireEvent.submit(screen.getByLabelText("페이지 URL").closest("form")!);

  expect(JSON.parse((fetchMock.mock.calls[0] as unknown as [string, RequestInit])[1].body as string)).toEqual({
    url: "https://example.com/post",
  });
  expect(screen.getByLabelText("변환 중", { selector: "[aria-busy]" })).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "변환 중" })).toBeDisabled();
  fireEvent.submit(screen.getByLabelText("페이지 URL").closest("form")!);
  expect(fetchMock).toHaveBeenCalledTimes(1);

  await act(async () => resolve(new Response(JSON.stringify({ article }))));
  await screen.findByRole("heading", { name: "테스트 글" });
});

test("결과 헤더에 제목·저자·원본 링크를 보이고 본문은 Markdown으로 렌더링하며 raw HTML은 실행하지 않는다", async () => {
  render(<Converter />);
  await convertWith();
  expect(screen.getByText("홍길동")).toBeInTheDocument();
  const link = screen.getByRole("link", { name: /blog\.example\.com/ });
  expect(link).toHaveAttribute("href", article.url);
  expect(link).toHaveAttribute("target", "_blank");
  expect(screen.getByRole("heading", { level: 2, name: "소제목" })).toBeInTheDocument();
  expect(screen.getAllByRole("listitem")).toHaveLength(2);
  const body = document.querySelector('[data-slot="markdown-view"]')!;
  expect(body.querySelector("script")).toBeNull();
  expect(body.querySelector("img")).toBeNull();
  expect((window as unknown as { __pwned?: number }).__pwned).toBeUndefined();
});

test("저자가 없으면 저자 줄을 생략하고, 제목이 없으면 도메인을 제목으로 쓴다", async () => {
  render(<Converter />);
  mockApi({ article: { ...article, title: "", author: "" } });
  fireEvent.change(screen.getByLabelText("페이지 URL"), { target: { value: article.url } });
  fireEvent.click(screen.getByRole("button", { name: "변환" }));
  await screen.findByRole("heading", { name: "blog.example.com" });
  expect(screen.queryByText("홍길동")).not.toBeInTheDocument();
});

test.each([
  ["fetch_failed", "페이지를 가져오지 못했습니다", 502],
  ["not_html", "웹 페이지가 아닙니다", 422],
  ["no_content", "본문을 찾지 못했습니다", 422],
  ["forbidden_address", "이 주소는 변환할 수 없습니다", 403],
])("%s 오류는 구분되는 문구를 보이고 입력값을 유지한다", async (code, title, status) => {
  render(<Converter />);
  mockApi({ error: code }, status);
  fireEvent.change(screen.getByLabelText("페이지 URL"), { target: { value: "https://a.example.com/x" } });
  fireEvent.click(screen.getByRole("button", { name: "변환" }));
  expect(await screen.findByText(title)).toBeInTheDocument();
  expect(screen.getByLabelText("페이지 URL")).toHaveValue("https://a.example.com/x");
  expect(screen.getByRole("button", { name: "변환" })).toBeEnabled();
});

test("네트워크 오류도 가져오기 실패로 보여 준다", async () => {
  render(<Converter />);
  vi.stubGlobal("fetch", vi.fn(async () => { throw new TypeError("network"); }));
  fireEvent.change(screen.getByLabelText("페이지 URL"), { target: { value: "https://a.example.com/x" } });
  fireEvent.click(screen.getByRole("button", { name: "변환" }));
  expect(await screen.findByText("페이지를 가져오지 못했습니다")).toBeInTheDocument();
});

test("지우기는 입력·결과·프롬프트를 초기화하고 입력란에 포커스를 준다", async () => {
  render(<Converter />);
  await convertWith();
  fireEvent.click(screen.getByRole("button", { name: "직접 입력" }));
  fireEvent.change(screen.getByLabelText("직접 입력할 프롬프트"), { target: { value: "내 지시" } });
  fireEvent.click(screen.getByRole("button", { name: "지우기" }));

  expect(screen.getByLabelText("페이지 URL")).toHaveValue("");
  expect(screen.getByLabelText("페이지 URL")).toHaveFocus();
  expect(screen.getByText("변환한 본문이 여기에 표시됩니다")).toBeInTheDocument();
  expect(screen.queryByRole("heading", { name: "테스트 글" })).not.toBeInTheDocument();

  await convertWith();
  expect(screen.getByRole("button", { name: "없음" })).toHaveAttribute("aria-pressed", "true");
  expect(screen.queryByLabelText("직접 입력할 프롬프트")).not.toBeInTheDocument();
});

test("변환 중에 지우면 늦게 도착한 응답은 무시한다", async () => {
  let resolve!: (r: Response) => void;
  vi.stubGlobal("fetch", vi.fn((_u: string, init: RequestInit) => new Promise<Response>((r, rej) => {
    resolve = r;
    init.signal?.addEventListener("abort", () => rej(new DOMException("aborted", "AbortError")));
  })));
  render(<Converter />);
  fireEvent.change(screen.getByLabelText("페이지 URL"), { target: { value: article.url } });
  fireEvent.click(screen.getByRole("button", { name: "변환" }));
  fireEvent.click(screen.getByRole("button", { name: "지우기" }));
  await act(async () => resolve(new Response(JSON.stringify({ article }))));
  expect(screen.getByText("변환한 본문이 여기에 표시됩니다")).toBeInTheDocument();
});

test("복사는 머리말이 붙은 Markdown 원문 전체를 넣고 프롬프트는 붙이지 않는다", async () => {
  render(<Converter />);
  await convertWith();
  fireEvent.click(screen.getByRole("button", { name: "요약해줘" }));
  fireEvent.click(screen.getByRole("button", { name: "복사" }));
  await waitFor(() => expect(writeText).toHaveBeenCalled());
  expect(writeText).toHaveBeenCalledWith(`# 테스트 글\n\nSource: ${article.url}\n\n${article.markdown}`);
});

test("프롬프트 선택지는 다섯 개이고 직접 입력을 고르면 입력란이 나타나 포커스를 받는다", async () => {
  render(<Converter />);
  await convertWith();
  const group = screen.getByRole("group", { name: /앞에 붙일 프롬프트/ });
  expect(within(group).getAllByRole("button").map((r) => r.textContent)).toEqual([
    "없음", "요약해줘", "한국어로 번역해줘", "쉽게 설명해줘", "직접 입력",
  ]);
  fireEvent.click(screen.getByRole("button", { name: "직접 입력" }));
  await waitFor(() => expect(screen.getByLabelText("직접 입력할 프롬프트")).toHaveFocus());
  fireEvent.click(screen.getByRole("button", { name: "쉽게 설명해줘" }));
  expect(screen.queryByLabelText("직접 입력할 프롬프트")).not.toBeInTheDocument();
});

const decodedQ = (href: string) => new URL(href).searchParams.get("q");

test("짧은 본문은 선택한 프롬프트와 본문이 채워진 링크를 새 탭으로 연다", async () => {
  render(<Converter />);
  await convertWith({ ...article, markdown: "짧은 본문" });
  fireEvent.click(screen.getByRole("button", { name: "한국어로 번역해줘" }));
  fireEvent.click(screen.getByRole("button", { name: /ChatGPT로 열기/ }));
  const [href, target] = open.mock.calls[0];
  expect(href).toMatch(/^https:\/\/chatgpt\.com\/\?q=/);
  expect(target).toBe("_blank");
  expect(decodedQ(href)).toBe(`한국어로 번역해줘\n\n# 테스트 글\n\nSource: ${article.url}\n\n짧은 본문`);

  fireEvent.click(screen.getByRole("button", { name: /Claude로 열기/ }));
  expect(open.mock.calls[1][0]).toMatch(/^https:\/\/claude\.ai\/new\?q=/);
});

test("프롬프트를 고르지 않으면 본문만, 직접 입력이 비어 있으면 없음과 같다", async () => {
  render(<Converter />);
  await convertWith({ ...article, markdown: "짧은 본문" });
  fireEvent.click(screen.getByRole("button", { name: /Claude로 열기/ }));
  expect(decodedQ(open.mock.calls[0][0])).toBe(`# 테스트 글\n\nSource: ${article.url}\n\n짧은 본문`);
  fireEvent.click(screen.getByRole("button", { name: "직접 입력" }));
  fireEvent.click(screen.getByRole("button", { name: /Claude로 열기/ }));
  expect(decodedQ(open.mock.calls[1][0])).toBe(decodedQ(open.mock.calls[0][0]));
  fireEvent.change(screen.getByLabelText("직접 입력할 프롬프트"), { target: { value: "  핵심만  " } });
  fireEvent.click(screen.getByRole("button", { name: /Claude로 열기/ }));
  expect(decodedQ(open.mock.calls[2][0])?.startsWith("핵심만\n\n# 테스트 글")).toBe(true);
});

test("링크 한도를 넘으면 전체 텍스트를 복사하고 미리 연 탭을 빈 채팅으로 보낸다", async () => {
  const tab = { location: { href: "" }, close: vi.fn(), opener: {} };
  open.mockReturnValue(tab);
  const long = "가".repeat(LINK_LIMIT);
  render(<Converter />);
  await convertWith({ ...article, markdown: long });
  fireEvent.click(screen.getByRole("button", { name: "요약해줘" }));
  fireEvent.click(screen.getByRole("button", { name: /ChatGPT로 열기/ }));

  expect(open).toHaveBeenCalledWith("about:blank", "_blank");
  await waitFor(() => expect(tab.location.href).toBe("https://chatgpt.com/"));
  expect(writeText).toHaveBeenCalledWith(`요약해줘\n\n# 테스트 글\n\nSource: ${article.url}\n\n${long}`);
  expect(tab.opener).toBeNull();
  expect(await screen.findByText("본문을 복사했습니다")).toBeInTheDocument();
});

test("클립보드 쓰기가 실패하면 열어 둔 탭을 닫고 안내한다", async () => {
  const tab = { location: { href: "" }, close: vi.fn(), opener: {} };
  open.mockReturnValue(tab);
  writeText.mockRejectedValue(new Error("denied"));
  render(<Converter />);
  await convertWith({ ...article, markdown: "가".repeat(LINK_LIMIT) });
  fireEvent.click(screen.getByRole("button", { name: /Claude로 열기/ }));
  expect(await screen.findByText("클립보드에 복사하지 못했습니다")).toBeInTheDocument();
  expect(tab.close).toHaveBeenCalled();
  expect(tab.location.href).toBe("");
  expect(within(document.body).queryByText("본문을 복사했습니다")).not.toBeInTheDocument();
});

test("변환 결과 카드에서 로그인하지 않은 사용자는 로그인 안내를, 로그인한 사용자는 저장 버튼을 본다", async () => {
  render(<Converter />);
  await convertWith();
  expect(screen.getByText("로그인하면 저장할 수 있습니다.")).toBeInTheDocument();
  expect(screen.queryByRole("button", { name: "저장" })).not.toBeInTheDocument();
  cleanup();

  render(<Converter signedIn />);
  await convertWith();
  expect(screen.getByRole("button", { name: "저장" })).toBeInTheDocument();
});

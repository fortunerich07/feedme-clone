import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";

const router = vi.hoisted(() => ({ push: vi.fn(), refresh: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => router }));

import { DeleteSavedButton } from "@/components/delete-saved-button";

beforeEach(() => {
  router.push.mockReset();
  router.refresh.mockReset();
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

test("삭제를 눌러도 확인 전에는 요청을 보내지 않는다", () => {
  const fetchMock = vi.fn();
  vi.stubGlobal("fetch", fetchMock);
  render(<DeleteSavedButton id="row-1" title="제목" />);
  fireEvent.click(screen.getByRole("button", { name: "삭제: 제목" }));
  const dialog = screen.getByRole("dialog");
  expect(within(dialog).getByText(/되돌릴 수 없습니다/)).toBeInTheDocument();
  expect(fetchMock).not.toHaveBeenCalled();
});

test("취소하면 요청 없이 닫힌다", async () => {
  const fetchMock = vi.fn();
  vi.stubGlobal("fetch", fetchMock);
  render(<DeleteSavedButton id="row-1" title="제목" />);
  fireEvent.click(screen.getByRole("button", { name: "삭제: 제목" }));
  fireEvent.click(screen.getByRole("button", { name: "취소" }));
  await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  expect(fetchMock).not.toHaveBeenCalled();
});

test("확인하면 DELETE 요청 뒤 화면을 새로 고친다", async () => {
  const fetchMock = vi.fn(async () => new Response("{}", { status: 200 }));
  vi.stubGlobal("fetch", fetchMock);
  render(<DeleteSavedButton id="row-1" title="제목" />);
  fireEvent.click(screen.getByRole("button", { name: "삭제: 제목" }));
  fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "삭제" }));
  await waitFor(() => expect(router.refresh).toHaveBeenCalled());
  const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
  expect(url).toBe("/api/saved/row-1");
  expect(init.method).toBe("DELETE");
  expect(router.push).not.toHaveBeenCalled();
});

test("redirectTo가 있으면 삭제 뒤 그 주소로 이동한다", async () => {
  vi.stubGlobal("fetch", vi.fn(async () => new Response("{}", { status: 200 })));
  render(<DeleteSavedButton id="row-1" title="제목" redirectTo="/saved" />);
  fireEvent.click(screen.getByRole("button", { name: "삭제: 제목" }));
  fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "삭제" }));
  await waitFor(() => expect(router.push).toHaveBeenCalledWith("/saved"));
  expect(router.refresh).not.toHaveBeenCalled();
});

test("삭제에 실패하면 대화상자에 오류를 보이고 닫지 않는다", async () => {
  vi.stubGlobal("fetch", vi.fn(async () => new Response("{}", { status: 500 })));
  render(<DeleteSavedButton id="row-1" title="제목" />);
  fireEvent.click(screen.getByRole("button", { name: "삭제: 제목" }));
  fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "삭제" }));
  expect(await screen.findByRole("alert")).toHaveTextContent("삭제하지 못했습니다");
  expect(screen.getByRole("dialog")).toBeInTheDocument();
  expect(router.refresh).not.toHaveBeenCalled();
  // 승인된 화면: 실패하면 확인 버튼이 '다시 시도'로 바뀐다.
  expect(within(screen.getByRole("dialog")).getByRole("button", { name: "다시 시도" })).toBeEnabled();
});

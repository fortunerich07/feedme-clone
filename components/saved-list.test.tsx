import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }) }));

import { SavedList } from "@/components/saved-list";

afterEach(cleanup);

const items = [
  { id: "a", title: "첫 글", url: "https://www.blog.example.com/post", saved_at: "2026-12-16T03:00:00Z" },
  { id: "b", title: "", url: "https://news.example.org/x", saved_at: "2026-12-15T03:00:00Z" },
];

test("비어 있으면 변환 화면으로 가는 링크가 있는 빈 상태를 보인다", () => {
  render(<SavedList items={[]} nextHref={null} />);
  expect(screen.getByText("저장한 글이 없습니다")).toBeInTheDocument();
  expect(screen.getByRole("link", { name: "글 변환하러 가기" })).toHaveAttribute("href", "/");
});

test("각 항목은 제목·출처 도메인·저장 날짜와 상세 링크, 삭제 버튼을 보여 준다", () => {
  render(<SavedList items={items} nextHref={null} />);
  const link = screen.getByRole("link", { name: /첫 글/ });
  expect(link).toHaveAttribute("href", "/saved/a");
  expect(link).toHaveTextContent("blog.example.com");
  expect(link).toHaveTextContent("2026. 12. 16.");
  // 제목이 비어 있으면 도메인이 제목이 된다.
  expect(screen.getByRole("link", { name: /news\.example\.org/ })).toHaveAttribute("href", "/saved/b");
  expect(screen.getAllByRole("button", { name: /삭제/ })).toHaveLength(2);
});

test("다음 페이지가 있으면 더 보기 링크를 보인다", () => {
  render(<SavedList items={items} nextHref="/saved?limit=60" />);
  expect(screen.getByRole("link", { name: "더 보기" })).toHaveAttribute("href", "/saved?limit=60");
});

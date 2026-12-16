import { expect, test } from "vitest";
import {
  LINK_LIMIT, buildDocument, chatPlan, composeChatText, domainOf, downloadFilename,
} from "@/lib/export";

const article = { url: "https://www.example.com/a/b?x=1", title: "제목: 테스트/글?", author: "", markdown: "본문입니다." };

test("머리말은 제목과 원본 URL 두 줄이다", () => {
  expect(buildDocument(article)).toBe(
    "# 제목: 테스트/글?\n\nSource: https://www.example.com/a/b?x=1\n\n본문입니다."
  );
});
test("제목이 없으면 도메인을 머리말 제목으로 쓴다", () => {
  expect(buildDocument({ ...article, title: "" }).startsWith("# example.com\n")).toBe(true);
  expect(domainOf("https://www.example.com/x")).toBe("example.com");
});
test("파일명은 쓸 수 없는 문자를 제거하고, 제목이 없으면 도메인을 쓴다", () => {
  expect(downloadFilename(article)).toBe("제목 테스트글.md");
  expect(downloadFilename({ ...article, title: "" })).toBe("example.com.md");
  expect(downloadFilename({ ...article, title: "///" })).toBe("example.com.md");
});
test("프롬프트는 빈 줄을 두고 본문 앞에 붙고, 없으면 본문만 넘긴다", () => {
  expect(composeChatText("요약해줘", "DOC")).toBe("요약해줘\n\nDOC");
  expect(composeChatText("", "DOC")).toBe("DOC");
});
test("한도 이하이면 q가 채워진 링크를 연다", () => {
  const text = "안녕";
  expect(chatPlan("chatgpt", text)).toEqual({ mode: "link", href: `https://chatgpt.com/?q=${encodeURIComponent(text)}` });
  expect(chatPlan("claude", text)).toEqual({ mode: "link", href: `https://claude.ai/new?q=${encodeURIComponent(text)}` });
});
test("인코딩한 길이가 한도를 넘으면 복사 후 빈 채팅을 연다. 본문은 자르지 않는다", () => {
  const long = "가".repeat(Math.ceil(LINK_LIMIT / 9) + 1);
  expect(encodeURIComponent(long).length).toBeGreaterThan(LINK_LIMIT);
  expect(chatPlan("chatgpt", long)).toEqual({ mode: "clipboard", href: "https://chatgpt.com/" });
  expect(chatPlan("claude", long)).toEqual({ mode: "clipboard", href: "https://claude.ai/new" });
});
test("한도 경계: 인코딩 길이가 정확히 한도이면 링크로 연다", () => {
  const text = "a".repeat(LINK_LIMIT);
  expect(chatPlan("claude", text).mode).toBe("link");
  expect(chatPlan("claude", text + "a").mode).toBe("clipboard");
});

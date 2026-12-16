import { expect, test } from "vitest";

import { parseSaveRequest } from "@/lib/saved";

const valid = { url: "https://blog.example.com/post", title: "제목", author: "작성자", markdown: "본문" };

test("올바른 본문은 그대로 글로 받아들인다", () => {
  expect(parseSaveRequest(valid)).toEqual(valid);
});

test("URL은 변환 때와 같은 방식으로 정규화한다", () => {
  expect(parseSaveRequest({ ...valid, url: "Blog.Example.com/post" })?.url).toBe("https://blog.example.com/post");
});

test("http·https가 아닌 URL은 거절한다", () => {
  expect(parseSaveRequest({ ...valid, url: "ftp://example.com/a" })).toBeNull();
});

test("본문이 비었거나 문자열이 아니면 거절한다", () => {
  expect(parseSaveRequest({ ...valid, markdown: "" })).toBeNull();
  expect(parseSaveRequest({ ...valid, markdown: 1 })).toBeNull();
  expect(parseSaveRequest(null)).toBeNull();
});

test("제목과 작성자가 없으면 빈 문자열로 저장한다", () => {
  const { title, author } = parseSaveRequest({ url: valid.url, markdown: "본문" })!;
  expect([title, author]).toEqual(["", ""]);
});

// @vitest-environment node
import { expect, test } from "vitest";
import { ConvertError } from "@/lib/errors";
import { htmlToArticle } from "@/lib/convert";

const para = "서버에서 본문만 추출하면 광고와 메뉴가 빠진 깔끔한 글을 얻을 수 있습니다. ".repeat(8);
const page = `<!doctype html><html lang="ko"><head><title>테스트 글 - 사이트</title>
<meta property="og:title" content="테스트 글"><meta name="author" content="홍길동"></head>
<body><nav><a href="/">홈</a><a href="/about">소개</a></nav>
<article><h1>테스트 글</h1><p>${para}</p><h2>소제목</h2><ul><li>하나</li><li>둘</li></ul>
<p>${para}</p></article><footer>저작권 푸터</footer></body></html>`;

test("본문을 Markdown으로 추출하고 제목과 저자를 돌려준다", async () => {
  const a = await htmlToArticle(page, "https://example.com/post");
  expect(a.title).toContain("테스트 글");
  expect(a.author).toBe("홍길동");
  expect(a.url).toBe("https://example.com/post");
  expect(a.markdown).toContain("## 소제목");
  expect(a.markdown).toContain("- 하나");
  expect(a.markdown).toContain("서버에서 본문만 추출하면");
});
test("추출 결과가 비어 있으면 no_content", async () => {
  const err = await htmlToArticle("<html><body><script>render()</script></body></html>", "https://example.com/").catch((e) => e);
  expect(err).toBeInstanceOf(ConvertError);
  expect((err as ConvertError).code).toBe("no_content");
});

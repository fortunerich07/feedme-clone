import { Defuddle } from "defuddle/node";
import { parseHTML } from "linkedom";

import type { Article } from "@/lib/export";
import { ConvertError } from "@/lib/errors";
import { fetchPage } from "@/lib/fetch-page";

/** HTML에서 본문을 Markdown으로 추출한다. 결과 `content`는 defuddle이 돌려준 값을 그대로 쓴다. */
export async function htmlToArticle(html: string, url: string): Promise<Article> {
  const { document } = parseHTML(html);
  // useAsync: false — defuddle이 외부 API를 따로 호출하지 않게 한다(서버 fetch 제약을 우회하지 못하도록).
  const result = await Defuddle(document as unknown as Document, url, {
    markdown: true,
    useAsync: false,
  });
  const markdown = (result.content ?? "").trim();
  if (!markdown) throw new ConvertError("no_content");
  return {
    url,
    title: (result.title ?? "").trim(),
    author: (result.author ?? "").trim(),
    markdown,
  };
}

export async function convertUrl(url: string): Promise<Article> {
  const { html, finalUrl } = await fetchPage(url);
  return htmlToArticle(html, finalUrl);
}

import type { Article } from "@/lib/export";
import { normalizeUrl } from "@/lib/url";

/** 저장 요청 본문을 검증해 저장할 글로 바꾼다. 올바르지 않으면 null. */
export function parseSaveRequest(body: unknown): Article | null {
  if (typeof body !== "object" || body === null) return null;
  const { url, title, author, markdown } = body as Record<string, unknown>;
  if (typeof url !== "string" || typeof markdown !== "string" || !markdown.trim()) return null;
  const normalized = normalizeUrl(url);
  if (!normalized) return null;
  return {
    url: normalized,
    title: typeof title === "string" ? title : "",
    author: typeof author === "string" ? author : "",
    markdown,
  };
}

/** 목록 한 페이지에 보여 줄 개수. 더 보려면 한 페이지씩 늘린다. */
export const SAVED_PAGE_SIZE = 30;

/**
 * ChatGPT·Claude 링크에 담을 수 있는 `q` 값의 최대 길이.
 * URL 인코딩한 뒤의 길이(바이트)로 잰다. 넘으면 링크 대신 클립보드로 넘긴다.
 */
export const LINK_LIMIT = 8000;

export type Article = {
  url: string;
  title: string;
  author: string;
  markdown: string;
};

export type ChatService = "chatgpt" | "claude";

const CHAT_BASE: Record<ChatService, string> = {
  chatgpt: "https://chatgpt.com/",
  claude: "https://claude.ai/new",
};

export const CHAT_LABEL: Record<ChatService, string> = {
  chatgpt: "ChatGPT",
  claude: "Claude",
};

export function domainOf(url: string): string {
  return new URL(url).hostname.replace(/^www\./, "");
}

export function displayTitle(a: Pick<Article, "title" | "url">): string {
  return a.title.trim() || domainOf(a.url);
}

/** 복사·다운로드·LLM 전달에 쓰는 머리말 + 본문. */
export function buildDocument(a: Article): string {
  return `# ${displayTitle(a)}\n\nSource: ${a.url}\n\n${a.markdown}`;
}

export function downloadFilename(a: Pick<Article, "title" | "url">): string {
  const cleaned = a.title
    .replace(/[\\/:*?"<>|\u0000-\u001f]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 80)
    .trim();
  return `${cleaned || domainOf(a.url)}.md`;
}

export function composeChatText(prompt: string, doc: string): string {
  const p = prompt.trim();
  return p ? `${p}\n\n${doc}` : doc;
}

export function chatPlan(
  service: ChatService,
  text: string
): { mode: "link" | "clipboard"; href: string } {
  const base = CHAT_BASE[service];
  const encoded = encodeURIComponent(text);
  if (encoded.length <= LINK_LIMIT) return { mode: "link", href: `${base}?q=${encoded}` };
  return { mode: "clipboard", href: base };
}

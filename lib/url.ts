/** 사용자가 입력한 값을 http(s) URL로 정리한다. 처리할 수 없으면 null. */
export function normalizeUrl(input: string): string | null {
  let value = input.trim();
  if (!value) return null;

  // 스킴이 있으면(`ftp://`, `mailto:`) 그대로 두고, `host:8080`처럼 포트가 뒤따르는 값은 스킴으로 보지 않는다.
  if (!/^[a-z][a-z0-9+.-]*:(?!\d)/i.test(value)) value = `https://${value}`;

  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return null;
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") return null;
  if (url.username || url.password) return null;
  const host = url.hostname;
  if (!host.includes(".") && !host.includes(":") && host !== "localhost") return null;
  return url.href;
}

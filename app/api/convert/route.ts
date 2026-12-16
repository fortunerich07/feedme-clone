import { convertUrl } from "@/lib/convert";
import { ConvertError, type ConvertErrorCode } from "@/lib/errors";
import { normalizeUrl } from "@/lib/url";

const STATUS: Record<ConvertErrorCode, number> = {
  invalid_url: 400,
  forbidden_address: 403,
  fetch_failed: 502,
  not_html: 422,
  no_content: 422,
};

function fail(code: ConvertErrorCode): Response {
  return Response.json({ error: code }, { status: STATUS[code] });
}

export async function POST(request: Request): Promise<Response> {
  let url: string | null = null;
  try {
    const body = (await request.json()) as { url?: unknown };
    if (typeof body.url === "string") url = normalizeUrl(body.url);
  } catch {
    // 본문이 JSON이 아니면 아래에서 invalid_url로 처리한다.
  }
  if (!url) return fail("invalid_url");

  try {
    return Response.json({ article: await convertUrl(url) });
  } catch (e) {
    return fail(e instanceof ConvertError ? e.code : "fetch_failed");
  }
}

import { parseSaveRequest } from "@/lib/saved";
import { normalizeUrl } from "@/lib/url";
import { createClient } from "@/lib/supabase/server";

export async function POST(request: Request): Promise<Response> {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getClaims();
  const userId = auth?.claims?.sub;
  if (!userId) return Response.json({ error: "unauthorized" }, { status: 401 });

  let article = null;
  try {
    article = parseSaveRequest(await request.json());
  } catch {
    // JSON이 아니면 아래에서 invalid로 처리한다.
  }
  if (!article) return Response.json({ error: "invalid" }, { status: 400 });

  // 같은 URL을 다시 저장하면 새 행 대신 내용과 저장 시각만 갱신한다.
  const { data, error } = await supabase
    .from("saved_articles")
    .upsert(
      { user_id: userId, ...article, saved_at: new Date().toISOString() },
      { onConflict: "user_id,url" },
    )
    .select("id")
    .single();
  if (error || !data) {
    console.error("saved_articles upsert failed", error?.code, error?.message, error?.details);
    return Response.json({ error: "save_failed" }, { status: 500 });
  }
  return Response.json({ id: data.id });
}

/** 변환 결과의 URL을 내가 이미 저장했는지 알려 준다. 저장 버튼이 '다시 저장(갱신)'인지 정한다. */
export async function GET(request: Request): Promise<Response> {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getClaims();
  const userId = auth?.claims?.sub;
  if (!userId) return Response.json({ error: "unauthorized" }, { status: 401 });

  const url = normalizeUrl(new URL(request.url).searchParams.get("url") ?? "");
  if (!url) return Response.json({ error: "invalid" }, { status: 400 });

  const { data, error } = await supabase
    .from("saved_articles")
    .select("id")
    .eq("user_id", userId)
    .eq("url", url)
    .maybeSingle();
  if (error) return Response.json({ error: "lookup_failed" }, { status: 500 });
  return Response.json({ exists: Boolean(data) });
}

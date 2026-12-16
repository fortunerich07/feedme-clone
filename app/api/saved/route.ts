import { parseSaveRequest } from "@/lib/saved";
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

import { redirect } from "next/navigation";

import { SavedList } from "@/components/saved-list";
import { SAVED_PAGE_SIZE } from "@/lib/saved";
import { createClient } from "@/lib/supabase/server";

export const metadata = { title: "저장한 글 · feedme" };

export default async function SavedPage({ searchParams }: PageProps<"/saved">) {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getClaims();
  if (!auth?.claims?.sub) redirect("/auth/login?next=/saved");

  const { limit: rawLimit } = await searchParams;
  const parsed = Number(typeof rawLimit === "string" ? rawLimit : "");
  const limit =
    Number.isInteger(parsed) && parsed >= SAVED_PAGE_SIZE ? Math.min(parsed, 1000) : SAVED_PAGE_SIZE;

  // 목록에는 본문이 필요 없으므로 가볍게 필요한 열만 읽는다. 한 건 더 읽어 다음 페이지가 있는지 안다.
  // 소유자 제한은 행 수준 보안이 맡는다.
  const { data, error } = await supabase
    .from("saved_articles")
    .select("id, title, author, url, saved_at")
    .order("saved_at", { ascending: false })
    .limit(limit + 1);
  if (error) throw new Error("saved list failed");

  const items = (data ?? []).slice(0, limit);
  const nextHref = (data ?? []).length > limit ? `/saved?limit=${limit + SAVED_PAGE_SIZE}` : null;

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 px-4 pb-8 text-sm break-keep sm:px-6">
      <div className="flex flex-col gap-1">
        <h1 className="font-heading text-2xl font-semibold tracking-tight">저장한 글</h1>
        <p className="text-muted-foreground">최근에 저장한 글부터 보입니다.</p>
      </div>
      <SavedList items={items} nextHref={nextHref} />
    </main>
  );
}

import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeftIcon } from "lucide-react";

import { ArticleCard } from "@/components/article-card";
import { DeleteSavedButton } from "@/components/delete-saved-button";
import { buttonVariants } from "@/components/ui/button";
import { displayTitle } from "@/lib/export";
import { createClient } from "@/lib/supabase/server";

export const metadata = { title: "저장한 글 · feedme" };

export default async function SavedArticlePage({ params }: PageProps<"/saved/[id]">) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getClaims();
  if (!auth?.claims?.sub) redirect(`/auth/login?next=${encodeURIComponent(`/saved/${id}`)}`);

  // 소유자 제한은 행 수준 보안이 맡는다. 남의 글과 없는 글은 같은 결과(없음)로 보인다.
  // uuid 형식이 아닌 id는 조회 오류가 나므로 마찬가지로 없는 글로 본다.
  const { data, error } = await supabase
    .from("saved_articles")
    .select("id, url, title, author, markdown")
    .eq("id", id)
    .maybeSingle();
  // 22P02는 uuid 형식이 아닌 id다. 그 밖의 오류(DB 장애 등)를 '없음'으로 보이면 사용자를 속이므로 오류 화면으로 보낸다.
  if (error && error.code !== "22P02") throw new Error("saved article lookup failed");
  if (!data) notFound();

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-4 px-4 pb-8 text-sm break-keep sm:px-6">
      <div>
        <Link href="/saved" className={buttonVariants({ variant: "ghost", size: "sm" })}>
          <ArrowLeftIcon data-icon="inline-start" />
          저장한 글
        </Link>
      </div>
      <ArticleCard
        article={data}
        actions={<DeleteSavedButton id={data.id} title={displayTitle(data)} redirectTo="/saved" />}
      />
    </main>
  );
}

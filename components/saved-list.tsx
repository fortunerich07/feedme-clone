import Link from "next/link";
import { BookmarkIcon } from "lucide-react";

import { DeleteSavedButton } from "@/components/delete-saved-button";
import { buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { displayTitle, domainOf } from "@/lib/export";

export type SavedItem = { id: string; title: string; author: string; url: string; saved_at: string };

export const formatSavedDate = (iso: string) =>
  new Date(iso).toLocaleDateString("ko-KR", { timeZone: "Asia/Seoul" });

export function SavedList({ items, nextHref }: { items: SavedItem[]; nextHref: string | null }) {
  if (items.length === 0) {
    return (
      <Empty className="border border-dashed">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <BookmarkIcon />
          </EmptyMedia>
          <EmptyTitle>저장한 글이 없습니다</EmptyTitle>
          <EmptyDescription>URL을 변환한 뒤 저장 버튼을 누르면 여기에 모입니다.</EmptyDescription>
        </EmptyHeader>
        <EmptyContent>
          <Link href="/" className={buttonVariants()}>
            글 변환하러 가기
          </Link>
        </EmptyContent>
      </Empty>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      <ul className="flex flex-col gap-3">
        {items.map((item) => {
          const title = displayTitle(item);
          return (
            <li key={item.id}>
              <Card className="flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                <Link href={`/saved/${item.id}`} className="flex min-w-0 flex-col gap-1 hover:underline">
                  <span className="font-medium leading-snug [overflow-wrap:anywhere]">{title}</span>
                  <span className="text-[13px] text-muted-foreground">
                    {[item.title.trim() ? domainOf(item.url) : "", item.author, `${formatSavedDate(item.saved_at)} 저장`]
                      .filter(Boolean)
                      .join(" · ")}
                  </span>
                </Link>
                <div className="shrink-0">
                  <DeleteSavedButton id={item.id} title={title} />
                </div>
              </Card>
            </li>
          );
        })}
      </ul>
      {nextHref && (
        <Link href={nextHref} className={buttonVariants({ variant: "outline" })}>
          더 보기
        </Link>
      )}
    </div>
  );
}

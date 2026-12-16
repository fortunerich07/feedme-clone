import Link from "next/link";
import { FileQuestionIcon } from "lucide-react";

import { buttonVariants } from "@/components/ui/button";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";

export default function NotFound() {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col px-4 pb-8 text-sm break-keep sm:px-6">
      <Empty className="border border-dashed">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <FileQuestionIcon />
          </EmptyMedia>
          <EmptyTitle>찾을 수 없습니다</EmptyTitle>
          <EmptyDescription>삭제됐거나 내 저장 목록에 없는 글입니다.</EmptyDescription>
        </EmptyHeader>
        <EmptyContent>
          <Link href="/saved" className={buttonVariants({ variant: "outline" })}>
            저장한 글로 돌아가기
          </Link>
        </EmptyContent>
      </Empty>
    </main>
  );
}

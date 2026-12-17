import { ExternalLinkIcon } from "lucide-react";

import { ExportPanel } from "@/components/export-panel";
import { MarkdownView } from "@/components/markdown-view";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { displayTitle, domainOf, type Article } from "@/lib/export";

/** 변환 결과와 저장한 글 상세가 함께 쓰는 글 카드. `actions`는 제목·메타 아래, 내보내기 영역 위의 별도 행에 놓인다. */
export function ArticleCard({ article, actions }: { article: Article; actions?: React.ReactNode }) {
  return (
    <Card className="gap-0 overflow-hidden py-0">
      <CardHeader className="gap-1.5 px-5 py-5">
        <CardTitle role="heading" aria-level={2} className="text-xl leading-snug [overflow-wrap:anywhere]">
          {displayTitle(article)}
        </CardTitle>
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[13px] text-muted-foreground">
          {article.author && <span>{article.author}</span>}
          <a
            href={article.url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 [overflow-wrap:anywhere] hover:text-foreground hover:underline"
          >
            {domainOf(article.url)}
            <ExternalLinkIcon className="size-3.5" />
          </a>
          <span>· {article.markdown.length.toLocaleString("ko-KR")}자</span>
        </div>
      </CardHeader>
      {actions && (
        <>
          <Separator />
          <div className="px-5 py-3.5">{actions}</div>
        </>
      )}
      <Separator />
      <ExportPanel article={article} />
      <Separator />
      <MarkdownView markdown={article.markdown} />
    </Card>
  );
}

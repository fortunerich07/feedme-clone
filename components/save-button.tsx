"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { BookmarkCheckIcon, BookmarkIcon, CircleAlertIcon, Loader2Icon } from "lucide-react";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button, buttonVariants } from "@/components/ui/button";
import type { Article } from "@/lib/export";

type State = "idle" | "saving" | "saved" | "failed" | "signed-out";

export function SaveButton({ article, signedIn }: { article: Article; signedIn: boolean }) {
  const [state, setState] = useState<State>("idle");
  const [existing, setExisting] = useState(false);

  // 이미 저장한 글이면 '다시 저장(갱신)'으로 보여 준다. 조회에 실패하면 새 글로 보고 저장은 그대로 된다.
  useEffect(() => {
    if (!signedIn) return;
    const controller = new AbortController();
    fetch(`/api/saved?url=${encodeURIComponent(article.url)}`, { signal: controller.signal })
      .then((res) => (res.ok ? (res.json() as Promise<{ exists?: boolean }>) : null))
      .then((body) => setExisting(Boolean(body?.exists)))
      .catch(() => {});
    return () => controller.abort();
  }, [signedIn, article.url]);

  if (!signedIn) {
    return (
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <Link href="/auth/login" className={buttonVariants({ size: "sm" })}>
          로그인
        </Link>
        <p className="text-[13px] text-muted-foreground">로그인하면 저장할 수 있습니다.</p>
      </div>
    );
  }

  async function save() {
    if (state === "saving") return;
    setState("saving");
    try {
      const res = await fetch("/api/saved", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(article),
      });
      setState(res.ok ? "saved" : res.status === 401 ? "signed-out" : "failed");
    } catch {
      setState("failed");
    }
  }

  const failed = state === "failed" || state === "signed-out";

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        {state === "saved" ? (
          <>
            <Button variant="outline" size="sm" disabled>
              <BookmarkCheckIcon data-icon="inline-start" />
              {existing ? "갱신됨" : "저장됨"}
            </Button>
            <Link href="/saved" className={buttonVariants({ variant: "link", size: "sm" })}>
              저장한 글 보기
            </Link>
          </>
        ) : (
          <>
            <Button
              size="sm"
              variant={existing && !failed ? "outline" : "default"}
              onClick={save}
              disabled={state === "saving"}
            >
              {state === "saving" ? (
                <Loader2Icon data-icon="inline-start" className="animate-spin" />
              ) : (
                <BookmarkIcon data-icon="inline-start" />
              )}
              {state === "saving" ? "저장 중" : failed ? "다시 시도" : existing ? "다시 저장(갱신)" : "저장"}
            </Button>
            {existing && state === "idle" && (
              <p className="text-[13px] text-muted-foreground">
                이미 저장한 글입니다. 다시 저장하면 내용과 저장 시각을 이 변환 결과로 갱신합니다.
              </p>
            )}
          </>
        )}
      </div>
      {failed && (
        <Alert variant="destructive" role="alert">
          <CircleAlertIcon />
          <AlertTitle>{state === "signed-out" ? "로그인이 만료됐습니다" : "저장하지 못했습니다"}</AlertTitle>
          <AlertDescription>
            {state === "signed-out"
              ? "다시 로그인한 뒤 변환해서 저장하세요."
              : "변환한 내용은 그대로 남아 있습니다. 네트워크 상태를 확인하고 다시 시도하세요."}
          </AlertDescription>
        </Alert>
      )}
    </div>
  );
}

"use client";

import Link from "next/link";
import { useState } from "react";
import { BookmarkCheckIcon, BookmarkIcon, CircleAlertIcon, Loader2Icon } from "lucide-react";

import { Button, buttonVariants } from "@/components/ui/button";
import type { Article } from "@/lib/export";

type State = "idle" | "saving" | "saved" | "failed" | "signed-out";

const FAILURE_COPY: Record<"failed" | "signed-out", string> = {
  failed: "저장하지 못했습니다. 잠시 뒤 다시 시도하세요.",
  "signed-out": "로그인이 만료됐습니다. 다시 로그인한 뒤 변환해 저장하세요.",
};

export function SaveButton({ article, signedIn }: { article: Article; signedIn: boolean }) {
  const [state, setState] = useState<State>("idle");

  if (!signedIn) {
    return (
      <p className="flex flex-wrap items-center gap-x-2 text-[13px] text-muted-foreground">
        로그인하면 저장할 수 있습니다
        <Link href="/auth/login" className="text-foreground underline underline-offset-4">
          로그인
        </Link>
      </p>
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

  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
      {state === "saved" ? (
        <>
          <Button variant="outline" size="sm" disabled>
            <BookmarkCheckIcon data-icon="inline-start" />
            저장됨
          </Button>
          <Link href="/saved" className={buttonVariants({ variant: "link", size: "sm" })}>
            저장한 글 보기
          </Link>
        </>
      ) : (
        <Button size="sm" onClick={save} disabled={state === "saving"}>
          {state === "saving" ? (
            <Loader2Icon data-icon="inline-start" className="animate-spin" />
          ) : (
            <BookmarkIcon data-icon="inline-start" />
          )}
          {state === "saving" ? "저장 중" : "저장"}
        </Button>
      )}
      {(state === "failed" || state === "signed-out") && (
        <p role="alert" className="flex items-center gap-1.5 text-[13px] text-destructive">
          <CircleAlertIcon className="size-3.5" />
          {FAILURE_COPY[state]}
        </p>
      )}
    </div>
  );
}

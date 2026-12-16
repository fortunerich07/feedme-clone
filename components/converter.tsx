"use client";

import { useRef, useState } from "react";
import { FileTextIcon, ExternalLinkIcon, CircleAlertIcon, Loader2Icon, XIcon } from "lucide-react";

import { ExportPanel } from "@/components/export-panel";
import { MarkdownView } from "@/components/markdown-view";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from "@/components/ui/input-group";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { ERROR_COPY, type ConvertErrorCode } from "@/lib/errors";
import { displayTitle, domainOf, type Article } from "@/lib/export";
import { normalizeUrl } from "@/lib/url";

type View =
  | { kind: "empty" }
  | { kind: "loading" }
  | { kind: "error"; code: ConvertErrorCode }
  | { kind: "result"; article: Article; id: number };

export function Converter() {
  const [input, setInput] = useState("");
  const [inputError, setInputError] = useState(false);
  const [view, setView] = useState<View>({ kind: "empty" });
  const inputRef = useRef<HTMLInputElement>(null);
  const controllerRef = useRef<AbortController | null>(null);
  const resultCount = useRef(0);

  const busy = view.kind === "loading";

  async function convert(event: React.FormEvent) {
    event.preventDefault();
    if (busy) return;
    const url = normalizeUrl(input);
    if (!url) {
      setInputError(true);
      return;
    }
    setInput(url);
    setInputError(false);
    setView({ kind: "loading" });

    const controller = new AbortController();
    controllerRef.current = controller;
    try {
      const res = await fetch("/api/convert", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ url }),
        signal: controller.signal,
      });
      const data = (await res.json()) as { article?: Article; error?: ConvertErrorCode };
      if (res.ok && data.article) {
        setView({ kind: "result", article: data.article, id: ++resultCount.current });
      } else {
        setView({ kind: "error", code: data.error && data.error in ERROR_COPY ? data.error : "fetch_failed" });
      }
    } catch {
      if (!controller.signal.aborted) setView({ kind: "error", code: "fetch_failed" });
    }
  }

  function clear() {
    controllerRef.current?.abort();
    setInput("");
    setInputError(false);
    setView({ kind: "empty" });
    inputRef.current?.focus();
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h1 className="font-heading text-2xl font-semibold tracking-tight">웹 페이지를 Markdown으로</h1>
        <p className="text-muted-foreground">URL을 붙여넣으면 본문만 뽑아 ChatGPT나 Claude로 바로 넘길 수 있습니다.</p>
      </div>

      <form onSubmit={convert} noValidate>
        <Field data-invalid={inputError || undefined}>
          <FieldLabel htmlFor="url">페이지 URL</FieldLabel>
          <div className="flex flex-col gap-2 sm:flex-row">
            <InputGroup className="flex-1">
              <InputGroupInput
                id="url"
                ref={inputRef}
                type="url"
                inputMode="url"
                autoComplete="off"
                placeholder="https://example.com/article"
                value={input}
                readOnly={busy}
                aria-invalid={inputError || undefined}
                onChange={(e) => {
                  setInput(e.target.value);
                  setInputError(false);
                }}
              />
              {input && (
                <InputGroupAddon align="inline-end">
                  <InputGroupButton size="icon-xs" aria-label="지우기" title="지우기" onClick={clear}>
                    <XIcon />
                  </InputGroupButton>
                </InputGroupAddon>
              )}
            </InputGroup>
            <Button type="submit" disabled={busy || !input.trim()}>
              {busy && <Loader2Icon data-icon="inline-start" className="animate-spin" />}
              {busy ? "변환 중" : "변환"}
            </Button>
          </div>
          {inputError && <FieldError>올바른 웹 주소를 입력하세요. 예: https://example.com/article</FieldError>}
        </Field>
      </form>

      <div aria-live="polite">
        {view.kind === "empty" && (
          <Empty className="border border-dashed">
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <FileTextIcon />
              </EmptyMedia>
              <EmptyTitle>변환한 본문이 여기에 표시됩니다</EmptyTitle>
              <EmptyDescription>블로그 글, 뉴스 기사, 문서 페이지에서 잘 동작합니다.</EmptyDescription>
            </EmptyHeader>
          </Empty>
        )}

        {view.kind === "loading" && (
          <Card aria-busy="true" aria-label="변환 중">
            <div className="flex flex-col gap-2.5 px-5">
              <Skeleton className="h-[22px] w-[70%]" />
              <Skeleton className="h-3.5 w-[35%]" />
              <div className="h-2.5" />
              <Skeleton className="h-3.5" />
              <Skeleton className="h-3.5" />
              <Skeleton className="h-3.5 w-[85%]" />
              <Skeleton className="h-3.5 w-[60%]" />
            </div>
          </Card>
        )}

        {view.kind === "error" && (
          <Alert variant="destructive" role="alert">
            <CircleAlertIcon />
            <AlertTitle>{ERROR_COPY[view.code].title}</AlertTitle>
            <AlertDescription>{ERROR_COPY[view.code].body}</AlertDescription>
          </Alert>
        )}

        {view.kind === "result" && (
          <Card className="gap-0 overflow-hidden py-0">
            <CardHeader className="gap-1.5 px-5 py-5">
              <CardTitle role="heading" aria-level={2} className="text-xl leading-snug [overflow-wrap:anywhere]">
                {displayTitle(view.article)}
              </CardTitle>
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[13px] text-muted-foreground">
                {view.article.author && <span>{view.article.author}</span>}
                <a
                  href={view.article.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 [overflow-wrap:anywhere] hover:text-foreground hover:underline"
                >
                  {domainOf(view.article.url)}
                  <ExternalLinkIcon className="size-3.5" />
                </a>
                <span>· {view.article.markdown.length.toLocaleString("ko-KR")}자</span>
              </div>
            </CardHeader>
            <Separator />
            <ExportPanel key={view.id} article={view.article} />
            <Separator />
            <MarkdownView markdown={view.article.markdown} />
          </Card>
        )}
      </div>
    </div>
  );
}

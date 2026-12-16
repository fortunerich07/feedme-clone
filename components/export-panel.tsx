"use client";

import { useRef, useState } from "react";
import { ClipboardPasteIcon, CopyIcon, DownloadIcon, ExternalLinkIcon, CircleAlertIcon } from "lucide-react";
import { toast } from "sonner";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import {
  CHAT_LABEL,
  buildDocument,
  chatPlan,
  composeChatText,
  downloadFilename,
  type Article,
  type ChatService,
} from "@/lib/export";

const PRESETS = [
  { value: "none", label: "없음", prompt: "" },
  { value: "summary", label: "요약해줘", prompt: "요약해줘" },
  { value: "translate", label: "한국어로 번역해줘", prompt: "한국어로 번역해줘" },
  { value: "explain", label: "쉽게 설명해줘", prompt: "쉽게 설명해줘" },
] as const;

type Notice = { kind: "pasted"; service: ChatService; chars: number } | { kind: "clipboard-failed" } | null;

export function ExportPanel({ article }: { article: Article }) {
  const [choice, setChoice] = useState<string>("none");
  const [custom, setCustom] = useState("");
  const [notice, setNotice] = useState<Notice>(null);
  const customRef = useRef<HTMLInputElement>(null);

  const currentPrompt = () =>
    choice === "custom" ? custom.trim() : (PRESETS.find((p) => p.value === choice)?.prompt ?? "");

  async function copy() {
    try {
      await navigator.clipboard.writeText(buildDocument(article));
      toast.success("Markdown을 복사했습니다");
    } catch {
      toast.error("복사하지 못했습니다. 브라우저 권한을 확인하세요");
    }
  }

  function download() {
    const name = downloadFilename(article);
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([buildDocument(article)], { type: "text/markdown;charset=utf-8" }));
    a.download = name;
    a.click();
    URL.revokeObjectURL(a.href);
    toast.success(`${name} 파일을 저장했습니다`);
  }

  async function openIn(service: ChatService) {
    setNotice(null);
    const text = composeChatText(currentPrompt(), buildDocument(article));
    const plan = chatPlan(service, text);

    if (plan.mode === "link") {
      window.open(plan.href, "_blank", "noopener");
      return;
    }

    // 클릭 직후(동기)에 탭을 먼저 열어야 팝업 차단에 걸리지 않는다. 복사가 끝나면 그 탭을 채팅 주소로 보낸다.
    const tab = window.open("about:blank", "_blank");
    if (tab) tab.opener = null;
    try {
      await navigator.clipboard.writeText(text);
      if (tab) tab.location.href = plan.href;
      setNotice({ kind: "pasted", service, chars: text.length });
    } catch {
      tab?.close();
      setNotice({ kind: "clipboard-failed" });
    }
  }

  function choose(values: string[]) {
    const next = values[0];
    if (!next) return; // 하나는 항상 선택되어 있어야 한다.
    setChoice(next);
    setNotice(null);
    if (next === "custom") queueMicrotask(() => customRef.current?.focus());
    else setCustom("");
  }

  return (
    <div data-slot="export-panel" className="flex flex-col gap-4 bg-muted/50 px-5 py-4">
      <div className="flex flex-wrap items-center gap-2">
        <Button variant="outline" size="sm" onClick={copy}>
          <CopyIcon data-icon="inline-start" />
          복사
        </Button>
        <Button variant="outline" size="sm" onClick={download}>
          <DownloadIcon data-icon="inline-start" />
          .md 다운로드
        </Button>
      </div>

      <Field>
        <FieldLabel id="prompt-label" className="flex-wrap gap-x-1.5">
          앞에 붙일 프롬프트
          <span className="font-normal text-muted-foreground">ChatGPT·Claude로 열 때만 붙습니다</span>
        </FieldLabel>
        <ToggleGroup
          aria-labelledby="prompt-label"
          variant="outline"
          size="sm"
          spacing={1.5}
          className="flex-wrap"
          value={[choice]}
          onValueChange={choose}
        >
          {[...PRESETS, { value: "custom", label: "직접 입력" }].map((p) => (
            <ToggleGroupItem
              key={p.value}
              value={p.value}
              className="rounded-full data-pressed:border-primary data-pressed:bg-primary data-pressed:text-primary-foreground data-pressed:hover:bg-primary/90"
            >
              {p.label}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
        {choice === "custom" && (
          <Input
            ref={customRef}
            value={custom}
            onChange={(e) => setCustom(e.target.value)}
            placeholder="예: 핵심 주장 세 가지와 반론을 정리해줘"
            aria-label="직접 입력할 프롬프트"
            autoFocus
          />
        )}
      </Field>

      <div className="flex flex-wrap gap-2">
        {(["chatgpt", "claude"] as const).map((service) => (
          <Button key={service} className="flex-1 sm:flex-none" onClick={() => openIn(service)}>
            <ExternalLinkIcon data-icon="inline-start" />
            {CHAT_LABEL[service]}로 열기
          </Button>
        ))}
      </div>

      {notice?.kind === "pasted" && (
        <Alert role="status">
          <ClipboardPasteIcon />
          <AlertTitle>본문을 복사했습니다</AlertTitle>
          <AlertDescription>
            {`글이 길어(${notice.chars.toLocaleString("ko-KR")}자) 링크에 담지 못했습니다. 새 탭으로 열린 ${CHAT_LABEL[notice.service]} 입력창에 붙여넣으세요(Ctrl+V).`}
          </AlertDescription>
        </Alert>
      )}
      {notice?.kind === "clipboard-failed" && (
        <Alert variant="destructive" role="alert">
          <CircleAlertIcon />
          <AlertTitle>클립보드에 복사하지 못했습니다</AlertTitle>
          <AlertDescription>위의 복사 버튼을 눌러 직접 복사한 뒤 채팅에 붙여넣으세요.</AlertDescription>
        </Alert>
      )}
    </div>
  );
}

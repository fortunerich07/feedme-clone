"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Loader2Icon, Trash2Icon } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

export function DeleteSavedButton({ id, title, redirectTo }: { id: string; title: string; redirectTo?: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  async function remove() {
    if (busy) return;
    setBusy(true);
    setFailed(false);
    try {
      const res = await fetch(`/api/saved/${encodeURIComponent(id)}`, { method: "DELETE" });
      // 이미 지워진 글(404)도 목표 상태에 도달했으므로 성공으로 본다.
      if (!res.ok && res.status !== 404) throw new Error("delete failed");
      setOpen(false);
      if (redirectTo) router.push(redirectTo);
      router.refresh();
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (busy) return;
        setOpen(next);
        if (next) setFailed(false);
      }}
    >
      <DialogTrigger render={<Button variant="outline" size="sm" aria-label={`삭제: ${title}`} />}>
        <Trash2Icon data-icon="inline-start" />
        삭제
      </DialogTrigger>
      <DialogContent showCloseButton={false}>
        <DialogHeader>
          <DialogTitle>저장한 글을 삭제할까요?</DialogTitle>
          <DialogDescription className="[overflow-wrap:anywhere]">
            「{title}」을(를) 삭제하면 되돌릴 수 없습니다.
          </DialogDescription>
        </DialogHeader>
        {failed && (
          <p role="alert" className="text-sm text-destructive">
            삭제하지 못했습니다. 잠시 뒤 다시 시도하세요.
          </p>
        )}
        <DialogFooter>
          <Button variant="outline" disabled={busy} onClick={() => setOpen(false)}>
            취소
          </Button>
          <Button variant="destructive" disabled={busy} onClick={remove}>
            {busy && <Loader2Icon data-icon="inline-start" className="animate-spin" />}
            삭제
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

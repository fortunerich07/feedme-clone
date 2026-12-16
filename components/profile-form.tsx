"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createClient } from "@/lib/supabase/client";

type Props = {
  userId: string;
  email: string;
  initialDisplayName: string;
  createdAt: string;
  updatedAt: string;
};

export function ProfileForm({ userId, email, initialDisplayName, createdAt, updatedAt }: Props) {
  const [displayName, setDisplayName] = useState(initialDisplayName);
  const [isSaving, setIsSaving] = useState(false);
  const router = useRouter();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    const supabase = createClient();
    const { error } = await supabase
      .from("profiles")
      .update({ display_name: displayName.trim() || null })
      .eq("id", userId);
    setIsSaving(false);
    if (error) {
      toast.error(`저장하지 못했습니다: ${error.message}`);
      return;
    }
    toast.success("저장했습니다.");
    router.refresh();
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <div className="grid gap-2">
        <Label htmlFor="email">이메일</Label>
        <Input id="email" type="email" value={email} readOnly disabled />
      </div>
      <div className="grid gap-2">
        <Label htmlFor="display-name">표시 이름</Label>
        <Input
          id="display-name"
          value={displayName}
          maxLength={50}
          onChange={(e) => setDisplayName(e.target.value)}
        />
      </div>
      <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-xs text-muted-foreground">
        <dt>가입일</dt>
        <dd data-testid="profile-created-at">{createdAt}</dd>
        <dt>마지막 수정</dt>
        <dd data-testid="profile-updated-at">{updatedAt}</dd>
      </dl>
      <Button type="submit" disabled={isSaving} className="self-start">
        {isSaving ? "저장 중…" : "저장"}
      </Button>
    </form>
  );
}

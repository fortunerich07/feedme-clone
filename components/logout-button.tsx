"use client";

import { useRouter } from "next/navigation";

import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/client";

export function LogoutButton() {
  const router = useRouter();

  const logout = async () => {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/");
    // 헤더가 로그아웃 상태를 바로 반영하도록 서버 렌더링 결과를 갱신한다.
    router.refresh();
  };

  return (
    <Button variant="outline" size="sm" onClick={logout}>
      로그아웃
    </Button>
  );
}

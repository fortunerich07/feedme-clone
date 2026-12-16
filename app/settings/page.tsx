import { redirect } from "next/navigation";

import { ProfileForm } from "@/components/profile-form";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { createClient } from "@/lib/supabase/server";

export const metadata = { title: "설정 · feedme" };

export default async function SettingsPage() {
  const supabase = await createClient();
  // 인가는 서버에서 검증된 claims로 판단한다. 클라이언트 상태는 믿지 않는다.
  const { data: claimsData } = await supabase.auth.getClaims();
  const userId = claimsData?.claims?.sub;
  if (!userId) redirect("/auth/login?next=/settings");

  const { data: profile } = await supabase
    .from("profiles")
    .select("email, display_name, created_at, updated_at")
    .eq("id", userId)
    .single();

  const fmt = (iso: string) =>
    new Date(iso).toLocaleString("ko-KR", { timeZone: "Asia/Seoul", hour12: false });

  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col px-4 py-8">
      <Card>
        <CardHeader>
          <CardTitle>설정</CardTitle>
          <CardDescription>내 프로필을 확인하고 표시 이름을 바꿀 수 있습니다.</CardDescription>
        </CardHeader>
        <CardContent>
          {profile ? (
            <ProfileForm
              userId={userId}
              email={profile.email}
              initialDisplayName={profile.display_name ?? ""}
              createdAt={fmt(profile.created_at)}
              updatedAt={fmt(profile.updated_at)}
            />
          ) : (
            <p className="text-sm text-destructive">프로필을 불러오지 못했습니다.</p>
          )}
        </CardContent>
      </Card>
    </main>
  );
}

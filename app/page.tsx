import { Converter } from "@/components/converter";
import { createClient } from "@/lib/supabase/server";

export default async function Home() {
  const supabase = await createClient();
  // 서버에서 검증된 claims로만 로그인 여부를 판단한다.
  const { data } = await supabase.auth.getClaims();

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 px-4 pb-4 text-sm break-keep sm:px-6">
      <Converter signedIn={Boolean(data?.claims)} />
    </main>
  );
}

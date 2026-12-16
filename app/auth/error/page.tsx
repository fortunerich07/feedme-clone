import Link from "next/link";

import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export default async function Page({ searchParams }: PageProps<"/auth/error">) {
  const { error } = await searchParams;
  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 items-center px-4 pb-16">
      <Card className="w-full">
        <CardHeader>
          <CardTitle>인증에 실패했습니다</CardTitle>
          <CardDescription>
            {typeof error === "string" ? error : "알 수 없는 오류가 발생했습니다."}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Link href="/auth/login" className={buttonVariants({ variant: "outline" })}>
            로그인으로 돌아가기
          </Link>
        </CardContent>
      </Card>
    </main>
  );
}

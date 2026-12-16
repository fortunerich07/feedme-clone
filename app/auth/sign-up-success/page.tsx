import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export default function Page() {
  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 items-center px-4 pb-16">
      <Card className="w-full">
        <CardHeader>
          <CardTitle>메일을 확인해 주세요</CardTitle>
          <CardDescription>
            가입 확인 메일을 보냈습니다. 메일의 링크를 누르면 가입이 완료되고 로그인됩니다.
          </CardDescription>
        </CardHeader>
      </Card>
    </main>
  );
}

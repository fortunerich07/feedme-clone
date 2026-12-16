import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <main
      aria-busy="true"
      aria-label="불러오는 중"
      className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-4 px-4 pb-8 sm:px-6"
    >
      <Skeleton className="h-8 w-40" />
      {[0, 1, 2].map((i) => (
        <Card key={i} className="gap-2 px-5 py-4">
          <Skeleton className="h-5 w-[60%]" />
          <Skeleton className="h-3.5 w-[30%]" />
        </Card>
      ))}
    </main>
  );
}

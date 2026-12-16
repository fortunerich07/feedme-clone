import { Converter } from "@/components/converter";

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 px-4 pb-4 text-sm break-keep sm:px-6">
      <Converter />
    </main>
  );
}

import { Converter } from "@/components/converter";
import { ThemeToggle } from "@/components/theme-toggle";

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 px-4 py-4 text-sm break-keep sm:px-6">
      <header className="flex items-center justify-between gap-3 py-2">
        <div className="flex items-center gap-2 text-[15px] font-semibold">
          <span className="grid size-7 place-items-center rounded-md bg-primary font-mono text-[13px] text-primary-foreground">
            M↓
          </span>
          feedme
        </div>
        <ThemeToggle />
      </header>
      <Converter />
    </main>
  );
}

"use client";

import { MoonIcon, SunIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { useTheme } from "@/lib/theme";

export function ThemeToggle() {
  const { toggle } = useTheme();
  // 아이콘은 CSS(`dark:`)로 갈라 서버가 그린 HTML과 첫 paint가 어긋나지 않게 한다.
  return (
    <Button variant="ghost" size="icon" aria-label="다크 모드 전환" title="다크 모드 전환" onClick={toggle}>
      <MoonIcon className="dark:hidden" />
      <SunIcon className="hidden dark:block" />
    </Button>
  );
}

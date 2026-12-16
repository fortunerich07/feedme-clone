import { beforeEach, expect, test } from "vitest";
import { THEME_KEY, THEME_SCRIPT, setTheme } from "@/lib/theme";

function runScript(prefersDark: boolean) {
  window.matchMedia = ((q: string) => ({ matches: prefersDark && q.includes("dark") })) as typeof window.matchMedia;
  new Function(THEME_SCRIPT)();
}
const isDark = () => document.documentElement.classList.contains("dark");

beforeEach(() => {
  localStorage.clear();
  document.documentElement.className = "";
});

test("저장된 선택이 없으면 운영체제 설정을 따른다", () => {
  runScript(true);
  expect(isDark()).toBe(true);
  document.documentElement.className = "";
  runScript(false);
  expect(isDark()).toBe(false);
});
test("저장된 선택은 운영체제 설정보다 우선한다", () => {
  localStorage.setItem(THEME_KEY, "light");
  runScript(true);
  expect(isDark()).toBe(false);
  localStorage.setItem(THEME_KEY, "dark");
  runScript(false);
  expect(isDark()).toBe(true);
});
test("토글한 선택은 저장되어 다음 방문에 유지된다", () => {
  setTheme("dark");
  expect(localStorage.getItem(THEME_KEY)).toBe("dark");
  document.documentElement.className = "";
  runScript(false);
  expect(isDark()).toBe(true);
});

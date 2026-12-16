import type { Metadata } from "next";
import { Geist, Geist_Mono, Inter } from "next/font/google";
import "./globals.css";
import { SiteHeader } from "@/components/site-header";
import { Toaster } from "@/components/ui/sonner";
import { THEME_SCRIPT } from "@/lib/theme";
import { cn } from "@/lib/utils";

const inter = Inter({subsets:['latin'],variable:'--font-sans'});

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "feedme · 웹 페이지를 Markdown으로",
  description: "URL을 붙여넣으면 본문만 Markdown으로 뽑아 ChatGPT나 Claude로 바로 넘길 수 있습니다.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // 테마 클래스(`dark`)는 아래 inline script가 첫 paint 전에 붙이므로 서버 HTML과 달라진다.
    <html
      lang="ko"
      suppressHydrationWarning
      className={cn("h-full", "antialiased", geistSans.variable, geistMono.variable, "font-sans", inter.variable)}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body className="min-h-full flex flex-col">
        <SiteHeader />
        {children}
        <Toaster />
      </body>
    </html>
  );
}

import Markdown from "react-markdown";
import remarkGfm from "remark-gfm";

/**
 * 변환 결과를 렌더링한다. raw HTML은 렌더링하지 않고(react-markdown 기본값),
 * `javascript:` 같은 위험한 URL은 기본 urlTransform이 걸러 낸다.
 * 본문 typography만 이 영역에서 직접 정한다(ui-composition 결정).
 */
export function MarkdownView({ markdown }: { markdown: string }) {
  return (
    <div
      data-slot="markdown-view"
      className={[
        "px-5 py-5 text-[15px] leading-7 break-keep [overflow-wrap:anywhere]",
        "[&>:first-child]:mt-0",
        "[&_h1]:mt-8 [&_h1]:mb-3 [&_h1]:text-xl [&_h1]:font-semibold [&_h1]:leading-snug",
        "[&_h2]:mt-7 [&_h2]:mb-2 [&_h2]:text-lg [&_h2]:font-semibold [&_h2]:leading-snug",
        "[&_h3]:mt-5 [&_h3]:mb-1.5 [&_h3]:text-base [&_h3]:font-semibold",
        "[&_h4]:mt-4 [&_h4]:mb-1 [&_h4]:font-semibold",
        "[&_p]:mb-3.5",
        "[&_ul]:mb-3.5 [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:mb-3.5 [&_ol]:list-decimal [&_ol]:pl-5 [&_li]:my-0.5",
        "[&_a]:underline [&_a]:underline-offset-4",
        "[&_blockquote]:mb-3.5 [&_blockquote]:border-l-[3px] [&_blockquote]:border-border [&_blockquote]:pl-3.5 [&_blockquote]:text-muted-foreground",
        "[&_code]:rounded-sm [&_code]:bg-muted [&_code]:px-1.5 [&_code]:py-px [&_code]:font-mono [&_code]:text-[0.88em]",
        "[&_pre]:mb-3.5 [&_pre]:overflow-x-auto [&_pre]:rounded-lg [&_pre]:bg-muted [&_pre]:px-3.5 [&_pre]:py-3 [&_pre_code]:bg-transparent [&_pre_code]:p-0",
        "[&_table]:mb-3.5 [&_table]:block [&_table]:w-full [&_table]:overflow-x-auto [&_table]:border-collapse [&_table]:text-sm",
        "[&_th]:border [&_th]:border-border [&_th]:bg-muted [&_th]:px-2.5 [&_th]:py-1.5 [&_th]:text-left [&_th]:font-medium",
        "[&_td]:border [&_td]:border-border [&_td]:px-2.5 [&_td]:py-1.5",
        "[&_img]:my-2 [&_img]:h-auto [&_img]:max-w-full [&_img]:rounded-lg",
        "[&_hr]:my-6 [&_hr]:border-border",
      ].join(" ")}
    >
      <Markdown
        remarkPlugins={[remarkGfm]}
        components={{
          // eslint-disable-next-line @typescript-eslint/no-unused-vars
          a: ({ node: _node, ...props }) => <a {...props} target="_blank" rel="noopener noreferrer" />,
          // 외부 이미지를 그대로 보여 주는 확인용 화면이라 next/image 최적화를 쓰지 않는다.
          // eslint-disable-next-line @typescript-eslint/no-unused-vars, @next/next/no-img-element
          img: ({ node: _node, alt, ...props }) => <img {...props} alt={alt ?? ""} loading="lazy" referrerPolicy="no-referrer" />,
        }}
      >
        {markdown}
      </Markdown>
    </div>
  );
}

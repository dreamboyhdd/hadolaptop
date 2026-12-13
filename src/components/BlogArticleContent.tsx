import React from "react";
import { isHtmlContent, sanitizeRichHtml } from "@/lib/html-content";

function renderInlineBold(text: string): React.ReactNode[] {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, i) => {
    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
      return (
        <strong key={i} className="font-bold text-[var(--text)]">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <React.Fragment key={i}>{part}</React.Fragment>;
  });
}

export function BlogArticleContent({ content }: { content: string }) {
  if (isHtmlContent(content)) {
    const safeHtml = sanitizeRichHtml(content);
    return (
      <div
        className="space-y-4 text-sm sm:text-[15.5px] text-[var(--text)] leading-relaxed [&_h2]:pt-5 [&_h2]:font-hud [&_h2]:text-lg [&_h2]:sm:text-xl [&_h2]:font-bold [&_h2]:text-[var(--amber)] [&_h2]:border-b [&_h2]:border-[var(--border)]/60 [&_h2]:pb-2 [&_h3]:pt-3 [&_h3]:font-hud [&_h3]:text-base [&_h3]:font-bold [&_h3]:text-[var(--cyan)] [&_p]:leading-7 [&_ul]:space-y-2 [&_ul]:pl-5 [&_ul]:list-disc [&_ul]:marker:text-[var(--cyan)] [&_ol]:space-y-2 [&_ol]:pl-5 [&_ol]:list-decimal [&_ol]:marker:text-[var(--cyan)] [&_strong]:font-bold [&_strong]:text-[var(--text)] [&_a]:text-[var(--cyan)] [&_a]:underline [&_blockquote]:my-4 [&_blockquote]:rounded-r-xl [&_blockquote]:border-l-2 [&_blockquote]:border-[var(--cyan)] [&_blockquote]:bg-cyan-500/[0.06] [&_blockquote]:px-4 [&_blockquote]:py-3 [&_blockquote]:italic [&_blockquote]:text-[var(--text)] [&_figure]:my-5 [&_figure]:overflow-hidden [&_figure]:rounded-xl [&_figure]:border [&_figure]:border-[var(--border)] [&_figure]:bg-[var(--surface-2)]/45 [&_figure_img]:!my-0 [&_figure_img]:!border-0 [&_figure_img]:!rounded-none [&_figure_img]:max-h-[460px] [&_figure_img]:w-full [&_figure_img]:object-contain [&_figcaption]:border-t [&_figcaption]:border-[var(--border)]/60 [&_figcaption]:px-3.5 [&_figcaption]:py-2 [&_figcaption]:text-center [&_figcaption]:text-xs [&_figcaption]:italic [&_figcaption]:text-[var(--muted)] [&_img]:my-4 [&_img]:max-h-[480px] [&_img]:w-auto [&_img]:max-w-full [&_img]:mx-auto [&_img]:rounded-xl [&_img]:border [&_img]:border-[var(--border)] [&_table]:my-5 [&_table]:block [&_table]:w-full [&_table]:overflow-x-auto [&_table]:sm:table [&_table]:border-collapse [&_table]:rounded-xl [&_table]:border [&_table]:border-[var(--border)] [&_table]:text-xs [&_table]:sm:text-sm [&_thead]:bg-cyan-500/10 [&_th]:border [&_th]:border-[var(--border)] [&_th]:px-3 [&_th]:py-2.5 [&_th]:text-left [&_th]:font-hud [&_th]:font-bold [&_th]:text-[var(--cyan)] [&_td]:border [&_td]:border-[var(--border)] [&_td]:px-3 [&_td]:py-2 [&_tr:nth-child(even)]:bg-[var(--surface-2)]/35"
        dangerouslySetInnerHTML={{ __html: safeHtml }}
      />
    );
  }

  const blocks = content
    .split(/\r?\n\s*\r?\n/)
    .map((b) => b.trim())
    .filter(Boolean);

  return (
    <div className="space-y-4 text-sm sm:text-[15px] text-[var(--text)] leading-relaxed">
      {blocks.map((block, idx) => {
        // Standalone markdown image ![alt](url)
        const imgMatch = block.match(/^!\[([^\]]*)\]\(([^)\s]+)\)$/);
        if (imgMatch) {
          return (
            <figure
              key={idx}
              className="overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface-2)]/40"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={imgMatch[2]}
                alt={imgMatch[1] || "Ảnh minh họa bài viết"}
                className="max-h-[460px] w-full object-contain mx-auto"
              />
              {imgMatch[1] && (
                <figcaption className="px-3 py-2 text-center text-xs text-[var(--muted)]">
                  {imgMatch[1]}
                </figcaption>
              )}
            </figure>
          );
        }

        // Heading ## or ###
        if (block.startsWith("### ")) {
          return (
            <h3
              key={idx}
              className="pt-2 font-hud text-base font-bold text-[var(--cyan)]"
            >
              {block.slice(4).trim()}
            </h3>
          );
        }
        if (block.startsWith("## ")) {
          return (
            <h2
              key={idx}
              className="pt-3 font-hud text-lg sm:text-xl font-bold text-[var(--amber)] border-b border-[var(--border)]/60 pb-1.5"
            >
              {block.slice(3).trim()}
            </h2>
          );
        }

        // Bullet list lines
        const lines = block.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
        const allBullets =
          lines.length > 0 && lines.every((l) => /^[-•*]\s+/.test(l));
        if (allBullets) {
          return (
            <ul key={idx} className="space-y-1.5 pl-4 list-disc marker:text-[var(--cyan)]">
              {lines.map((line, li) => (
                <li key={li}>{renderInlineBold(line.replace(/^[-•*]\s+/, ""))}</li>
              ))}
            </ul>
          );
        }

        return (
          <p key={idx} className="whitespace-pre-line">
            {renderInlineBold(block)}
          </p>
        );
      })}
    </div>
  );
}

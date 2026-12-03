import React from "react";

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

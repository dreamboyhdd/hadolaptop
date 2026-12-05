/**
 * Utilities for handling Rich Text HTML content (including pasted base64 images)
 * while maintaining full backward compatibility with legacy Markdown blog posts.
 */

export function isHtmlContent(raw: string): boolean {
  if (!raw) return false;
  return /<\s*(p|h1|h2|h3|h4|div|ul|ol|li|img|strong|b|em|i|br|blockquote|table|figure)\b[^>]*>/i.test(
    raw
  );
}

/**
 * Sanitize pasted or stored HTML so it is safe to render via dangerouslySetInnerHTML
 * while preserving safe formatting tags and base64 / http(s) / relative images.
 */
export function sanitizeRichHtml(html: string): string {
  if (!html) return "";

  let clean = html
    // Remove dangerous blocks completely
    .replace(/<\s*(script|style|iframe|object|embed|form|meta|link|svg|math)[^>]*>[\s\S]*?<\/\s*\1\s*>/gi, "")
    .replace(/<\s*(script|style|iframe|object|embed|form|meta|link)[^>]*\/?>/gi, "")
    // Remove HTML comments (e.g., Word/Docs conditional comments)
    .replace(/<!--[\s\S]*?-->/g, "")
    // Remove inline event handlers (onclick, onerror, onload...)
    .replace(/\son[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, "")
    // Remove javascript:/vbscript: URLs in href/src
    .replace(/\s(href|src)\s*=\s*(?:"\s*(?:javascript|vbscript):[^"]*"|'\s*(?:javascript|vbscript):[^']*')/gi, "")
    // Normalize h1 -> h2 inside article body
    .replace(/<\s*h1(\b[^>]*)>/gi, "<h2$1>")
    .replace(/<\s*\/\s*h1\s*>/gi, "</h2>");

  // Strip unsafe data: URIs that are NOT data:image/*
  clean = clean.replace(
    /\ssrc\s*=\s*(?:"(data:[^"]*)"|'(data:[^']*)')/gi,
    (_m, d1, d2) => {
      const val = (d1 ?? d2 ?? "").trim();
      if (/^data:image\/(png|jpeg|jpg|gif|webp|avif|bmp);base64,/i.test(val)) {
        return ` src="${val}"`;
      }
      return ' src=""';
    }
  );

  // Strip excessive inline style/class attributes copied from external sites while keeping basic structure
  clean = clean
    .replace(/\sstyle\s*=\s*(?:"[^"]*"|'[^']*')/gi, "")
    .replace(/\sclass\s*=\s*(?:"[^"]*"|'[^']*')/gi, "")
    .replace(/\sid\s*=\s*(?:"[^"]*"|'[^']*')/gi, "")
    .replace(/\sdata-[a-z0-9-]+\s*=\s*(?:"[^"]*"|'[^']*')/gi, "");

  return clean.trim();
}

/**
 * Strip HTML tags and base64 image data URIs into clean plain text
 * for generating excerpts, SEO summaries, or text-overlap checks.
 */
export function stripHtmlAndBase64ToText(raw: string): string {
  if (!raw) return "";
  return raw
    .replace(/data:image\/[a-z0-9+.-]+;base64,[A-Za-z0-9+/=]+/gi, " ")
    .replace(/!\[[^\]]*\]\([^)]*\)/g, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/[#*_`>]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function escapeHtmlAttr(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function formatInlineMdToHtml(line: string): string {
  return line
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
    .replace(/\*(.+?)\*/g, "<em>$1</em>");
}

/**
 * Convert legacy Markdown blog content into clean HTML so it can be edited
 * inside the Rich Text Editor without losing formatting or images.
 */
export function markdownToHtml(raw: string): string {
  if (!raw) return "";
  if (isHtmlContent(raw)) return sanitizeRichHtml(raw);

  const lines = raw.split(/\r?\n/);
  const out: string[] = [];
  let inList = false;

  const closeList = () => {
    if (inList) {
      out.push("</ul>");
      inList = false;
    }
  };

  for (const rawLine of lines) {
    const trimmed = rawLine.trim();
    if (!trimmed) {
      closeList();
      continue;
    }

    const imgMatch = trimmed.match(/^!\[([^\]]*)\]\(([^)]+)\)$/);
    if (imgMatch) {
      closeList();
      const alt = escapeHtmlAttr(imgMatch[1] || "Ảnh minh họa");
      const src = escapeHtmlAttr(imgMatch[2]);
      out.push(`<p><img src="${src}" alt="${alt}" /></p>`);
      continue;
    }

    if (trimmed.startsWith("### ")) {
      closeList();
      out.push(`<h3>${formatInlineMdToHtml(trimmed.slice(4))}</h3>`);
      continue;
    }

    if (trimmed.startsWith("## ")) {
      closeList();
      out.push(`<h2>${formatInlineMdToHtml(trimmed.slice(3))}</h2>`);
      continue;
    }

    if (trimmed.startsWith("# ")) {
      closeList();
      out.push(`<h2>${formatInlineMdToHtml(trimmed.slice(2))}</h2>`);
      continue;
    }

    if (trimmed.startsWith("- ") || trimmed.startsWith("* ")) {
      if (!inList) {
        out.push("<ul>");
        inList = true;
      }
      out.push(`<li>${formatInlineMdToHtml(trimmed.slice(2))}</li>`);
      continue;
    }

    closeList();
    out.push(`<p>${formatInlineMdToHtml(trimmed)}</p>`);
  }

  closeList();
  return out.join("");
}

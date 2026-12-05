"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  Bold,
  Eraser,
  Heading2,
  Heading3,
  ImagePlus,
  Italic,
  List,
  Pilcrow,
} from "lucide-react";
import { isHtmlContent, markdownToHtml, sanitizeRichHtml } from "@/lib/html-content";

interface BlogRichEditorProps {
  value: string;
  onChange: (nextHtml: string) => void;
  placeholder?: string;
}

/**
 * Convert an image File/Blob to a base64 data URL, resizing very wide screenshots/photos
 * to max 1200px width so database payloads stay fast while remaining crisp.
 */
async function fileToBase64DataUrl(file: Blob): Promise<string> {
  const rawDataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () => reject(new Error("Không đọc được file ảnh"));
    reader.readAsDataURL(file);
  });

  if (typeof window === "undefined") return rawDataUrl;

  // Keep small images (< 120 KB) or GIF/SVG untouched
  if (rawDataUrl.length < 160_000 || /^data:image\/(gif|svg)/i.test(rawDataUrl)) {
    return rawDataUrl;
  }

  return new Promise<string>((resolve) => {
    const img = new window.Image();
    img.onload = () => {
      const maxWidth = 1200;
      const scale = img.width > maxWidth ? maxWidth / img.width : 1;
      const w = Math.max(1, Math.round(img.width * scale));
      const h = Math.max(1, Math.round(img.height * scale));
      const canvas = document.createElement("canvas");
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        resolve(rawDataUrl);
        return;
      }
      ctx.drawImage(img, 0, 0, w, h);
      const isPng = file.type === "image/png";
      const out = canvas.toDataURL(isPng ? "image/webp" : "image/jpeg", 0.85);
      resolve(out.length < rawDataUrl.length ? out : rawDataUrl);
    };
    img.onerror = () => resolve(rawDataUrl);
    img.src = rawDataUrl;
  });
}

function escapeAttr(val: string): string {
  return val
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

export function BlogRichEditor({ value, onChange, placeholder }: BlogRichEditorProps) {
  const editorRef = useRef<HTMLDivElement | null>(null);
  const lastEmittedRef = useRef<string>("");
  const [processingImg, setProcessingImg] = useState(false);

  // Sync external value changes (open modal, AI generate, external image insert)
  useEffect(() => {
    const el = editorRef.current;
    if (!el) return;
    const normalized = value
      ? isHtmlContent(value)
        ? value
        : markdownToHtml(value)
      : "";

    if (normalized !== lastEmittedRef.current && el.innerHTML !== normalized) {
      el.innerHTML = normalized;
      lastEmittedRef.current = normalized;
    }
  }, [value]);

  const emitChange = () => {
    const el = editorRef.current;
    if (!el) return;
    const html = sanitizeRichHtml(el.innerHTML);
    lastEmittedRef.current = html;
    onChange(html);
  };

  const insertHtmlAtCursor = (htmlToInsert: string) => {
    const el = editorRef.current;
    if (!el) return;
    el.focus();

    const sel = window.getSelection();
    if (sel && sel.rangeCount > 0 && el.contains(sel.anchorNode)) {
      const range = sel.getRangeAt(0);
      range.deleteContents();
      const temp = document.createElement("div");
      temp.innerHTML = htmlToInsert;
      const frag = document.createDocumentFragment();
      let lastNode: Node | null = null;
      while (temp.firstChild) {
        lastNode = frag.appendChild(temp.firstChild);
      }
      range.insertNode(frag);
      if (lastNode) {
        const nextRange = document.createRange();
        nextRange.setStartAfter(lastNode);
        nextRange.collapse(true);
        sel.removeAllRanges();
        sel.addRange(nextRange);
      }
    } else {
      el.innerHTML += htmlToInsert;
    }

    emitChange();
  };

  const execFormat = (cmd: string, arg?: string) => {
    const el = editorRef.current;
    if (!el) return;
    el.focus();
    try {
      document.execCommand(cmd, false, arg);
    } catch {
      // Ignore unsupported execCommand in edge browsers
    }
    emitChange();
  };

  const handleInsertImageFiles = async (files: FileList | Blob[]) => {
    const list = Array.from(files).filter((f) => f.type.startsWith("image/"));
    if (list.length === 0) return;

    setProcessingImg(true);
    try {
      const htmlParts: string[] = [];
      for (const file of list) {
        const dataUrl = await fileToBase64DataUrl(file);
        const name = file instanceof File && file.name ? file.name.replace(/\.[^.]+$/, "") : "Ảnh minh họa";
        htmlParts.push(`<p><img src="${escapeAttr(dataUrl)}" alt="${escapeAttr(name)}" /></p>`);
      }
      insertHtmlAtCursor(htmlParts.join(""));
    } finally {
      setProcessingImg(false);
    }
  };

  const handlePaste = async (e: React.ClipboardEvent<HTMLDivElement>) => {
    const items = Array.from(e.clipboardData?.items || []);
    const imageItems = items.filter((item) => item.type.startsWith("image/"));

    if (imageItems.length > 0) {
      e.preventDefault();
      const blobs = imageItems
        .map((it) => it.getAsFile())
        .filter((f): f is File => Boolean(f));
      if (blobs.length > 0) {
        await handleInsertImageFiles(blobs);
      }
      return;
    }

    const htmlData = e.clipboardData?.getData("text/html");
    if (htmlData && htmlData.trim()) {
      e.preventDefault();
      const cleanHtml = sanitizeRichHtml(htmlData);
      if (cleanHtml) {
        insertHtmlAtCursor(cleanHtml);
      }
      return;
    }

    // Plain text fallback: keep default browser paste and sanitize afterward
    requestAnimationFrame(() => emitChange());
  };

  const handleDrop = async (e: React.DragEvent<HTMLDivElement>) => {
    const files = e.dataTransfer?.files;
    if (files && files.length > 0) {
      const hasImg = Array.from(files).some((f) => f.type.startsWith("image/"));
      if (hasImg) {
        e.preventDefault();
        await handleInsertImageFiles(files);
      }
    }
  };

  const toolbarBtnClass =
    "inline-flex items-center gap-1 rounded border border-[var(--border)] bg-[var(--surface)] px-2 py-1 font-hud text-[11px] font-bold text-[var(--text)] hover:border-[var(--cyan)]/60 hover:text-[var(--cyan)] transition-colors";

  return (
    <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-2)]/70 overflow-hidden focus-within:border-[var(--cyan)]/70">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-1.5 border-b border-[var(--border)] bg-[var(--surface)]/90 px-2.5 py-2">
        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => execFormat("formatBlock", "<h2>")}
          className={toolbarBtnClass}
          title="Tiêu đề lớn H2"
        >
          <Heading2 className="h-3.5 w-3.5" /> H2
        </button>
        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => execFormat("formatBlock", "<h3>")}
          className={toolbarBtnClass}
          title="Tiêu đề nhỏ H3"
        >
          <Heading3 className="h-3.5 w-3.5" /> H3
        </button>
        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => execFormat("formatBlock", "<p>")}
          className={toolbarBtnClass}
          title="Đoạn văn thường"
        >
          <Pilcrow className="h-3.5 w-3.5" /> Đoạn
        </button>
        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => execFormat("bold")}
          className={toolbarBtnClass}
          title="In đậm (Ctrl+B)"
        >
          <Bold className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => execFormat("italic")}
          className={toolbarBtnClass}
          title="In nghiêng (Ctrl+I)"
        >
          <Italic className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => execFormat("insertUnorderedList")}
          className={toolbarBtnClass}
          title="Danh sách gạch đầu dòng"
        >
          <List className="h-3.5 w-3.5" /> List
        </button>
        <label
          onMouseDown={(e) => e.preventDefault()}
          className="cursor-pointer inline-flex items-center gap-1 rounded border border-emerald-400/50 bg-emerald-500/15 px-2.5 py-1 font-hud text-[11px] font-bold text-emerald-300 hover:bg-emerald-500/25"
          title="Chèn ảnh trực tiếp vào bài dưới dạng Base64"
        >
          <ImagePlus className="h-3.5 w-3.5" />
          {processingImg ? "Đang xử lý ảnh..." : "Chèn ảnh Base64"}
          <input
            type="file"
            accept="image/*"
            multiple
            className="hidden"
            onChange={async (e) => {
              const files = e.target.files;
              e.target.value = "";
              if (files && files.length > 0) {
                await handleInsertImageFiles(files);
              }
            }}
          />
        </label>
        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => execFormat("removeFormat")}
          className={toolbarBtnClass}
          title="Xoá định dạng vùng chọn"
        >
          <Eraser className="h-3.5 w-3.5" />
        </button>
        <span className="ml-auto text-[11px] text-[var(--muted)]">
          Hỗ trợ Ctrl+V dán nhanh văn bản &amp; ảnh (tự chuyển Base64)
        </span>
      </div>

      {/* Editable Surface */}
      <div className="relative">
        {!value && placeholder && (
          <div className="pointer-events-none absolute inset-x-3.5 top-3 text-sm text-[var(--muted)]/60">
            {placeholder}
          </div>
        )}
        <div
          ref={editorRef}
          contentEditable
          suppressContentEditableWarning
          onInput={emitChange}
          onBlur={emitChange}
          onPaste={handlePaste}
          onDrop={handleDrop}
          className="min-h-[260px] max-h-[460px] overflow-y-auto px-3.5 py-3 text-sm text-[var(--text)] leading-relaxed outline-none [&_h2]:pt-2 [&_h2]:pb-1 [&_h2]:font-hud [&_h2]:text-lg [&_h2]:font-bold [&_h2]:text-[var(--amber)] [&_h3]:pt-1.5 [&_h3]:font-hud [&_h3]:text-base [&_h3]:font-bold [&_h3]:text-[var(--cyan)] [&_p]:my-1.5 [&_ul]:my-1.5 [&_ul]:pl-5 [&_ul]:list-disc [&_ol]:my-1.5 [&_ol]:pl-5 [&_ol]:list-decimal [&_strong]:font-bold [&_img]:my-2.5 [&_img]:max-h-[340px] [&_img]:w-auto [&_img]:max-w-full [&_img]:rounded-lg [&_img]:border [&_img]:border-[var(--border)]"
        />
      </div>
    </div>
  );
}

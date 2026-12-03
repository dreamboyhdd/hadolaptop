"use client";

import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { ExternalLink, X, ZoomIn } from "lucide-react";

interface ChatImageBubbleProps {
  src: string;
  alt?: string;
}

export function ChatImageBubble({
  src,
  alt = "Ảnh đính kèm",
}: ChatImageBubbleProps) {
  const [previewOpen, setPreviewOpen] = useState(false);

  useEffect(() => {
    if (!previewOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setPreviewOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [previewOpen]);

  const modal =
    previewOpen && typeof document !== "undefined"
      ? createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Xem ảnh phóng to"
            className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/85 p-4 backdrop-blur-sm"
            onClick={() => setPreviewOpen(false)}
          >
            <div
              className="relative max-h-[90vh] max-w-4xl flex flex-col items-end gap-2"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center gap-2">
                <a
                  href={src}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 rounded-lg border border-white/20 bg-black/70 px-3 py-1.5 text-xs font-semibold text-cyan-300 hover:bg-black/90"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  Mở tab mới
                </a>
                <button
                  type="button"
                  onClick={() => setPreviewOpen(false)}
                  aria-label="Đóng xem ảnh"
                  className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/20 bg-black/70 text-white hover:bg-black/90"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <img
                src={src}
                alt={alt}
                className="max-h-[82vh] max-w-full rounded-xl border border-cyan-400/40 object-contain shadow-2xl"
              />
            </div>
          </div>,
          document.body
        )
      : null;

  return (
    <>
      <button
        type="button"
        onClick={() => setPreviewOpen(true)}
        className="group relative block max-w-[240px] overflow-hidden rounded-xl border border-cyan-400/35 bg-black/30 shadow-md hover:border-cyan-300 transition-all cursor-zoom-in"
      >
        <img
          src={src}
          alt={alt}
          loading="lazy"
          className="max-h-52 w-auto max-w-full object-contain transition-transform duration-200 group-hover:scale-[1.02]"
        />
        <span className="pointer-events-none absolute right-1.5 bottom-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-black/65 text-white opacity-0 group-hover:opacity-100 transition-opacity">
          <ZoomIn className="h-3.5 w-3.5" />
        </span>
      </button>

      {modal}
    </>
  );
}

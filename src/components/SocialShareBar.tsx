"use client";

import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Check, ChevronDown, Copy, Share2, Smartphone, X } from "lucide-react";
import { toast } from "sonner";

export interface SocialShareBarProps {
  title: string;
  description?: string;
  /** Optional relative path (e.g. /laptop/dell-xps). Defaults to current window URL. */
  path?: string;
  /** Optional custom copy message (e.g. product title + price + specs). */
  shareText?: string;
  compact?: boolean;
}

function FacebookIcon({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M13.5 21v-7.5h2.5l.4-3h-2.9V8.6c0-.9.3-1.5 1.5-1.5h1.5V4.4c-.3 0-1.2-.1-2.2-.1-2.2 0-3.7 1.3-3.7 3.8v2.4H8v3h2.6V21h2.9z" />
    </svg>
  );
}

function ZaloIcon({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
      <path d="M9.5 9.5h5l-5 5h5" />
    </svg>
  );
}

function TelegramIcon({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M21.4 4.6c.4-.2.9.2.8.7l-3.1 14.6c-.1.5-.7.8-1.2.5l-4.5-3.3-2.2 2.1c-.3.3-.8.1-.9-.3l-.7-3.9 8.7-7.9c.3-.3-.1-.7-.5-.5L7.1 13.3 3.2 12c-.5-.2-.5-.9 0-1.1l18.2-6.3z" />
    </svg>
  );
}

function XIcon({ className = "h-3.5 w-3.5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
    </svg>
  );
}

export function SocialShareBar({
  title,
  description,
  path,
  shareText,
  compact = false,
}: SocialShareBarProps) {
  const [shareUrl, setShareUrl] = useState("");
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    if (typeof window === "undefined") return;
    const resolved = path
      ? `${window.location.origin}${path.startsWith("/") ? path : `/${path}`}`
      : window.location.href;
    setShareUrl(resolved);
  }, [path]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  const effectiveText =
    shareText || (description ? `${title} — ${description}` : title);

  const handleCopyLink = async () => {
    const url =
      shareUrl || (typeof window !== "undefined" ? window.location.href : "");
    if (!url) return;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      toast.success("Đã sao chép liên kết!");
      setTimeout(() => {
        setCopied(false);
        setOpen(false);
      }, 900);
    } catch {
      toast.error("Không thể sao chép liên kết.");
    }
  };

  const handleCopyForZalo = async () => {
    const url =
      shareUrl || (typeof window !== "undefined" ? window.location.href : "");
    if (!url) return;
    const payload = `${effectiveText}\n👉 ${url}`;
    try {
      await navigator.clipboard.writeText(payload);
      toast.success("Đã sao chép nội dung & link — dán vào Zalo / Messenger để gửi!");
      setOpen(false);
    } catch {
      toast.error("Không thể sao chép nội dung.");
    }
  };

  const handleNativeShare = async () => {
    const url =
      shareUrl || (typeof window !== "undefined" ? window.location.href : "");
    if (!url) return;
    if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
      try {
        await navigator.share({
          title,
          text: effectiveText,
          url,
        });
        setOpen(false);
        return;
      } catch {
        // user cancelled share sheet or browser blocked it
        return;
      }
    }
    try {
      await navigator.clipboard.writeText(`${effectiveText}\n👉 ${url}`);
      toast.info(
        "Trình duyệt chưa hỗ trợ Web Share trực tiếp — đã sao chép nội dung & link để bạn dán gửi!"
      );
      setOpen(false);
    } catch {
      toast.error("Không thể chia sẻ trên trình duyệt này.");
    }
  };

  const encodedUrl = encodeURIComponent(shareUrl);
  const encodedText = encodeURIComponent(effectiveText);

  const fbHref = shareUrl
    ? `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`
    : "#";
  const tgHref = shareUrl
    ? `https://t.me/share/url?url=${encodedUrl}&text=${encodedText}`
    : "#";
  const xHref = shareUrl
    ? `https://twitter.com/intent/tweet?url=${encodedUrl}&text=${encodeURIComponent(title)}`
    : "#";

  const renderShareModal = () =>
    open && mounted
      ? createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Chia sẻ liên kết"
            className="fixed inset-0 z-[200] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
            onClick={() => setOpen(false)}
          >
        <div
          className="hud-frame hud-chamfer w-full max-w-sm p-4 sm:p-5 space-y-2.5 shadow-2xl border border-cyan-400/35"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-center justify-between gap-2 border-b border-[var(--border)] pb-2.5">
            <div className="flex items-center gap-2 font-hud text-xs sm:text-sm font-bold uppercase tracking-wider text-[var(--cyan)]">
              <Share2 className="h-4 w-4" />
              <span>Chia sẻ liên kết</span>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Đóng"
              className="rounded-lg p-1 text-[var(--muted)] hover:bg-[var(--surface-2)] hover:text-[var(--text)] cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <p className="text-xs text-[var(--muted)] line-clamp-2">{title}</p>

          <div className="space-y-1 pt-0.5">
            <button
              type="button"
              onClick={handleNativeShare}
              className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-medium text-[var(--text)] hover:bg-cyan-500/15 hover:text-[var(--cyan)] transition-colors cursor-pointer"
            >
              <Smartphone className="h-4 w-4 text-[var(--cyan)] shrink-0" />
              <span>Chia sẻ qua ứng dụng khác</span>
            </button>

            <a
              href={fbHref}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => setOpen(false)}
              className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-[var(--text)] hover:bg-[#1877F2]/15 hover:text-[#60A5FA] transition-colors"
            >
              <FacebookIcon className="h-4 w-4 text-[#60A5FA] shrink-0" />
              <span>Chia sẻ lên Facebook</span>
            </a>

            <button
              type="button"
              onClick={handleCopyForZalo}
              className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-medium text-[var(--text)] hover:bg-sky-500/15 hover:text-sky-300 transition-colors cursor-pointer"
            >
              <ZaloIcon className="h-4 w-4 text-sky-400 shrink-0" />
              <span>Gửi qua Zalo / Messenger</span>
            </button>

            <a
              href={tgHref}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => setOpen(false)}
              className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-[var(--text)] hover:bg-cyan-500/15 hover:text-[var(--cyan)] transition-colors"
            >
              <TelegramIcon className="h-4 w-4 text-[var(--cyan)] shrink-0" />
              <span>Chia sẻ qua Telegram</span>
            </a>

            <a
              href={xHref}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => setOpen(false)}
              className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-[var(--text)] hover:bg-white/10 transition-colors"
            >
              <XIcon className="h-3.5 w-3.5 text-[var(--muted)] shrink-0" />
              <span>Chia sẻ lên X (Twitter)</span>
            </a>

            <div className="my-1 border-t hairline-border" />

            <button
              type="button"
              onClick={handleCopyLink}
              className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-bold text-[var(--amber)] hover:bg-amber-500/12 transition-colors cursor-pointer"
            >
              {copied ? (
                <Check className="h-4 w-4 text-emerald-400 shrink-0" />
              ) : (
                <Copy className="h-4 w-4 shrink-0" />
              )}
              <span>{copied ? "Đã sao chép liên kết!" : "Sao chép liên kết"}</span>
            </button>
          </div>
        </div>
      </div>,
          document.body
        )
      : null;

  if (compact) {
    return (
      <>
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-expanded={open}
          aria-haspopup="dialog"
          className={`liquid-glass-pill hud-chamfer-sm inline-flex h-8 shrink-0 items-center gap-1 sm:gap-1.5 px-2.5 sm:px-3 font-hud text-[11px] sm:text-[11.5px] font-bold transition-colors cursor-pointer whitespace-nowrap ${
            open ? "liquid-glass-pill-active" : "text-[var(--text)] hover:text-[var(--cyan)]"
          }`}
        >
          <Share2 className="h-3.5 w-3.5 text-[var(--cyan)] shrink-0" />
          <span>Chia sẻ</span>
          <ChevronDown className={`h-3 w-3 opacity-70 transition-transform ${open ? "rotate-180" : ""}`} />
        </button>
        {renderShareModal()}
      </>
    );
  }

  return (
    <div className="inline-flex flex-wrap items-center gap-2">
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-expanded={open}
        aria-haspopup="dialog"
        className={`liquid-glass-pill hud-chamfer-sm inline-flex h-8 items-center gap-1.5 px-3 font-hud text-xs font-bold transition-colors cursor-pointer ${
          open ? "liquid-glass-pill-active" : "text-[var(--text)] hover:text-[var(--cyan)]"
        }`}
      >
        <Share2 className="h-3.5 w-3.5 text-[var(--cyan)]" />
        <span>Chia sẻ</span>
        <ChevronDown className={`h-3 w-3 opacity-70 transition-transform ${open ? "rotate-180" : ""}`} />
      </button>

      <a
        href={fbHref}
        target="_blank"
        rel="noopener noreferrer"
        title="Chia sẻ lên Facebook"
        aria-label="Chia sẻ lên Facebook"
        className="liquid-glass-pill hud-chamfer-sm inline-flex h-8 w-8 items-center justify-center text-[#60A5FA] hover:border-[#1877F2]/60"
      >
        <FacebookIcon />
      </a>

      <button
        type="button"
        onClick={handleCopyForZalo}
        title="Gửi qua Zalo / Messenger"
        aria-label="Zalo / Messenger"
        className="liquid-glass-pill hud-chamfer-sm inline-flex h-8 w-8 items-center justify-center text-sky-300 hover:border-sky-400/60 cursor-pointer"
      >
        <ZaloIcon />
      </button>

      <a
        href={tgHref}
        target="_blank"
        rel="noopener noreferrer"
        title="Chia sẻ qua Telegram"
        aria-label="Telegram"
        className="liquid-glass-pill hud-chamfer-sm inline-flex h-8 w-8 items-center justify-center text-[var(--cyan)] hover:border-cyan-400/60"
      >
        <TelegramIcon />
      </a>

      <button
        type="button"
        onClick={handleCopyLink}
        className="liquid-glass-pill hud-chamfer-sm inline-flex h-8 items-center gap-1.5 px-3 font-hud text-[11.5px] font-bold text-[var(--amber)] cursor-pointer"
      >
        {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
        <span>{copied ? "Đã chép" : "Sao chép link"}</span>
      </button>

      {renderShareModal()}
    </div>
  );
}

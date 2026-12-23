"use client";

import React, { useEffect, useState } from "react";
import { Check, Copy, Share2 } from "lucide-react";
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

function FacebookIcon({ className = "h-3.5 w-3.5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M13.5 21v-7.5h2.5l.4-3h-2.9V8.6c0-.9.3-1.5 1.5-1.5h1.5V4.4c-.3 0-1.2-.1-2.2-.1-2.2 0-3.7 1.3-3.7 3.8v2.4H8v3h2.6V21h2.9z" />
    </svg>
  );
}

function ZaloIcon({ className = "h-3.5 w-3.5" }: { className?: string }) {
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

function TelegramIcon({ className = "h-3.5 w-3.5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M21.4 4.6c.4-.2.9.2.8.7l-3.1 14.6c-.1.5-.7.8-1.2.5l-4.5-3.3-2.2 2.1c-.3.3-.8.1-.9-.3l-.7-3.9 8.7-7.9c.3-.3-.1-.7-.5-.5L7.1 13.3 3.2 12c-.5-.2-.5-.9 0-1.1l18.2-6.3z" />
    </svg>
  );
}

function XIcon({ className = "h-3 w-3" }: { className?: string }) {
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
  const [canNativeShare, setCanNativeShare] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const resolved = path
      ? `${window.location.origin}${path.startsWith("/") ? path : `/${path}`}`
      : window.location.href;
    setShareUrl(resolved);
    setCanNativeShare(
      typeof navigator !== "undefined" && typeof navigator.share === "function"
    );
  }, [path]);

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
      setTimeout(() => setCopied(false), 2000);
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
    } catch {
      toast.error("Không thể sao chép nội dung.");
    }
  };

  const handleNativeShare = async () => {
    const url =
      shareUrl || (typeof window !== "undefined" ? window.location.href : "");
    if (!url || typeof navigator.share !== "function") return;
    try {
      await navigator.share({
        title,
        text: effectiveText,
        url,
      });
    } catch {
      // user cancelled share sheet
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

  const iconBtnClass =
    "inline-flex h-7 w-7 items-center justify-center rounded-full border border-transparent bg-[var(--surface)]/75 text-[var(--muted)] transition-all duration-150 hover:scale-105 cursor-pointer";

  return (
    <div
      className={`inline-flex flex-wrap items-center gap-1.5 rounded-full border border-[var(--border)]/80 bg-[var(--surface-2)]/65 backdrop-blur-md shadow-[inset_0_1px_0_var(--glass-specular)] ${
        compact ? "px-2 py-1" : "px-3 py-1.5"
      }`}
    >
      <span className="inline-flex items-center gap-1 pl-0.5 pr-1 text-[11px] font-medium text-[var(--muted)]">
        <Share2 className="h-3 w-3 text-[var(--cyan)]" />
        <span className="hidden sm:inline">Chia sẻ</span>
      </span>

      <span aria-hidden="true" className="h-3.5 w-px bg-[var(--border)]" />

      <a
        href={fbHref}
        target="_blank"
        rel="noopener noreferrer"
        title="Chia sẻ lên Facebook"
        aria-label="Chia sẻ lên Facebook"
        className={`${iconBtnClass} hover:border-[#1877F2]/45 hover:bg-[#1877F2]/15 hover:text-[#60A5FA]`}
      >
        <FacebookIcon />
      </a>

      <button
        type="button"
        onClick={handleCopyForZalo}
        title="Zalo / Messenger — Copy kèm mô tả để dán gửi ngay"
        aria-label="Zalo / Messenger"
        className={`${iconBtnClass} hover:border-sky-400/45 hover:bg-sky-500/15 hover:text-sky-300`}
      >
        <ZaloIcon />
      </button>

      <a
        href={tgHref}
        target="_blank"
        rel="noopener noreferrer"
        title="Chia sẻ lên Telegram"
        aria-label="Chia sẻ lên Telegram"
        className={`${iconBtnClass} hover:border-cyan-400/45 hover:bg-cyan-500/15 hover:text-[var(--cyan)]`}
      >
        <TelegramIcon />
      </a>

      <a
        href={xHref}
        target="_blank"
        rel="noopener noreferrer"
        title="Chia sẻ lên X"
        aria-label="Chia sẻ lên X"
        className={`${iconBtnClass} hover:border-[var(--border)] hover:bg-[var(--surface)] hover:text-[var(--text)]`}
      >
        <XIcon />
      </a>

      <span aria-hidden="true" className="h-3.5 w-px bg-[var(--border)]" />

      <button
        type="button"
        onClick={handleCopyLink}
        aria-label="Sao chép liên kết"
        className={`inline-flex h-7 items-center gap-1 rounded-full px-2.5 text-[11px] font-medium transition-all duration-150 cursor-pointer ${
          copied
            ? "bg-emerald-500/20 text-emerald-300 border border-emerald-400/40"
            : "bg-[var(--surface)]/80 text-[var(--text)] border border-[var(--border)]/70 hover:border-[var(--cyan)]/60 hover:text-[var(--cyan)]"
        }`}
      >
        {copied ? (
          <>
            <Check className="h-3 w-3" />
            <span>Đã chép</span>
          </>
        ) : (
          <>
            <Copy className="h-3 w-3" />
            <span>Sao chép</span>
          </>
        )}
      </button>

      {canNativeShare && (
        <button
          type="button"
          onClick={handleNativeShare}
          title="Mở bảng chia sẻ thiết bị"
          aria-label="Chia sẻ nhanh"
          className="inline-flex h-7 items-center gap-1 rounded-full border border-cyan-400/40 bg-cyan-500/12 px-2.5 text-[11px] font-semibold text-[var(--cyan)] hover:bg-cyan-500/22 transition-colors cursor-pointer"
        >
          <Share2 className="h-3 w-3" />
          <span>Gửi</span>
        </button>
      )}
    </div>
  );
}

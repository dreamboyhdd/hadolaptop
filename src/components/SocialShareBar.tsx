"use client";

import React, { useEffect, useState } from "react";
import { Check, Copy, MessageCircle, Send, Share2 } from "lucide-react";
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
    setCanNativeShare(typeof navigator !== "undefined" && typeof navigator.share === "function");
  }, [path]);

  const effectiveText = shareText || (description ? `${title} — ${description}` : title);

  const handleCopyLink = async () => {
    const url = shareUrl || (typeof window !== "undefined" ? window.location.href : "");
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
    const url = shareUrl || (typeof window !== "undefined" ? window.location.href : "");
    if (!url) return;
    const payload = `${effectiveText}\n👉 ${url}`;
    try {
      await navigator.clipboard.writeText(payload);
      toast.success("Đã sao chép nội dung & link — dán vào Zalo / Messenger để gửi ngay!");
    } catch {
      toast.error("Không thể sao chép nội dung.");
    }
  };

  const handleNativeShare = async () => {
    const url = shareUrl || (typeof window !== "undefined" ? window.location.href : "");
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

  return (
    <div
      className={`flex flex-wrap items-center gap-1.5 ${
        compact ? "" : "rounded-xl border border-[var(--border)] bg-[var(--surface-2)]/60 px-3 py-2"
      }`}
    >
      <span className="inline-flex items-center gap-1 font-hud text-[11px] font-bold uppercase tracking-wider text-[var(--muted)] mr-1">
        <Share2 className="h-3.5 w-3.5 text-[var(--cyan)]" />
        Chia sẻ:
      </span>

      {canNativeShare && (
        <button
          type="button"
          onClick={handleNativeShare}
          className="inline-flex items-center gap-1 rounded-lg border border-cyan-400/45 bg-cyan-500/15 px-2.5 py-1 font-hud text-[11px] font-bold text-[var(--cyan)] hover:bg-cyan-500/25 transition-colors cursor-pointer"
        >
          <Share2 className="h-3 w-3" />
          Chia sẻ nhanh
        </button>
      )}

      <a
        href={fbHref}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Chia sẻ lên Facebook"
        className="inline-flex items-center gap-1 rounded-lg border border-blue-400/40 bg-blue-500/12 px-2.5 py-1 font-hud text-[11px] font-bold text-blue-300 hover:bg-blue-500/25 transition-colors"
      >
        Facebook
      </a>

      <button
        type="button"
        onClick={handleCopyForZalo}
        aria-label="Sao chép để gửi qua Zalo hoặc Messenger"
        className="inline-flex items-center gap-1 rounded-lg border border-sky-400/40 bg-sky-500/12 px-2.5 py-1 font-hud text-[11px] font-bold text-sky-300 hover:bg-sky-500/25 transition-colors cursor-pointer"
      >
        <MessageCircle className="h-3 w-3" />
        Zalo / Messenger
      </button>

      <a
        href={tgHref}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Chia sẻ lên Telegram"
        className="inline-flex items-center gap-1 rounded-lg border border-cyan-400/35 bg-cyan-500/10 px-2.5 py-1 font-hud text-[11px] font-bold text-[var(--cyan)] hover:bg-cyan-500/20 transition-colors"
      >
        <Send className="h-3 w-3" />
        Telegram
      </a>

      <a
        href={xHref}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Chia sẻ lên X"
        className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1 font-hud text-[11px] font-bold text-[var(--text)] hover:border-[var(--cyan)] transition-colors"
      >
        X
      </a>

      <button
        type="button"
        onClick={handleCopyLink}
        aria-label="Sao chép liên kết"
        className="inline-flex items-center gap-1 rounded-lg border border-amber-400/40 bg-amber-500/12 px-2.5 py-1 font-hud text-[11px] font-bold text-[var(--amber)] hover:bg-amber-500/25 transition-colors cursor-pointer"
      >
        {copied ? <Check className="h-3 w-3 text-emerald-300" /> : <Copy className="h-3 w-3" />}
        {copied ? "Đã copy" : "Copy link"}
      </button>
    </div>
  );
}

import React from "react";
import Link from "next/link";
import { ArrowUpRight, Calendar, Clock, Eye } from "lucide-react";
import { SmartMedia } from "./SmartMedia";
import { formatDateTimeVi } from "@/lib/format";
import { stripHtmlAndBase64ToText } from "@/lib/html-content";

export interface BlogPostCardData {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  content?: string | null;
  coverImageUrl: string | null;
  tags?: string | null;
  views: number;
  createdAt: Date | string;
}

function estimateReadingMinutes(post: BlogPostCardData): number {
  const plain = stripHtmlAndBase64ToText(post.content || post.excerpt || "");
  const words = plain ? plain.split(/\s+/).length : 120;
  return Math.max(2, Math.min(15, Math.round(words / 180)));
}

function getPrimaryTag(tags?: string | null): string {
  if (!tags) return "Cẩm nang";
  const first = tags
    .split(",")
    .map((t) => t.trim())
    .find(Boolean);
  return first || "Cẩm nang";
}

export function BlogPostCard({ post }: { post: BlogPostCardData }) {
  const primaryTag = getPrimaryTag(post.tags);
  const readMins = estimateReadingMinutes(post);

  return (
    <Link
      href={`/tin-tuc/${post.slug}`}
      className="group relative flex h-full flex-col overflow-hidden rounded-[22px] border border-[var(--border)] bg-[var(--surface)] shadow-[0_12px_30px_rgba(0,0,0,0.18)] transition-all duration-300 hover:-translate-y-1.5 hover:border-cyan-400/60 hover:shadow-[0_22px_44px_-14px_rgba(37,244,238,0.24)]"
    >
      <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#070f1d]">
        <SmartMedia
          src={post.coverImageUrl}
          alt={post.title}
          placeholderColor="#102a43"
          placeholderLabel={primaryTag}
          className="h-full w-full transition-transform duration-700 ease-out group-hover:scale-105"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#06101f]/75 via-transparent to-black/15" />

        <div className="absolute inset-x-4 top-4 flex items-center justify-between gap-2">
          <span className="max-w-[65%] truncate rounded-full border border-white/20 bg-black/45 px-3 py-1 font-hud text-[10px] font-bold text-cyan-100 backdrop-blur-md">
            {primaryTag}
          </span>
          <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-white/15 bg-black/50 px-2.5 py-1 text-[10px] font-semibold text-white backdrop-blur-md">
            <Clock className="h-3 w-3 text-emerald-300" />
            {readMins} phút
          </span>
        </div>
        <div className="absolute inset-x-4 bottom-3.5 flex items-center justify-between gap-3 text-[10px] text-white/85">
          <span className="inline-flex items-center gap-1.5">
            <Calendar className="h-3 w-3 text-cyan-200" />
            {formatDateTimeVi(post.createdAt)}
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-black/35 px-2 py-1 backdrop-blur">
            <Eye className="h-3 w-3 text-amber-300" />
            {post.views}
          </span>
        </div>
      </div>

      <div className="flex flex-1 flex-col justify-between gap-4 p-4 sm:p-5">
        <div className="space-y-2.5">
          <h2 className="min-h-[2.8em] text-base font-extrabold leading-snug tracking-[-0.02em] text-[var(--text)] transition-colors line-clamp-2 group-hover:text-[var(--cyan)]">
            {post.title}
          </h2>
          <p className="min-h-[3.25rem] text-xs leading-[1.65] text-[var(--muted)] line-clamp-3">
            {post.excerpt}
          </p>
        </div>

        <div className="flex items-center justify-between border-t hairline-border pt-3.5">
          <span className="font-hud text-[10px] font-bold tracking-wide text-[var(--cyan)]">
            ĐỌC BÀI VIẾT
          </span>
          <span className="flex h-9 w-9 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--surface-2)] text-[var(--amber)] transition-all group-hover:border-[var(--cyan)] group-hover:bg-[var(--cyan)] group-hover:text-slate-950">
            <ArrowUpRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
          </span>
        </div>
      </div>
    </Link>
  );
}

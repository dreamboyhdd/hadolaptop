import React from "react";
import Link from "next/link";
import { ArrowUpRight, Calendar, Clock, Eye, Sparkles } from "lucide-react";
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

export function BlogPostCard({
  post,
  featured = false,
}: {
  post: BlogPostCardData;
  featured?: boolean;
}) {
  const primaryTag = getPrimaryTag(post.tags);
  const readMins = estimateReadingMinutes(post);

  if (featured) {
    return (
      <Link
        href={`/tin-tuc/${post.slug}`}
        className="group relative grid grid-cols-1 md:grid-cols-12 overflow-hidden rounded-[22px] border border-[var(--border)] bg-[var(--surface)] shadow-[0_14px_38px_rgba(0,0,0,0.24)] transition-all duration-300 hover:border-cyan-400/75 hover:shadow-[0_22px_50px_-14px_rgba(37,244,238,0.24)]"
      >
        <div className="md:col-span-6 relative aspect-[16/10] md:aspect-auto md:min-h-[260px] md:max-h-[310px] overflow-hidden bg-[#070f1d]">
          <SmartMedia
            src={post.coverImageUrl}
            alt={post.title}
            placeholderColor="#102a43"
            placeholderLabel="Bài viết nổi bật"
            className="h-full w-full transition-transform duration-700 ease-out group-hover:scale-105"
          />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[var(--surface)] via-transparent to-transparent md:bg-gradient-to-r md:from-transparent md:via-transparent md:to-[var(--surface)]" />

          <div className="absolute left-3.5 top-3.5 flex items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-full bg-[var(--amber)] px-3 py-1 font-hud text-[10px] font-extrabold uppercase tracking-wider text-slate-950 shadow">
              <Sparkles className="h-3 w-3" /> Nổi bật
            </span>
            <span className="rounded-full border border-white/15 bg-black/65 px-2.5 py-1 font-hud text-[10px] font-bold text-cyan-300 backdrop-blur-md">
              {primaryTag}
            </span>
          </div>
        </div>

        <div className="md:col-span-6 relative flex flex-col justify-between p-5 sm:p-6 space-y-4">
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center gap-3 text-xs text-[var(--muted)]">
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="h-3.5 w-3.5 text-[var(--cyan)]" />
                {formatDateTimeVi(post.createdAt)}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5 text-[var(--teal)]" />
                {readMins} phút đọc
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Eye className="h-3.5 w-3.5 text-[var(--amber)]" />
                {post.views}
              </span>
            </div>

            <h2 className="text-lg sm:text-2xl font-black leading-snug tracking-[-0.02em] text-[var(--text)] group-hover:text-[var(--cyan)] transition-colors line-clamp-2">
              {post.title}
            </h2>

            <p className="text-xs sm:text-sm text-[var(--muted)] leading-relaxed line-clamp-3">
              {post.excerpt}
            </p>
          </div>

          <div className="flex items-center justify-between border-t hairline-border pt-3.5">
            <span className="font-hud text-xs font-bold text-[var(--amber)]">
              Đọc bài chi tiết
            </span>
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[var(--amber)] text-slate-950 shadow-[0_4px_14px_rgba(242,177,52,0.28)] group-hover:scale-105 transition-transform">
              <ArrowUpRight className="h-4 w-4" />
            </span>
          </div>
        </div>
      </Link>
    );
  }

  return (
    <Link
      href={`/tin-tuc/${post.slug}`}
      className="group relative flex h-full flex-col overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-[0_10px_24px_rgba(0,0,0,0.16)] transition-all duration-300 hover:-translate-y-1 hover:border-cyan-400/60 hover:shadow-[0_18px_36px_-14px_rgba(37,244,238,0.22)]"
    >
      <div className="relative aspect-[16/9] w-full overflow-hidden bg-[#070f1d]">
        <SmartMedia
          src={post.coverImageUrl}
          alt={post.title}
          placeholderColor="#102a43"
          placeholderLabel={primaryTag}
          className="h-full w-full transition-transform duration-700 ease-out group-hover:scale-105"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#06101f]/75 via-transparent to-black/15" />

        <div className="absolute inset-x-2.5 top-2.5 flex items-center justify-between gap-2">
          <span className="max-w-[65%] truncate rounded-full border border-white/20 bg-black/45 px-2.5 py-0.5 font-hud text-[9.5px] font-bold text-cyan-100 backdrop-blur-md">
            {primaryTag}
          </span>
          <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-white/15 bg-black/50 px-2 py-0.5 text-[9.5px] font-semibold text-white backdrop-blur-md">
            <Clock className="h-2.5 w-2.5 text-emerald-300" />
            {readMins} phút
          </span>
        </div>
        <div className="absolute inset-x-2.5 bottom-2 flex items-center justify-between gap-2 text-[9.5px] text-white/85">
          <span className="inline-flex items-center gap-1">
            <Calendar className="h-2.5 w-2.5 text-cyan-200" />
            {formatDateTimeVi(post.createdAt)}
          </span>
          <span className="inline-flex items-center gap-1 rounded-full bg-black/35 px-1.5 py-0.5 backdrop-blur">
            <Eye className="h-2.5 w-2.5 text-amber-300" />
            {post.views}
          </span>
        </div>
      </div>

      <div className="flex flex-1 flex-col justify-between gap-2.5 p-3 sm:p-3.5">
        <div className="space-y-1.5">
          <h2 className="min-h-[2.6em] text-sm font-extrabold leading-snug tracking-[-0.015em] text-[var(--text)] transition-colors line-clamp-2 group-hover:text-[var(--cyan)] sm:text-[15px]">
            {post.title}
          </h2>
          <p className="min-h-[2.4rem] text-[11.5px] leading-[1.55] text-[var(--muted)] line-clamp-2">
            {post.excerpt}
          </p>
        </div>

        <div className="flex items-center justify-between border-t hairline-border pt-2.5">
          <span className="font-hud text-[9.5px] font-bold tracking-wide text-[var(--cyan)]">
            ĐỌC BÀI VIẾT
          </span>
          <span className="flex h-7 w-7 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--surface-2)] text-[var(--amber)] transition-all group-hover:border-[var(--cyan)] group-hover:bg-[var(--cyan)] group-hover:text-slate-950">
            <ArrowUpRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
          </span>
        </div>
      </div>
    </Link>
  );
}

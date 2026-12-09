"use client";

import React, { useEffect, useState } from "react";
import { ChevronDown, Loader2 } from "lucide-react";
import { BlogPostCard, type BlogPostCardData } from "./BlogPostCard";

interface BlogFeedClientProps {
  initialPosts: BlogPostCardData[];
  totalPosts: number;
  q: string;
  sort: "newest" | "views";
  pageSize: number;
}

export function BlogFeedClient({
  initialPosts,
  totalPosts,
  q,
  sort,
  pageSize,
}: BlogFeedClientProps) {
  const [posts, setPosts] = useState<BlogPostCardData[]>(initialPosts);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setPosts(initialPosts);
  }, [initialPosts]);

  const remaining = Math.max(0, totalPosts - posts.length);

  const handleLoadMore = async () => {
    if (loading || remaining <= 0) return;
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (q) params.set("q", q);
      if (sort !== "newest") params.set("sort", sort);
      params.set("skip", String(posts.length));
      params.set("take", String(pageSize));

      const res = await fetch(`/api/blog?${params.toString()}`);
      if (!res.ok) return;
      const data = await res.json();
      const nextPosts: BlogPostCardData[] = Array.isArray(data.posts) ? data.posts : [];
      if (nextPosts.length > 0) {
        setPosts((prev) => {
          const seen = new Set(prev.map((p) => p.id));
          return [...prev, ...nextPosts.filter((p) => !seen.has(p.id))];
        });
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3 xl:grid-cols-4">
        {posts.map((post) => (
          <BlogPostCard key={post.id} post={post} />
        ))}
      </div>

      {remaining > 0 && (
        <div className="flex flex-col items-center gap-2 pt-2">
          <button
            type="button"
            onClick={handleLoadMore}
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-full border border-[var(--cyan-border)] bg-[var(--surface)] px-6 py-2.5 font-hud text-xs font-bold text-[var(--cyan)] shadow-sm transition-all hover:border-[var(--cyan)] hover:bg-[var(--cyan-soft)] disabled:opacity-60"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Đang tải thêm...
              </>
            ) : (
              <>
                <span>Xem thêm {remaining} bài viết</span>
                <ChevronDown className="h-4 w-4" />
              </>
            )}
          </button>
          <span className="text-[11px] text-[var(--muted)]">
            Đang hiển thị {posts.length} / {totalPosts} bài viết
          </span>
        </div>
      )}
    </div>
  );
}

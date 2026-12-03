"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Modal } from "antd";
import {
  CheckCircle2,
  Edit3,
  Eye,
  Flame,
  ImagePlus,
  Newspaper,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  Sparkles,
  Star,
  Tag,
  Trash2,
  Upload,
} from "lucide-react";
import { DeleteConfirmModal } from "./DeleteConfirmModal";
import { BlogArticleContent } from "../BlogArticleContent";
import { SmartMedia } from "../SmartMedia";
import { formatDateTimeVi, formatVnd, parseJsonSafe } from "@/lib/format";

interface MinimalLaptop {
  id: string;
  title: string;
  slug: string;
  price: number;
  status: string;
  flashSalePrice?: number | null;
  flashSaleEndsAt?: string | Date | null;
}

interface CouponRow {
  id: string;
  code: string;
  description: string;
  discountType: string;
  discountValue: number;
  minOrderAmount: number;
  maxDiscount: number | null;
  maxUses: number;
  usedCount: number;
  isActive: boolean;
  expiresAt: string | null;
}

interface BlogPostRow {
  id: string;
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  coverImageUrl: string | null;
  tags: string;
  relatedLaptopIds: string;
  metaTitle: string | null;
  metaDescription: string | null;
  published: boolean;
  views: number;
  createdAt: string;
}

interface ReviewRow {
  id: string;
  laptopId: string;
  reviewerName: string;
  orderCode: string;
  rating: number;
  comment: string;
  photoUrls: string;
  isVerified: boolean;
  isApproved: boolean;
  createdAt: string;
  laptop?: { title: string; slug: string };
}

interface Props {
  section: "marketing" | "blog" | "reviews";
  laptops: MinimalLaptop[];
  notify: (type: "ok" | "err", text: string) => void;
  onRefreshLaptops?: () => void;
}

export function AdminMarketingAndReviewsPanel({
  section,
  laptops,
  notify,
  onRefreshLaptops,
}: Props) {
  const [coupons, setCoupons] = useState<CouponRow[]>([]);
  const [flashItems, setFlashItems] = useState<MinimalLaptop[]>([]);
  const [posts, setPosts] = useState<BlogPostRow[]>([]);
  const [reviews, setReviews] = useState<ReviewRow[]>([]);
  const [loading, setLoading] = useState(false);

  // Flash Sale form state
  const [fsLaptopId, setFsLaptopId] = useState("");
  const [fsPrice, setFsPrice] = useState<number>(0);
  const [fsHours, setFsHours] = useState<number>(48);
  const [savingFs, setSavingFs] = useState(false);

  // Coupon modal state
  const [couponModalOpen, setCouponModalOpen] = useState(false);
  const [cCode, setCCode] = useState("");
  const [cDesc, setCDesc] = useState("");
  const [cType, setCType] = useState<"FIXED" | "PERCENT">("FIXED");
  const [cValue, setCValue] = useState<number>(300000);
  const [cMinOrder, setCMinOrder] = useState<number>(5000000);
  const [cMaxDiscount, setCMaxDiscount] = useState<number>(1000000);
  const [cMaxUses, setCMaxUses] = useState<number>(50);
  const [cExpiresDate, setCExpiresDate] = useState("");
  const [savingCoupon, setSavingCoupon] = useState(false);

  // Blog modal state
  const [blogModalOpen, setBlogModalOpen] = useState(false);
  const [editingPostId, setEditingPostId] = useState<string | null>(null);
  const [bTitle, setBTitle] = useState("");
  const [bSlug, setBSlug] = useState("");
  const [bExcerpt, setBExcerpt] = useState("");
  const [bContent, setBContent] = useState("");
  const [bCover, setBCover] = useState("");
  const [bTags, setBTags] = useState("");
  const [bMetaTitle, setBMetaTitle] = useState("");
  const [bMetaDescription, setBMetaDescription] = useState("");
  const [bRelatedIds, setBRelatedIds] = useState<string[]>([]);
  const [bPublished, setBPublished] = useState(true);
  const [savingBlog, setSavingBlog] = useState(false);
  const [bSeedContent, setBSeedContent] = useState("");
  const [bLaptopSearch, setBLaptopSearch] = useState("");
  const [generatingBlog, setGeneratingBlog] = useState(false);
  const [checkingDup, setCheckingDup] = useState(false);
  const [uploadingBlogImg, setUploadingBlogImg] = useState(false);
  const [blogModalView, setBlogModalView] = useState<"edit" | "preview">("edit");
  const [dupResult, setDupResult] = useState<{
    overlapPercent: number;
    uniquenessPercent: number;
    similarPostTitle: string | null;
  } | null>(null);

  // Delete dialog
  const [deleteTarget, setDeleteTarget] = useState<{
    kind: "coupon" | "blog" | "review";
    id: string;
    label: string;
  } | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadSectionData = useCallback(async () => {
    setLoading(true);
    try {
      if (section === "marketing") {
        const [cRes, fRes] = await Promise.all([
          fetch("/api/admin/coupons", { cache: "no-store" }),
          fetch("/api/admin/flash-sales", { cache: "no-store" }),
        ]);
        if (cRes.ok) {
          const d = await cRes.json();
          setCoupons(Array.isArray(d.coupons) ? d.coupons : []);
        }
        if (fRes.ok) {
          const d = await fRes.json();
          setFlashItems(Array.isArray(d.items) ? d.items : []);
        }
      } else if (section === "blog") {
        const res = await fetch("/api/blog?includeDrafts=1", { cache: "no-store" });
        if (res.ok) {
          const d = await res.json();
          setPosts(Array.isArray(d.posts) ? d.posts : []);
        }
      } else if (section === "reviews") {
        const res = await fetch("/api/reviews?all=1", { cache: "no-store" });
        if (res.ok) {
          const d = await res.json();
          setReviews(Array.isArray(d.reviews) ? d.reviews : []);
        }
      }
    } catch {
      notify("err", "Không thể tải dữ liệu");
    } finally {
      setLoading(false);
    }
  }, [notify, section]);

  useEffect(() => {
    loadSectionData();
  }, [loadSectionData]);

  // --- FLASH SALE ---
  const handleAssignFlashSale = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fsLaptopId || fsPrice <= 0) {
      notify("err", "Vui lòng chọn laptop và nhập giá Flash Sale > 0");
      return;
    }
    setSavingFs(true);
    try {
      const endsAt = new Date(
        Date.now() + Math.max(1, fsHours) * 3600 * 1000
      ).toISOString();
      const res = await fetch("/api/admin/flash-sales", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          laptopId: fsLaptopId,
          flashSalePrice: fsPrice,
          flashSaleEndsAt: endsAt,
        }),
      });
      if (res.ok) {
        notify("ok", "Đã kích hoạt Flash Sale!");
        setFsPrice(0);
        await loadSectionData();
        onRefreshLaptops?.();
      } else {
        notify("err", "Không thể bật Flash Sale");
      }
    } finally {
      setSavingFs(false);
    }
  };

  const handleClearFlashSale = async (laptopId: string) => {
    const res = await fetch("/api/admin/flash-sales", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        laptopId,
        flashSalePrice: null,
        flashSaleEndsAt: null,
      }),
    });
    if (res.ok) {
      notify("ok", "Đã gỡ khỏi Flash Sale.");
      await loadSectionData();
      onRefreshLaptops?.();
    }
  };

  // --- COUPONS ---
  const handleCreateCoupon = async () => {
    if (!cCode.trim()) {
      notify("err", "Vui lòng nhập mã giảm giá");
      return;
    }
    setSavingCoupon(true);
    try {
      const res = await fetch("/api/admin/coupons", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code: cCode.trim().toUpperCase(),
          description: cDesc,
          discountType: cType,
          discountValue: cValue,
          minOrderAmount: cMinOrder,
          maxDiscount: cType === "PERCENT" ? cMaxDiscount : null,
          maxUses: cMaxUses,
          isActive: true,
          expiresAt: cExpiresDate ? new Date(`${cExpiresDate}T23:59:59`).toISOString() : null,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        setCoupons((prev) => [data.coupon, ...prev]);
        setCouponModalOpen(false);
        setCCode("");
        setCDesc("");
        notify("ok", "Đã tạo mã giảm giá!");
      } else {
        notify("err", data.error || "Không thể tạo mã");
      }
    } finally {
      setSavingCoupon(false);
    }
  };

  const handleToggleCoupon = async (coupon: CouponRow) => {
    const res = await fetch(`/api/admin/coupons/${coupon.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: !coupon.isActive }),
    });
    if (res.ok) {
      const d = await res.json();
      setCoupons((prev) => prev.map((c) => (c.id === coupon.id ? d.coupon : c)));
      notify("ok", "Đã cập nhật trạng thái mã.");
    }
  };

  // --- BLOG ---
  const openCreateBlog = () => {
    setEditingPostId(null);
    setBTitle("");
    setBSlug("");
    setBExcerpt("");
    setBContent("");
    setBCover("");
    setBTags("Cẩm nang, Review Laptop");
    setBMetaTitle("");
    setBMetaDescription("");
    setBRelatedIds([]);
    setBSeedContent("");
    setBLaptopSearch("");
    setDupResult(null);
    setBlogModalView("edit");
    setBPublished(true);
    setBlogModalOpen(true);
  };

  const openEditBlog = (p: BlogPostRow, initialView: "edit" | "preview" = "edit") => {
    setEditingPostId(p.id);
    setBTitle(p.title);
    setBSlug(p.slug);
    setBExcerpt(p.excerpt);
    setBContent(p.content);
    setBCover(p.coverImageUrl || "");
    setBTags(p.tags);
    setBMetaTitle(p.metaTitle || "");
    setBMetaDescription(p.metaDescription || "");
    setBRelatedIds(parseJsonSafe<string[]>(p.relatedLaptopIds, []));
    setBSeedContent("");
    setBLaptopSearch("");
    setDupResult(null);
    setBlogModalView(initialView);
    setBPublished(p.published);
    setBlogModalOpen(true);
  };

  const handleUploadBlogImage = async (
    file: File,
    target: "cover" | "content"
  ) => {
    setUploadingBlogImg(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/media", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok || !data?.asset?.url) {
        notify("err", data.error || "Upload ảnh thất bại");
        return;
      }
      const url: string = data.asset.url;
      if (target === "cover") {
        setBCover(url);
        notify("ok", "Đã upload ảnh bìa bài viết!");
      } else {
        setBContent((prev) =>
          `${prev.trimEnd()}\n\n![Ảnh minh họa bài viết](${url})\n\n`.trimStart()
        );
        notify("ok", "Đã chèn ảnh vào nội dung bài viết!");
      }
    } catch {
      notify("err", "Lỗi kết nối khi upload ảnh");
    } finally {
      setUploadingBlogImg(false);
    }
  };

  const handleGenerateBlogAi = async () => {
    if (bSeedContent.trim().length < 10 && bRelatedIds.length === 0) {
      notify(
        "err",
        "Hãy dán đoạn nội dung gợi ý hoặc chọn ít nhất 1 sản phẩm Laptop để AI viết bài."
      );
      return;
    }
    setGeneratingBlog(true);
    try {
      const res = await fetch("/api/admin/generate-blog", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "generate",
          seedContent: bSeedContent.trim(),
          laptopIds: bRelatedIds,
          excludeBlogId: editingPostId || "",
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        notify("err", data.error || "Không thể tạo bài blog bằng AI");
        return;
      }
      if (data.title) setBTitle(data.title);
      if (data.slug) setBSlug(data.slug);
      if (data.excerpt) setBExcerpt(data.excerpt);
      if (data.content) setBContent(data.content);
      if (data.tags) setBTags(data.tags);
      if (data.metaTitle) setBMetaTitle(data.metaTitle);
      if (data.metaDescription) setBMetaDescription(data.metaDescription);
      if (Array.isArray(data.suggestedLaptopIds) && data.suggestedLaptopIds.length > 0) {
        setBRelatedIds((prev) =>
          Array.from(new Set([...prev, ...data.suggestedLaptopIds]))
        );
      }
      setDupResult({
        overlapPercent: data.overlapPercent ?? 0,
        uniquenessPercent: data.uniquenessPercent ?? 100,
        similarPostTitle: data.similarPostTitle ?? null,
      });
      const src = data.source === "gemini-ai" ? "Gemini AI" : "AI Nội Bộ";
      notify("ok", `Đã viết xong bài Blog bằng ${src} (Độ mới ${data.uniquenessPercent ?? 100}%)!`);
    } catch {
      notify("err", "Lỗi kết nối khi tạo bài Blog");
    } finally {
      setGeneratingBlog(false);
    }
  };

  const handleCheckBlogDuplication = async () => {
    if ((bTitle + bContent).trim().length < 20) {
      notify("err", "Vui lòng nhập tiêu đề và nội dung trước khi kiểm tra trùng lặp.");
      return;
    }
    setCheckingDup(true);
    try {
      const res = await fetch("/api/admin/generate-blog", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "check",
          title: bTitle,
          content: bContent,
          excludeBlogId: editingPostId || "",
        }),
      });
      const data = await res.json();
      if (res.ok) {
        setDupResult({
          overlapPercent: data.overlapPercent ?? 0,
          uniquenessPercent: data.uniquenessPercent ?? 100,
          similarPostTitle: data.similarPostTitle ?? null,
        });
        notify(
          data.overlapPercent >= 25 ? "err" : "ok",
          `Độ mới nội dung: ${data.uniquenessPercent}% (Trùng lặp: ${data.overlapPercent}%)`
        );
      }
    } finally {
      setCheckingDup(false);
    }
  };

  const handleSaveBlog = async () => {
    if (bTitle.trim().length < 5 || bContent.trim().length < 20) {
      notify("err", "Tiêu đề >= 5 ký tự và nội dung >= 20 ký tự");
      return;
    }
    setSavingBlog(true);
    try {
      const payload = {
        title: bTitle,
        slug: bSlug,
        excerpt: bExcerpt,
        content: bContent,
        coverImageUrl: bCover || null,
        tags: bTags,
        relatedLaptopIds: bRelatedIds,
        metaTitle: bMetaTitle.trim() || null,
        metaDescription: bMetaDescription.trim() || null,
        published: bPublished,
      };
      const res = await fetch(
        editingPostId ? `/api/blog/${editingPostId}` : "/api/blog",
        {
          method: editingPostId ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        }
      );
      const data = await res.json();
      if (res.ok) {
        if (editingPostId) {
          setPosts((prev) =>
            prev.map((p) => (p.id === editingPostId ? data.post : p))
          );
        } else {
          setPosts((prev) => [data.post, ...prev]);
        }
        setBlogModalOpen(false);
        notify("ok", editingPostId ? "Đã cập nhật bài viết!" : "Đã xuất bản bài viết!");
      } else {
        notify("err", data.error || "Lưu bài viết thất bại");
      }
    } finally {
      setSavingBlog(false);
    }
  };

  // --- REVIEWS ---
  const handleToggleReview = async (
    id: string,
    field: "isApproved" | "isVerified",
    val: boolean
  ) => {
    const res = await fetch(`/api/admin/reviews/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ [field]: val }),
    });
    if (res.ok) {
      setReviews((prev) =>
        prev.map((r) => (r.id === id ? { ...r, [field]: val } : r))
      );
      notify("ok", "Đã cập nhật đánh giá.");
    }
  };

  // --- DELETE ---
  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const url =
        deleteTarget.kind === "coupon"
          ? `/api/admin/coupons/${deleteTarget.id}`
          : deleteTarget.kind === "blog"
            ? `/api/blog/${deleteTarget.id}`
            : `/api/admin/reviews/${deleteTarget.id}`;
      const res = await fetch(url, { method: "DELETE" });
      if (res.ok) {
        if (deleteTarget.kind === "coupon") {
          setCoupons((prev) => prev.filter((c) => c.id !== deleteTarget.id));
        } else if (deleteTarget.kind === "blog") {
          setPosts((prev) => prev.filter((p) => p.id !== deleteTarget.id));
        } else {
          setReviews((prev) => prev.filter((r) => r.id !== deleteTarget.id));
        }
        setDeleteTarget(null);
        notify("ok", "Đã xóa thành công.");
      } else {
        notify("err", "Không thể xóa mục này.");
      }
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-3">
        <h2 className="font-hud text-base font-bold text-[var(--text)] flex items-center gap-2">
          {section === "marketing" && (
            <>
              <Flame className="h-5 w-5 text-red-400" />
              Flash Sale & Mã Giảm Giá
            </>
          )}
          {section === "blog" && (
            <>
              <Newspaper className="h-5 w-5 text-cyan-400" />
              Blog Tin Tức & Cẩm Nang SEO ({posts.length})
            </>
          )}
          {section === "reviews" && (
            <>
              <Star className="h-5 w-5 text-[var(--amber)]" />
              Đánh Giá Khách Hàng ({reviews.length})
            </>
          )}
        </h2>

        <div className="flex items-center gap-2">
          {section === "blog" && (
            <button
              type="button"
              onClick={openCreateBlog}
              className="hud-btn-gold hud-chamfer-sm inline-flex items-center gap-1.5 px-3.5 py-2 font-hud text-xs font-bold uppercase"
            >
              <Plus className="h-3.5 w-3.5" /> Viết bài mới
            </button>
          )}
          {section === "marketing" && (
            <button
              type="button"
              onClick={() => setCouponModalOpen(true)}
              className="hud-btn-gold hud-chamfer-sm inline-flex items-center gap-1.5 px-3.5 py-2 font-hud text-xs font-bold uppercase"
            >
              <Plus className="h-3.5 w-3.5" /> Tạo Mã Giảm Giá
            </button>
          )}
          <button
            type="button"
            onClick={loadSectionData}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2 font-hud text-xs text-[var(--text)]"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
            Tải lại
          </button>
        </div>
      </div>

      {/* SECTION: MARKETING (FLASH SALE + COUPONS) */}
      {section === "marketing" && (
        <div className="space-y-6">
          <form
            onSubmit={handleAssignFlashSale}
            className="hud-frame p-4 sm:p-5 space-y-4 border-red-500/35"
          >
            <h3 className="font-hud text-sm font-bold text-red-400 flex items-center gap-2">
              <Flame className="h-4 w-4" /> Gán Laptop vào Flash Sale Trang Chủ
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-3 items-end">
              <div className="md:col-span-2">
                <label className="mb-1 block font-hud text-xs text-[var(--muted)]">
                  Chọn laptop đang bán
                </label>
                <select
                  value={fsLaptopId}
                  onChange={(e) => {
                    const id = e.target.value;
                    setFsLaptopId(id);
                    const found = laptops.find((l) => l.id === id);
                    if (found) setFsPrice(Math.max(1000000, found.price - 500000));
                  }}
                  className="w-full rounded-lg border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2 text-sm"
                >
                  <option value="">-- Chọn máy --</option>
                  {laptops
                    .filter((l) => l.status === "AVAILABLE")
                    .map((l) => (
                      <option key={l.id} value={l.id}>
                        {l.title} ({formatVnd(l.price)})
                      </option>
                    ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block font-hud text-xs text-[var(--muted)]">
                  Giá Flash Sale (VNĐ)
                </label>
                <input
                  type="number"
                  value={fsPrice || ""}
                  onChange={(e) => setFsPrice(Number(e.target.value))}
                  placeholder="9500000"
                  className="w-full rounded-lg border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2 text-sm"
                />
              </div>
              <div className="flex gap-2 items-end">
                <div className="w-24">
                  <label className="mb-1 block font-hud text-xs text-[var(--muted)]">
                    Số giờ
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={720}
                    value={fsHours}
                    onChange={(e) => setFsHours(Number(e.target.value))}
                    className="w-full rounded-lg border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2 text-sm"
                  />
                </div>
                <button
                  type="submit"
                  disabled={savingFs}
                  className="flex-1 rounded-lg bg-red-500 px-3 py-2 font-hud text-xs font-bold uppercase text-white hover:bg-red-400"
                >
                  Kích hoạt
                </button>
              </div>
            </div>

            {flashItems.length > 0 && (
              <div className="space-y-2 pt-2">
                <div className="font-hud text-xs font-bold text-[var(--muted)]">
                  Đang chạy Flash Sale ({flashItems.length}):
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                  {flashItems.map((it) => (
                    <div
                      key={it.id}
                      className="flex items-center justify-between gap-2 rounded-xl border border-red-500/30 bg-[var(--surface-2)] px-3 py-2"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-[var(--text)] truncate">
                          {it.title}
                        </div>
                        <div className="text-[11px] text-red-400 font-hud">
                          {formatVnd(it.flashSalePrice || 0)} (gốc{" "}
                          {formatVnd(it.price)}) • hết hạn{" "}
                          {it.flashSaleEndsAt
                            ? formatDateTimeVi(it.flashSaleEndsAt)
                            : ""}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleClearFlashSale(it.id)}
                        className="shrink-0 rounded-lg border border-red-500/40 px-2 py-1 text-[11px] text-red-300 hover:bg-red-500/15"
                      >
                        Tắt Sale
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </form>

          {/* Coupons list */}
          <div className="hud-frame p-4 sm:p-5 space-y-3">
            <h3 className="font-hud text-sm font-bold text-[var(--amber)] flex items-center gap-2">
              <Tag className="h-4 w-4" /> Danh sách Mã Giảm Giá ({coupons.length})
            </h3>
            {coupons.length === 0 ? (
              <div className="text-sm text-[var(--muted)]">
                Chưa có mã giảm giá nào.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {coupons.map((c) => (
                  <div
                    key={c.id}
                    className="rounded-xl border border-[var(--border)] bg-[var(--surface-2)] p-3.5 flex items-start justify-between gap-3"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-hud text-sm font-bold text-[var(--amber)]">
                          {c.code}
                        </span>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                            c.isActive
                              ? "bg-emerald-500/15 text-emerald-300"
                              : "bg-slate-500/20 text-[var(--muted)]"
                          }`}
                        >
                          {c.isActive ? "Đang bật" : "Đang tắt"}
                        </span>
                      </div>
                      <div className="text-xs text-[var(--text)]">
                        Giảm:{" "}
                        <strong className="text-cyan-300">
                          {c.discountType === "PERCENT"
                            ? `${c.discountValue}%`
                            : formatVnd(c.discountValue)}
                        </strong>{" "}
                        • Đơn tối thiểu {formatVnd(c.minOrderAmount)}
                      </div>
                      <div className="text-[11px] text-[var(--muted)]">
                        Đã dùng {c.usedCount}/{c.maxUses} lượt
                        {c.description ? ` • ${c.description}` : ""}
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleToggleCoupon(c)}
                        className="rounded-lg border border-[var(--border)] px-2.5 py-1 text-xs text-[var(--text)] hover:border-cyan-400"
                      >
                        {c.isActive ? "Tắt" : "Bật"}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setDeleteTarget({
                            kind: "coupon",
                            id: c.id,
                            label: c.code,
                          })
                        }
                        className="rounded-lg border border-red-500/40 bg-red-500/10 p-1.5 text-red-400"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* SECTION: BLOG */}
      {section === "blog" && (
        <div className="space-y-3">
          {posts.length === 0 ? (
            <div className="hud-frame p-8 text-center text-sm text-[var(--muted)]">
              Chưa có bài viết blog nào. Hãy bấm &ldquo;Viết bài mới&rdquo; để tăng SEO!
            </div>
          ) : (
            posts.map((p) => (
              <div
                key={p.id}
                className="hud-frame p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`rounded-full px-2 py-0.5 font-hud text-[10px] font-bold ${
                        p.published
                          ? "bg-emerald-500/15 text-emerald-300"
                          : "bg-amber-500/15 text-[var(--amber)]"
                      }`}
                    >
                      {p.published ? "Đã xuất bản" : "Bản nháp"}
                    </span>
                    <span className="font-hud text-sm font-bold text-[var(--text)] truncate">
                      {p.title}
                    </span>
                  </div>
                  <div className="text-xs text-[var(--muted)]">
                    /tin-tuc/{p.slug} • {p.views} lượt đọc •{" "}
                    {formatDateTimeVi(p.createdAt)}
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => openEditBlog(p, "preview")}
                    className="inline-flex items-center gap-1 rounded-lg border border-purple-400/40 bg-purple-500/10 px-3 py-1.5 font-hud text-xs text-purple-300"
                  >
                    <Eye className="h-3.5 w-3.5" /> Xem trước
                  </button>
                  <button
                    type="button"
                    onClick={() => openEditBlog(p, "edit")}
                    className="inline-flex items-center gap-1 rounded-lg border border-cyan-400/40 bg-cyan-500/10 px-3 py-1.5 font-hud text-xs text-cyan-300"
                  >
                    <Edit3 className="h-3.5 w-3.5" /> Sửa
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setDeleteTarget({
                        kind: "blog",
                        id: p.id,
                        label: p.title,
                      })
                    }
                    className="rounded-lg border border-red-500/40 bg-red-500/10 p-1.5 text-red-400"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* SECTION: REVIEWS */}
      {section === "reviews" && (
        <div className="space-y-3">
          {reviews.length === 0 ? (
            <div className="hud-frame p-8 text-center text-sm text-[var(--muted)]">
              Chưa có đánh giá nào từ khách hàng.
            </div>
          ) : (
            reviews.map((rv) => {
              const photos = parseJsonSafe<string[]>(rv.photoUrls, []);
              return (
                <div key={rv.id} className="hud-frame p-4 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <strong className="text-sm text-[var(--text)]">
                          {rv.reviewerName}
                        </strong>
                        <span className="font-hud text-xs font-bold text-[var(--amber)]">
                          {"★".repeat(rv.rating)}
                        </span>
                        {rv.isVerified && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold text-emerald-300">
                            <ShieldCheck className="h-3 w-3" /> Đã mua hàng
                          </span>
                        )}
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                            rv.isApproved
                              ? "bg-cyan-500/15 text-cyan-300"
                              : "bg-red-500/15 text-red-300"
                          }`}
                        >
                          {rv.isApproved ? "Đang hiển thị" : "Đang ẩn"}
                        </span>
                      </div>
                      <div className="text-xs text-[var(--muted)]">
                        Máy: {rv.laptop?.title || rv.laptopId}
                        {rv.orderCode ? ` • Mã đơn: #${rv.orderCode}` : ""} •{" "}
                        {formatDateTimeVi(rv.createdAt)}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          handleToggleReview(rv.id, "isVerified", !rv.isVerified)
                        }
                        className="rounded-lg border border-emerald-400/40 px-2.5 py-1 text-xs text-emerald-300"
                      >
                        {rv.isVerified ? "Bỏ xác nhận mua" : "Duyệt Đã mua"}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          handleToggleReview(rv.id, "isApproved", !rv.isApproved)
                        }
                        className="rounded-lg border border-cyan-400/40 px-2.5 py-1 text-xs text-cyan-300"
                      >
                        {rv.isApproved ? "Ẩn" : "Hiện"}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setDeleteTarget({
                            kind: "review",
                            id: rv.id,
                            label: rv.reviewerName,
                          })
                        }
                        className="rounded-lg border border-red-500/40 bg-red-500/10 p-1.5 text-red-400"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  <p className="text-xs sm:text-sm text-[var(--text)]">
                    {rv.comment}
                  </p>
                  {photos.length > 0 && (
                    <div className="flex flex-wrap gap-2">
                      {photos.map((url, idx) => (
                        <img
                          key={idx}
                          src={url}
                          alt="Ảnh đánh giá"
                          className="h-14 w-14 rounded-lg object-cover border border-[var(--border)]"
                        />
                      ))}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}

      {/* Modal Tạo Mã Giảm Giá */}
      <Modal
        open={couponModalOpen}
        onCancel={() => setCouponModalOpen(false)}
        onOk={handleCreateCoupon}
        confirmLoading={savingCoupon}
        okText="Tạo mã giảm giá"
        cancelText="Hủy"
        title={
          <span className="font-hud text-sm font-bold text-[var(--amber)]">
            Tạo Mã Giảm Giá Mới
          </span>
        }
      >
        <div className="space-y-3 py-2">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block font-hud text-xs text-[var(--muted)]">
                Mã code (VD: TANBINH300K)
              </label>
              <input
                type="text"
                value={cCode}
                onChange={(e) => setCCode(e.target.value.toUpperCase())}
                placeholder="TANBINH300K"
                className="w-full rounded-lg border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2 text-sm uppercase"
              />
            </div>
            <div>
              <label className="mb-1 block font-hud text-xs text-[var(--muted)]">
                Loại giảm
              </label>
              <select
                value={cType}
                onChange={(e) =>
                  setCType(e.target.value as "FIXED" | "PERCENT")
                }
                className="w-full rounded-lg border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2 text-sm"
              >
                <option value="FIXED">Trừ tiền trực tiếp (VNĐ)</option>
                <option value="PERCENT">Giảm theo phần trăm (%)</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block font-hud text-xs text-[var(--muted)]">
                Giá trị giảm ({cType === "PERCENT" ? "%" : "VNĐ"})
              </label>
              <input
                type="number"
                value={cValue}
                onChange={(e) => setCValue(Number(e.target.value))}
                className="w-full rounded-lg border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block font-hud text-xs text-[var(--muted)]">
                Đơn tối thiểu (VNĐ)
              </label>
              <input
                type="number"
                value={cMinOrder}
                onChange={(e) => setCMinOrder(Number(e.target.value))}
                className="w-full rounded-lg border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2 text-sm"
              />
            </div>
          </div>

          {cType === "PERCENT" && (
            <div>
              <label className="mb-1 block font-hud text-xs text-[var(--muted)]">
                Giảm tối đa (VNĐ)
              </label>
              <input
                type="number"
                value={cMaxDiscount}
                onChange={(e) => setCMaxDiscount(Number(e.target.value))}
                className="w-full rounded-lg border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2 text-sm"
              />
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block font-hud text-xs text-[var(--muted)]">
                Số lượt dùng tối đa
              </label>
              <input
                type="number"
                value={cMaxUses}
                onChange={(e) => setCMaxUses(Number(e.target.value))}
                className="w-full rounded-lg border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block font-hud text-xs text-[var(--muted)]">
                Ngày hết hạn (tùy chọn)
              </label>
              <input
                type="date"
                value={cExpiresDate}
                onChange={(e) => setCExpiresDate(e.target.value)}
                className="w-full rounded-lg border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block font-hud text-xs text-[var(--muted)]">
              Mô tả ngắn
            </label>
            <input
              type="text"
              value={cDesc}
              onChange={(e) => setCDesc(e.target.value)}
              placeholder="Giảm 300k cho khách đặt online"
              className="w-full rounded-lg border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2 text-sm"
            />
          </div>
        </div>
      </Modal>

      {/* Modal Soạn / Sửa Blog */}
      <Modal
        open={blogModalOpen}
        width={860}
        onCancel={() => setBlogModalOpen(false)}
        onOk={handleSaveBlog}
        confirmLoading={savingBlog}
        okText={editingPostId ? "Lưu thay đổi" : "Xuất bản bài viết"}
        cancelText="Đóng"
        title={
          <div className="flex flex-wrap items-center justify-between gap-3 pr-8">
            <span className="font-hud text-sm font-bold text-cyan-300">
              {editingPostId ? "Chỉnh sửa bài viết Blog" : "Viết bài Blog & Cẩm nang SEO bằng AI"}
            </span>
            <div className="inline-flex rounded-lg border border-[var(--border)] bg-[var(--surface-2)] p-0.5 text-xs">
              <button
                type="button"
                onClick={() => setBlogModalView("edit")}
                className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1 font-hud font-bold transition ${
                  blogModalView === "edit"
                    ? "bg-cyan-500 text-slate-950"
                    : "text-[var(--muted)] hover:text-[var(--text)]"
                }`}
              >
                <Edit3 className="h-3.5 w-3.5" /> Soạn thảo & AI
              </button>
              <button
                type="button"
                onClick={() => setBlogModalView("preview")}
                className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1 font-hud font-bold transition ${
                  blogModalView === "preview"
                    ? "bg-[var(--amber)] text-slate-950"
                    : "text-[var(--muted)] hover:text-[var(--text)]"
                }`}
              >
                <Eye className="h-3.5 w-3.5" /> Xem trước bài viết
              </button>
            </div>
          </div>
        }
      >
        {blogModalView === "preview" ? (
          <div className="space-y-5 py-2 max-h-[70vh] overflow-y-auto pr-1">
            <article className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-7 space-y-5">
              <div className="space-y-2.5 border-b border-[var(--border)] pb-4">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`rounded-full px-2.5 py-0.5 font-hud text-[10px] font-bold ${
                      bPublished
                        ? "bg-emerald-500/15 text-emerald-300"
                        : "bg-amber-500/15 text-[var(--amber)]"
                    }`}
                  >
                    {bPublished ? "Công khai" : "Bản nháp"}
                  </span>
                  {bTags
                    .split(",")
                    .map((t) => t.trim())
                    .filter(Boolean)
                    .map((tag) => (
                      <span
                        key={tag}
                        className="rounded-md border border-[var(--border)] bg-[var(--surface-2)] px-2 py-0.5 text-[11px] text-[var(--muted)]"
                      >
                        {tag}
                      </span>
                    ))}
                </div>
                <h1 className="text-xl sm:text-2xl font-extrabold text-[var(--text)] leading-tight">
                  {bTitle.trim() || "(Chưa nhập tiêu đề bài viết)"}
                </h1>
              </div>

              {bCover && (
                <div className="overflow-hidden rounded-xl border border-[var(--border)] aspect-video max-h-[340px]">
                  <SmartMedia src={bCover} alt={bTitle || "Ảnh bìa"} className="h-full w-full" />
                </div>
              )}

              {bExcerpt.trim() && (
                <p className="rounded-xl border-l-2 border-[var(--amber)] bg-[var(--surface-2)]/70 p-3.5 text-sm font-medium text-[var(--text)] leading-relaxed">
                  {bExcerpt}
                </p>
              )}

              {bContent.trim() ? (
                <BlogArticleContent content={bContent} />
              ) : (
                <p className="text-sm text-[var(--muted)] italic">
                  (Chưa có nội dung bài viết. Quay lại tab &ldquo;Soạn thảo &amp; AI&rdquo; để viết hoặc dùng AI.)
                </p>
              )}

              {bRelatedIds.length > 0 && (
                <div className="border-t border-[var(--border)] pt-4 space-y-2">
                  <div className="font-hud text-xs font-bold uppercase text-[var(--amber)]">
                    Laptop gợi ý đính kèm trong bài ({bRelatedIds.length})
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {laptops
                      .filter((l) => bRelatedIds.includes(l.id))
                      .map((l) => (
                        <div
                          key={l.id}
                          className="flex items-center justify-between gap-2 rounded-lg border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2 text-xs"
                        >
                          <span className="font-semibold text-[var(--text)] truncate">
                            {l.title}
                          </span>
                          <span className="font-hud font-bold text-[var(--amber)] shrink-0">
                            {formatVnd(l.price)}
                          </span>
                        </div>
                      ))}
                  </div>
                </div>
              )}
            </article>

            {/* Google Snippet Preview */}
            <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-2)]/50 p-3.5 space-y-1">
              <div className="font-hud text-[10px] uppercase tracking-wider text-[var(--muted)]">
                Xem trước hiển thị trên Google
              </div>
              <div className="text-[11px] text-[var(--teal)] truncate">
                laptoptanbinh.vn/tin-tuc/{bSlug || "tu-dong-tao-slug"}
              </div>
              <div className="text-sm font-semibold text-cyan-300 line-clamp-1">
                {bMetaTitle || bTitle || "Tiêu đề bài viết | Laptop Tân Bình"}
              </div>
              <div className="text-xs text-[var(--muted)] line-clamp-2">
                {bMetaDescription || bExcerpt || "Mô tả bài viết..."}
              </div>
            </div>
          </div>
        ) : (
        <div className="space-y-4 py-2">
          {/* AI Blog Writer & Product Selector */}
          <div className="rounded-xl border border-purple-400/45 bg-gradient-to-br from-purple-500/10 via-[var(--surface-2)]/70 to-cyan-500/5 p-3.5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="font-hud text-xs font-bold uppercase tracking-wider text-purple-300 flex items-center gap-1.5">
                  <Sparkles className="h-4 w-4" />
                  1. Trợ lý AI Viết Blog Chống Trùng Lặp
                </div>
                <p className="text-[11px] text-[var(--muted)] mt-0.5">
                  Chọn sản phẩm bên dưới hoặc dán 1 đoạn nội dung/chủ đề để AI tự tìm thông tin máy liên quan trong kho, viết bài chuẩn SEO và kiểm tra độ trùng lặp.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={checkingDup}
                  onClick={handleCheckBlogDuplication}
                  className="inline-flex items-center gap-1 rounded-lg border border-cyan-400/45 bg-cyan-500/10 px-2.5 py-1.5 font-hud text-[11px] text-cyan-300 hover:bg-cyan-500/20 disabled:opacity-60"
                >
                  <ShieldCheck className="h-3.5 w-3.5" />
                  {checkingDup ? "Đang quét..." : "Kiểm tra trùng lặp"}
                </button>
                <button
                  type="button"
                  disabled={generatingBlog}
                  onClick={handleGenerateBlogAi}
                  className="hud-btn-purple hud-chamfer-sm inline-flex items-center gap-1.5 px-3.5 py-1.5 font-hud text-[11px] font-bold uppercase disabled:opacity-60"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  {generatingBlog ? "AI đang tìm & viết bài..." : "Viết Blog bằng AI"}
                </button>
              </div>
            </div>

            <textarea
              rows={3}
              value={bSeedContent}
              onChange={(e) => setBSeedContent(e.target.value)}
              placeholder="Dán 1 đoạn nội dung thô, thông số, hoặc ghi chú chủ đề (VD: Cần chọn laptop Dell Latitude hay ThinkPad tầm 12 triệu cho sinh viên IT, pin trâu, bàn phím gõ sướng...)"
              className="w-full rounded-lg border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2 text-xs sm:text-sm"
            />

            <div>
              <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
                <label className="font-hud text-xs text-[var(--muted)]">
                  Chọn Laptop để AI viết bài & gắn link gợi ý ({bRelatedIds.length} máy đã chọn)
                </label>
                <div className="relative w-full sm:w-56">
                  <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--muted)]" />
                  <input
                    type="text"
                    value={bLaptopSearch}
                    onChange={(e) => setBLaptopSearch(e.target.value)}
                    placeholder="Lọc tên laptop..."
                    className="w-full rounded-lg border border-[var(--border)] bg-[var(--surface-2)] pl-8 pr-2.5 py-1 text-xs"
                  />
                </div>
              </div>
              <div className="max-h-32 overflow-y-auto rounded-lg border border-[var(--border)] bg-[var(--surface-2)] p-2 grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                {laptops
                  .filter((l) => {
                    const q = bLaptopSearch.trim().toLowerCase();
                    return !q || l.title.toLowerCase().includes(q);
                  })
                  .slice(0, 40)
                  .map((l) => {
                    const checked = bRelatedIds.includes(l.id);
                    return (
                      <label
                        key={l.id}
                        className={`flex items-center gap-2 rounded px-2 py-1 text-xs cursor-pointer transition ${
                          checked
                            ? "bg-cyan-500/15 text-cyan-200 border border-cyan-400/40"
                            : "text-[var(--text)] hover:bg-[var(--surface)]"
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() =>
                            setBRelatedIds((prev) =>
                              checked
                                ? prev.filter((id) => id !== l.id)
                                : [...prev, l.id]
                            )
                          }
                        />
                        <span className="truncate">
                          {l.title} ({formatVnd(l.price)})
                        </span>
                      </label>
                    );
                  })}
              </div>
            </div>

            {dupResult && (
              <div
                className={`rounded-lg border px-3 py-2 text-xs flex flex-wrap items-center justify-between gap-2 ${
                  dupResult.overlapPercent < 25
                    ? "border-emerald-400/40 bg-emerald-500/10 text-emerald-300"
                    : "border-amber-400/50 bg-amber-500/10 text-[var(--amber)]"
                }`}
              >
                <span className="font-semibold">
                  Độ mới nội dung (Unique): {dupResult.uniquenessPercent}% • Trùng lặp tối đa:{" "}
                  {dupResult.overlapPercent}%
                  {dupResult.overlapPercent < 25
                    ? " (Đạt chuẩn SEO ít trùng lặp)"
                    : " (Hơi cao — nên chỉnh sửa thêm hoặc bấm Viết lại)"}
                </span>
                {dupResult.similarPostTitle && (
                  <span className="text-[11px] opacity-90">
                    Gần nhất với bài: &ldquo;{dupResult.similarPostTitle}&rdquo;
                  </span>
                )}
              </div>
            )}
          </div>

          <div>
            <label className="mb-1 block font-hud text-xs text-[var(--muted)]">
              Tiêu đề bài viết *
            </label>
            <input
              type="text"
              value={bTitle}
              onChange={(e) => setBTitle(e.target.value)}
              placeholder="Ví dụ: Top 5 Laptop Đồ Họa Đáng Mua Nhất Dưới 15 Triệu 2026"
              className="w-full rounded-lg border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2 text-sm"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block font-hud text-xs text-[var(--muted)]">
                Slug URL (tùy chọn)
              </label>
              <input
                type="text"
                value={bSlug}
                onChange={(e) => setBSlug(e.target.value)}
                placeholder="Để trống để tự tạo từ tiêu đề"
                className="w-full rounded-lg border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block font-hud text-xs text-[var(--muted)]">
                Tags (ngăn cách bằng dấu phẩy)
              </label>
              <input
                type="text"
                value={bTags}
                onChange={(e) => setBTags(e.target.value)}
                className="w-full rounded-lg border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2 text-sm"
              />
            </div>
          </div>
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="font-hud text-xs text-[var(--muted)]">
                Ảnh bìa bài viết (Upload trực tiếp hoặc dán URL)
              </label>
              <label className="cursor-pointer inline-flex items-center gap-1.5 rounded-lg border border-cyan-400/50 bg-cyan-500/15 px-3 py-1.5 font-hud text-[11px] font-bold text-cyan-300 hover:bg-cyan-500/25">
                <Upload className="h-3.5 w-3.5" />
                {uploadingBlogImg ? "Đang upload..." : "Upload Ảnh Bìa"}
                <input
                  type="file"
                  accept="image/*"
                  disabled={uploadingBlogImg}
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    e.target.value = "";
                    if (f) handleUploadBlogImage(f, "cover");
                  }}
                />
              </label>
            </div>
            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3">
              {bCover && (
                <div className="relative h-16 w-28 shrink-0 overflow-hidden rounded-lg border border-[var(--border)]">
                  <SmartMedia src={bCover} alt="Ảnh bìa" compact className="h-full w-full" />
                  <button
                    type="button"
                    onClick={() => setBCover("")}
                    aria-label="Xóa ảnh bìa"
                    className="absolute right-1 top-1 rounded bg-black/75 px-1.5 text-[10px] text-red-300"
                  >
                    ×
                  </button>
                </div>
              )}
              <input
                type="text"
                value={bCover}
                onChange={(e) => setBCover(e.target.value)}
                placeholder="/uploads/... hoặc URL ảnh"
                className="flex-1 w-full rounded-lg border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2 text-sm"
              />
            </div>
          </div>
          <div>
            <label className="mb-1 block font-hud text-xs text-[var(--muted)]">
              Tóm tắt ngắn (Excerpt)
            </label>
            <textarea
              rows={2}
              value={bExcerpt}
              onChange={(e) => setBExcerpt(e.target.value)}
              className="w-full rounded-lg border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
              <label className="font-hud text-xs text-[var(--muted)]">
                Nội dung bài viết (hỗ trợ ## tiêu đề, **chữ đậm**, chèn ảnh ![mô tả](url)) *
              </label>
              <label className="cursor-pointer inline-flex items-center gap-1 rounded-lg border border-purple-400/50 bg-purple-500/15 px-2.5 py-1 font-hud text-[11px] font-bold text-purple-300 hover:bg-purple-500/25">
                <ImagePlus className="h-3.5 w-3.5" />
                {uploadingBlogImg ? "Đang tải..." : "Upload & Chèn ảnh vào bài"}
                <input
                  type="file"
                  accept="image/*"
                  disabled={uploadingBlogImg}
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    e.target.value = "";
                    if (f) handleUploadBlogImage(f, "content");
                  }}
                />
              </label>
            </div>
            <textarea
              rows={8}
              value={bContent}
              onChange={(e) => setBContent(e.target.value)}
              placeholder={"## 1. Xác định đúng nhu cầu sử dụng...\nNội dung chi tiết..."}
              className="w-full rounded-lg border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2 text-sm font-mono"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block font-hud text-xs text-[var(--muted)]">
                SEO Meta Title (tự tạo bởi AI)
              </label>
              <input
                type="text"
                value={bMetaTitle}
                onChange={(e) => setBMetaTitle(e.target.value)}
                placeholder="Tối đa 60 ký tự..."
                className="w-full rounded-lg border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block font-hud text-xs text-[var(--muted)]">
                SEO Meta Description (tự tạo bởi AI)
              </label>
              <input
                type="text"
                value={bMetaDescription}
                onChange={(e) => setBMetaDescription(e.target.value)}
                placeholder="Tối đa 155 ký tự..."
                className="w-full rounded-lg border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2 text-sm"
              />
            </div>
          </div>
          <label className="flex items-center gap-2 text-xs font-semibold text-[var(--teal)]">
            <input
              type="checkbox"
              checked={bPublished}
              onChange={(e) => setBPublished(e.target.checked)}
            />
            Xuất bản công khai ngay trên trang /tin-tuc
          </label>
        </div>
        )}
      </Modal>

      <DeleteConfirmModal
        open={Boolean(deleteTarget)}
        title="Xác nhận xóa"
        description={`Bạn có chắc muốn xóa "${deleteTarget?.label || ""}" không?`}
        loading={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}

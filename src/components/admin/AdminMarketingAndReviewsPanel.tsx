"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import dayjs from "dayjs";
import "dayjs/locale/vi";
import { Button, DatePicker, Input, InputNumber, Modal, Rate, Select, Table, Tag, Tooltip } from "antd";
import type { ColumnsType } from "antd/es/table";
import viVN from "antd/es/date-picker/locale/vi_VN";
import {
  CheckCircle2,
  Clock,
  Edit3,
  ExternalLink,
  Eye,
  Flame,
  FolderOpen,
  ImagePlus,
  Loader2,
  Newspaper,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  Sparkles,
  Star,
  Tag as TagIcon,
  Trash2,
  Upload,
  X,
  Zap,
  ZoomIn,
} from "lucide-react";
import { BulkSelectionBar } from "./BulkSelectionBar";
import { DeleteConfirmModal } from "./DeleteConfirmModal";
import { AdminSeoGrowthPanel } from "./AdminSeoGrowthPanel";
import { BlogRichEditor } from "./BlogRichEditor";
import { CdnImagePickerModal } from "./CdnImagePickerModal";
import { BlogArticleContent } from "../BlogArticleContent";
import { SmartMedia } from "../SmartMedia";
import { useStore } from "../StoreProvider";
import { formatDateTimeVi, formatVnd, parseJsonSafe } from "@/lib/format";
import {
  isHtmlContent,
  markdownToHtml,
  stripHtmlAndBase64ToText,
} from "@/lib/html-content";

dayjs.locale("vi");

interface MinimalLaptop {
  id: string;
  title: string;
  slug: string;
  price: number;
  status: string;
  coverImageUrl?: string | null;
  flashSalePrice?: number | null;
  flashSaleEndsAt?: string | Date | null;
  flashSaleBackupPrice?: number | null;
  flashSaleAutoSlot?: string | null;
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
  source?: string;
  isVerified: boolean;
  isApproved: boolean;
  createdAt: string;
  laptop?: { title: string; slug: string; coverImageUrl?: string | null };
}

interface Props {
  section: "marketing" | "blog" | "reviews";
  laptops: MinimalLaptop[];
  notify: (type: "ok" | "err", text: string) => void;
  onRefreshLaptops?: () => void;
  storeName?: string;
  siteUrl?: string;
}

export function AdminMarketingAndReviewsPanel({
  section,
  laptops,
  notify,
  onRefreshLaptops,
  storeName,
  siteUrl,
}: Props) {
  const { brand } = useStore();
  const effectiveStoreName = storeName?.trim() || brand.storeName;
  const effectiveDomainHost = (siteUrl?.trim() || "https://tenmien-cua-ban.vn")
    .replace(/^https?:\/\//i, "")
    .replace(/\/+$/, "");

  const [coupons, setCoupons] = useState<CouponRow[]>([]);
  const [flashItems, setFlashItems] = useState<MinimalLaptop[]>([]);
  const [autoFsEnabled, setAutoFsEnabled] = useState(true);
  const [autoFsSlotLabel, setAutoFsSlotLabel] = useState("");
  const [autoFsSlotEndsAt, setAutoFsSlotEndsAt] = useState("");
  const [togglingAutoFs, setTogglingAutoFs] = useState(false);
  const [rotatingAutoFs, setRotatingAutoFs] = useState(false);
  const [previewImg, setPreviewImg] = useState<{ url: string; title: string } | null>(null);
  const [posts, setPosts] = useState<BlogPostRow[]>([]);
  const [reviews, setReviews] = useState<ReviewRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [pingingIndexNow, setPingingIndexNow] = useState(false);
  const [blogSubTab, setBlogSubTab] = useState<"posts" | "landing" | "redirects">("posts");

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
  const [cExpiryPreset, setCExpiryPreset] = useState<string>("30");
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
  const [cdnPickerOpen, setCdnPickerOpen] = useState(false);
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

  // Blog filtering & pagination state
  const [blogSearch, setBlogSearch] = useState("");
  const [blogStatusFilter, setBlogStatusFilter] = useState<"ALL" | "PUBLISHED" | "DRAFT">("ALL");
  const [blogSort, setBlogSort] = useState<"newest" | "views">("newest");
  const [blogPage, setBlogPage] = useState(1);
  const [blogPageSize, setBlogPageSize] = useState(10);
  const [selectedBlogIds, setSelectedBlogIds] = useState<string[]>([]);
  const [aiBatchRunning, setAiBatchRunning] = useState(false);
  const [aiBatchProgress, setAiBatchProgress] = useState<{
    current: number;
    total: number;
    currentLaptop: string;
    createdPosts: number;
    skippedLaptops: number;
  } | null>(null);

  const filteredPosts = useMemo(() => {
    const q = blogSearch.trim().toLowerCase();
    const list = posts.filter((p) => {
      if (blogStatusFilter === "PUBLISHED" && !p.published) return false;
      if (blogStatusFilter === "DRAFT" && p.published) return false;
      if (q) {
        const hay = `${p.title} ${p.slug} ${p.tags || ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
    if (blogSort === "views") {
      return [...list].sort((a, b) => b.views - a.views);
    }
    return list;
  }, [posts, blogSearch, blogStatusFilter, blogSort]);

  const safeBlogPage = Math.min(
    blogPage,
    Math.max(1, Math.ceil(filteredPosts.length / blogPageSize))
  );

  // Reviews filtering, selection, AI fake seed & edit state
  const [reviewSearch, setReviewSearch] = useState("");
  const [reviewSourceFilter, setReviewSourceFilter] = useState<"ALL" | "USER" | "AI_SEED">("ALL");
  const [reviewApprovedFilter, setReviewApprovedFilter] = useState<"ALL" | "APPROVED" | "HIDDEN">("ALL");
  const [reviewRatingFilter, setReviewRatingFilter] = useState<"ALL" | "5" | "4" | "LOW">("ALL");
  const [selectedReviewIds, setSelectedReviewIds] = useState<string[]>([]);
  const [seedingAiReviews, setSeedingAiReviews] = useState(false);

  const [editingReview, setEditingReview] = useState<ReviewRow | null>(null);
  const [editRevName, setEditRevName] = useState("");
  const [editRevRating, setEditRevRating] = useState(5);
  const [editRevComment, setEditRevComment] = useState("");
  const [editRevDate, setEditRevDate] = useState("");
  const [editRevVerified, setEditRevVerified] = useState(true);
  const [editRevApproved, setEditRevApproved] = useState(true);
  const [savingReview, setSavingReview] = useState(false);

  // Delete dialog
  const [deleteTarget, setDeleteTarget] = useState<{
    kind: "coupon" | "blog" | "blogs_bulk" | "review" | "reviews_bulk";
    id: string;
    ids?: string[];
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
          if (typeof d.autoEnabled === "boolean") setAutoFsEnabled(d.autoEnabled);
          if (typeof d.autoSlotLabel === "string") setAutoFsSlotLabel(d.autoSlotLabel);
          if (typeof d.autoSlotEndsAt === "string") setAutoFsSlotEndsAt(d.autoSlotEndsAt);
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
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        notify("ok", "Đã kích hoạt Flash Sale!");
        setFsPrice(0);
        await loadSectionData();
        onRefreshLaptops?.();
      } else {
        notify("err", data.error || "Không thể bật Flash Sale");
      }
    } finally {
      setSavingFs(false);
    }
  };

  const handleToggleAutoFlashSale = async (nextEnabled: boolean) => {
    setTogglingAutoFs(true);
    try {
      const res = await fetch("/api/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ autoFlashSaleEnabled: nextEnabled }),
      });
      if (!res.ok) {
        notify("err", "Không thể cập nhật trạng thái Job Auto Flash Sale");
        return;
      }
      setAutoFsEnabled(nextEnabled);
      await loadSectionData();
      onRefreshLaptops?.();
      notify(
        "ok",
        nextEnabled
          ? "Đã bật Job Tự động Flash Sale 2 phiên/ngày (00:00 & 12:00)!"
          : "Đã tắt Job Tự động Flash Sale và hoàn trả giá bình thường cho các máy!"
      );
    } catch {
      notify("err", "Lỗi kết nối khi cập nhật Auto Flash Sale");
    } finally {
      setTogglingAutoFs(false);
    }
  };

  const handleForceRotateAutoFlashSale = async () => {
    setRotatingAutoFs(true);
    try {
      const res = await fetch("/api/cron/flash-sale", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ forceRotate: true }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        notify("err", data.error || "Không thể xoay vòng phiên Flash Sale");
        return;
      }
      await loadSectionData();
      onRefreshLaptops?.();
      notify(
        "ok",
        `Đã xoay vòng phiên 12h mới: Gán tự động ${data.assignedCount ?? 0} máy còn hàng (+500.000đ -> giảm về giá gốc)!`
      );
    } catch {
      notify("err", "Lỗi kết nối khi xoay vòng Auto Flash Sale");
    } finally {
      setRotatingAutoFs(false);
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
      let computedExpiresAt: string | null = null;
      if (cExpiryPreset === "CUSTOM") {
        computedExpiresAt = cExpiresDate
          ? new Date(`${cExpiresDate}T23:59:59`).toISOString()
          : null;
      } else if (cExpiryPreset !== "NONE") {
        const days = Number(cExpiryPreset);
        if (Number.isFinite(days) && days > 0) {
          computedExpiresAt = dayjs().add(days, "day").endOf("day").toISOString();
        }
      }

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
          expiresAt: computedExpiresAt,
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
        setBContent((prev) => {
          const baseHtml = prev ? (isHtmlContent(prev) ? prev : markdownToHtml(prev)) : "";
          return `${baseHtml}<p><img src="${url}" alt="Ảnh minh họa bài viết" /></p>`;
        });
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
      if (data.coverImageUrl && !bCover) setBCover(data.coverImageUrl);
      if (data.content) {
        setBContent(
          isHtmlContent(data.content) ? data.content : markdownToHtml(data.content)
        );
      }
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
      const src = data.source === "gemini-ai" ? "Gemini AI" : "AI Chuyên Sâu";
      const wordsInfo = data.wordCount ? ` • ${data.wordCount} từ` : "";
      notify(
        "ok",
        `Đã viết xong bài Blog bằng ${src} (Độ mới ${data.uniquenessPercent ?? 100}%${wordsInfo})!`
      );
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

  const handleRunAiBatchBlogs = async () => {
    setAiBatchRunning(true);
    try {
      const scanRes = await fetch("/api/admin/blog/ai-batch", { cache: "no-store" });
      const scanData = await scanRes.json();
      if (!scanRes.ok) {
        notify("err", scanData.error || "Không thể quét danh sách sản phẩm.");
        return;
      }

      const pending: Array<{
        id: string;
        title: string;
        existingCount: number;
        neededCount: number;
      }> = scanData.pendingLaptops || [];
      const skippedCount = Number(scanData.skippedCount || 0);
      const totalLaptops = Number(scanData.totalLaptops || 0);

      if (pending.length === 0) {
        notify(
          "ok",
          `Tất cả ${totalLaptops} sản phẩm đều đã đủ 5 bài viết SEO, không cần tạo thêm.`
        );
        return;
      }

      let totalCreated = 0;
      for (let i = 0; i < pending.length; i++) {
        const item = pending[i];
        setAiBatchProgress({
          current: i + 1,
          total: pending.length,
          currentLaptop: item.title,
          createdPosts: totalCreated,
          skippedLaptops: skippedCount,
        });

        const res = await fetch("/api/admin/blog/ai-batch", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ laptopId: item.id }),
        });
        const data = await res.json().catch(() => null);
        if (res.ok && data?.createdCount) {
          totalCreated += Number(data.createdCount);
          setAiBatchProgress({
            current: i + 1,
            total: pending.length,
            currentLaptop: item.title,
            createdPosts: totalCreated,
            skippedLaptops: skippedCount,
          });
        }
      }

      await loadSectionData();
      setBlogPage(1);
      notify(
        "ok",
        `Hoàn tất! Đã tạo mới ${totalCreated} bài viết cho ${pending.length} máy (bỏ qua ${skippedCount} máy đã đủ 5 bài).`
      );
    } catch {
      notify("err", "Lỗi kết nối khi chạy Tạo bài viết AI hàng loạt.");
    } finally {
      setAiBatchRunning(false);
      setAiBatchProgress(null);
    }
  };

  const handlePingIndexNow = async () => {
    setPingingIndexNow(true);
    try {
      const res = await fetch("/api/admin/seo/ping-indexnow", { method: "POST" });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        notify("err", data?.error || "Ping IndexNow thất bại.");
        return;
      }
      if (data?.result?.skipped === "localhost") {
        notify(
          "ok",
          `IndexNow sẵn sàng (${data.result.count} URL). Khi lên domain thật sẽ tự động bắn ping!`
        );
      } else {
        notify(
          "ok",
          `Đã gửi ping IndexNow thành công ${data?.result?.count ?? 0} URL lên công cụ tìm kiếm!`
        );
      }
    } catch {
      notify("err", "Lỗi kết nối khi ping IndexNow.");
    } finally {
      setPingingIndexNow(false);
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
  const filteredReviews = useMemo(() => {
    const q = reviewSearch.trim().toLowerCase();
    return reviews.filter((rv) => {
      const src = rv.source || "USER";
      if (reviewSourceFilter !== "ALL" && src !== reviewSourceFilter) return false;
      if (reviewApprovedFilter === "APPROVED" && !rv.isApproved) return false;
      if (reviewApprovedFilter === "HIDDEN" && rv.isApproved) return false;
      if (reviewRatingFilter === "5" && rv.rating !== 5) return false;
      if (reviewRatingFilter === "4" && rv.rating !== 4) return false;
      if (reviewRatingFilter === "LOW" && rv.rating > 3) return false;
      if (q) {
        const hay = `${rv.reviewerName} ${rv.comment} ${rv.laptop?.title || ""} ${rv.orderCode || ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [reviews, reviewSearch, reviewSourceFilter, reviewApprovedFilter, reviewRatingFilter]);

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

  const handleAiFakeReviews = async () => {
    setSeedingAiReviews(true);
    try {
      const res = await fetch("/api/admin/reviews/ai-seed", { method: "POST" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        notify("err", data.error || "Không thể tạo đánh giá AI.");
        return;
      }
      notify("ok", data.message || `Đã thêm ${data.createdReviews || 0} đánh giá.`);
      await loadSectionData();
    } catch {
      notify("err", "Lỗi kết nối khi tạo đánh giá AI.");
    } finally {
      setSeedingAiReviews(false);
    }
  };

  const openEditReview = (rv: ReviewRow) => {
    setEditingReview(rv);
    setEditRevName(rv.reviewerName);
    setEditRevRating(rv.rating);
    setEditRevComment(rv.comment);
    setEditRevDate(dayjs(rv.createdAt).isValid() ? dayjs(rv.createdAt).format("YYYY-MM-DD") : "");
    setEditRevVerified(rv.isVerified);
    setEditRevApproved(rv.isApproved);
  };

  const handleSaveReviewEdit = async () => {
    if (!editingReview) return;
    if (editRevName.trim().length < 2 || editRevComment.trim().length < 3) {
      notify("err", "Vui lòng nhập đầy đủ tên người đánh giá và nội dung.");
      return;
    }
    setSavingReview(true);
    try {
      const res = await fetch(`/api/admin/reviews/${editingReview.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          reviewerName: editRevName.trim(),
          rating: editRevRating,
          comment: editRevComment.trim(),
          createdAt: editRevDate
            ? new Date(`${editRevDate}T10:30:00`).toISOString()
            : undefined,
          isVerified: editRevVerified,
          isApproved: editRevApproved,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        notify("err", data.error || "Không thể lưu chỉnh sửa.");
        return;
      }
      setReviews((prev) =>
        prev.map((r) => (r.id === editingReview.id ? data.review : r))
      );
      setEditingReview(null);
      notify("ok", "Đã cập nhật nội dung đánh giá!");
    } catch {
      notify("err", "Lỗi kết nối khi lưu đánh giá.");
    } finally {
      setSavingReview(false);
    }
  };

  const handleToggleBlogPublished = async (post: BlogPostRow) => {
    const nextPublished = !post.published;
    const res = await fetch(`/api/blog/${post.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ published: nextPublished }),
    });
    if (res.ok) {
      setPosts((prev) =>
        prev.map((p) => (p.id === post.id ? { ...p, published: nextPublished } : p))
      );
      notify(
        "ok",
        nextPublished ? "Đã xuất bản bài viết!" : "Đã chuyển bài viết về Bản nháp."
      );
    } else {
      notify("err", "Không thể cập nhật trạng thái bài viết.");
    }
  };

  const blogColumns: ColumnsType<BlogPostRow> = [
    {
      title: "STT",
      key: "stt",
      width: 24,
      align: "center",
      className: "admin-stt-col",
      render: (_, __, idx) => (
        <span className="font-hud text-xs font-semibold text-[var(--muted)]">
          {(safeBlogPage - 1) * blogPageSize + idx + 1}
        </span>
      ),
    },
    {
      title: "Bài viết",
      key: "post",
      width: 400,
      render: (_, p) => {
        const plain = stripHtmlAndBase64ToText(p.content || "");
        const wordCount = plain ? plain.split(/\s+/).filter(Boolean).length : 0;
        const relatedCount = parseJsonSafe<string[]>(p.relatedLaptopIds, []).length;
        return (
          <div className="flex items-center gap-3 min-w-[300px]">
            <button
              type="button"
              disabled={!p.coverImageUrl}
              onClick={() =>
                p.coverImageUrl &&
                setPreviewImg({
                  url: p.coverImageUrl,
                  title: p.title,
                })
              }
              title={p.coverImageUrl ? "Bấm để xem ảnh lớn" : "Chưa có ảnh bìa"}
              className={`group relative h-12 w-20 shrink-0 overflow-hidden rounded-lg border border-[var(--border)] bg-[var(--surface-2)] text-left ${
                p.coverImageUrl
                  ? "cursor-zoom-in hover:border-cyan-400 transition-colors"
                  : "cursor-default"
              }`}
            >
              {p.coverImageUrl ? (
                <>
                  <SmartMedia
                    src={p.coverImageUrl}
                    alt={p.title}
                    compact
                    className="h-full w-full"
                  />
                  <span className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity">
                    <ZoomIn className="h-4 w-4 text-cyan-300" />
                  </span>
                </>
              ) : (
                <div className="flex h-full w-full items-center justify-center text-[var(--muted)]">
                  <Newspaper className="h-4 w-4" />
                </div>
              )}
            </button>
            <div className="min-w-0 flex-1 space-y-0.5">
              <Tooltip title={p.title}>
                <div className="font-hud text-xs sm:text-sm font-bold text-[var(--text)] truncate">
                  {p.title}
                </div>
              </Tooltip>
              <div className="flex items-center gap-1.5 text-[11px] font-mono text-[var(--muted)] truncate">
                <span className="truncate">/tin-tuc/{p.slug}</span>
                <a
                  href={`/tin-tuc/${p.slug}`}
                  target="_blank"
                  rel="noreferrer"
                  title="Mở bài viết trên web"
                  className="shrink-0 text-cyan-400 hover:text-cyan-300"
                >
                  <ExternalLink className="h-3 w-3" />
                </a>
              </div>
              <div className="flex flex-wrap items-center gap-2 text-[10.5px] text-[var(--muted)]">
                <span>{wordCount.toLocaleString("vi-VN")} từ</span>
                {relatedCount > 0 && (
                  <span className="text-[var(--teal)]">
                    • {relatedCount} máy liên kết
                  </span>
                )}
              </div>
            </div>
          </div>
        );
      },
    },
    {
      title: "Tags SEO",
      dataIndex: "tags",
      key: "tags",
      width: 190,
      render: (tags: string) => {
        const tagList = (tags || "")
          .split(",")
          .map((t) => t.trim())
          .filter(Boolean);
        if (tagList.length === 0) {
          return <span className="text-xs text-[var(--muted)]">—</span>;
        }
        return (
          <div className="flex flex-wrap gap-1">
            {tagList.slice(0, 3).map((t) => (
              <Tag key={t} color="cyan" className="!m-0 !text-[10px]">
                {t}
              </Tag>
            ))}
            {tagList.length > 3 && (
              <Tag className="!m-0 !text-[10px]">+{tagList.length - 3}</Tag>
            )}
          </div>
        );
      },
    },
    {
      title: "Trạng thái",
      dataIndex: "published",
      key: "published",
      width: 120,
      render: (published: boolean, p) => (
        <button
          type="button"
          onClick={() => handleToggleBlogPublished(p)}
          title="Bấm để đổi trạng thái Xuất bản / Nháp"
          className={`rounded-full border px-2.5 py-0.5 font-hud text-[10px] font-bold transition-colors ${
            published
              ? "border-emerald-400/50 bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25"
              : "border-amber-400/45 bg-amber-500/15 text-[var(--amber)] hover:bg-amber-500/25"
          }`}
        >
          {published ? "Đã xuất bản" : "Bản nháp"}
        </button>
      ),
    },
    {
      title: "Lượt đọc",
      dataIndex: "views",
      key: "views",
      width: 95,
      sorter: (a, b) => a.views - b.views,
      render: (views: number) => (
        <span className="font-hud text-xs font-semibold text-[var(--cyan)]">
          {views.toLocaleString("vi-VN")}
        </span>
      ),
    },
    {
      title: "Ngày tạo",
      dataIndex: "createdAt",
      key: "createdAt",
      width: 145,
      sorter: (a, b) =>
        new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(),
      render: (val: string) => (
        <span className="text-xs text-[var(--muted)]">{formatDateTimeVi(val)}</span>
      ),
    },
    {
      title: "Thao tác",
      key: "actions",
      width: 205,
      fixed: "right",
      align: "center",
      render: (_, p) => (
        <div className="flex items-center justify-center gap-1.5 whitespace-nowrap">
          <button
            type="button"
            onClick={() => openEditBlog(p, "preview")}
            title="Xem trước"
            className="inline-flex h-7 items-center gap-1 rounded-lg border border-purple-400/40 bg-purple-500/10 px-2 font-hud text-[11px] font-semibold text-purple-300 hover:bg-purple-500/20 transition-colors"
          >
            <Eye className="h-3 w-3 shrink-0" /> Xem
          </button>
          <button
            type="button"
            onClick={() => openEditBlog(p, "edit")}
            className="inline-flex h-7 items-center gap-1 rounded-lg border border-amber-400/50 bg-amber-500/10 px-2 font-hud text-[11px] font-semibold text-[var(--amber)] hover:bg-amber-500/20 transition-colors"
          >
            <Edit3 className="h-3 w-3 shrink-0" /> Sửa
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
            aria-label={`Xóa bài viết ${p.title}`}
            title="Xóa bài viết"
            className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-red-500/40 bg-red-500/10 text-red-400 hover:bg-red-500/20 transition-colors"
          >
            <Trash2 className="h-3.5 w-3.5 shrink-0" />
          </button>
        </div>
      ),
    },
  ];

  const [reviewPage, setReviewPage] = useState(1);
  const [reviewPageSize, setReviewPageSize] = useState(10);

  const reviewColumns: ColumnsType<ReviewRow> = [
    {
      title: "STT",
      key: "stt",
      width: 24,
      align: "center",
      className: "admin-stt-col",
      render: (_, __, idx) => (
        <span className="font-hud text-xs font-semibold text-[var(--muted)]">
          {(reviewPage - 1) * reviewPageSize + idx + 1}
        </span>
      ),
    },
    {
      title: "Người đánh giá & Nguồn",
      key: "reviewer",
      width: 210,
      render: (_, rv) => {
        const isAi = rv.source === "AI_SEED";
        return (
          <div className="space-y-1">
            <div className="font-hud text-xs font-bold text-[var(--text)]">
              {rv.reviewerName}
            </div>
            <div className="flex flex-wrap items-center gap-1">
              <Tag color={isAi ? "purple" : "cyan"} className="!m-0 !text-[10px]">
                {isAi ? "AI tạo" : "Người dùng thật"}
              </Tag>
              {rv.isVerified && (
                <Tag color="green" className="!m-0 !text-[10px]">
                  Đã mua
                </Tag>
              )}
            </div>
            {rv.orderCode && (
              <div className="text-[10px] text-[var(--muted)]">Đơn: #{rv.orderCode}</div>
            )}
          </div>
        );
      },
    },
    {
      title: "Máy & Số sao",
      key: "laptop",
      width: 260,
      render: (_, rv) => {
        const fallbackLaptop = laptops.find((l) => l.id === rv.laptopId);
        const title = rv.laptop?.title || fallbackLaptop?.title || rv.laptopId;
        const slug = rv.laptop?.slug || fallbackLaptop?.slug;
        const cover = rv.laptop?.coverImageUrl ?? fallbackLaptop?.coverImageUrl;

        const laptopContent = (
          <div className="flex items-center gap-2 min-w-0 group">
            {cover ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={cover}
                alt={title}
                loading="lazy"
                className="h-9 w-12 shrink-0 rounded border border-[var(--border)] object-cover bg-black/30"
              />
            ) : (
              <span className="flex h-9 w-12 shrink-0 items-center justify-center rounded border border-[var(--border)] bg-[var(--surface-2)] text-[10px] text-[var(--muted)]">
                N/A
              </span>
            )}
            <div className="min-w-0 flex-1">
              <Tooltip title={title}>
                <div className="text-xs font-semibold text-[var(--text)] group-hover:text-[var(--cyan)] transition-colors flex items-center gap-1 min-w-0">
                  <span className="truncate">{title}</span>
                  {slug && (
                    <ExternalLink className="h-3 w-3 shrink-0 text-[var(--cyan)] opacity-70 group-hover:opacity-100" />
                  )}
                </div>
              </Tooltip>
            </div>
          </div>
        );

        return (
          <div className="space-y-1">
            {slug ? (
              <Link href={`/laptop/${slug}`} target="_blank" className="block">
                {laptopContent}
              </Link>
            ) : (
              laptopContent
            )}
            <div className="font-hud text-xs font-bold text-[var(--amber)]">
              {"★".repeat(rv.rating)}
              <span className="opacity-30">{"★".repeat(Math.max(0, 5 - rv.rating))}</span>
            </div>
          </div>
        );
      },
    },
    {
      title: "Nội dung đánh giá",
      dataIndex: "comment",
      key: "comment",
      width: 300,
      render: (comment: string, rv) => {
        const photos = parseJsonSafe<string[]>(rv.photoUrls, []);
        return (
          <div className="max-w-[280px] space-y-1.5 break-words">
            <p className="text-xs text-[var(--text)] leading-relaxed">{comment}</p>
            {photos.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {photos.map((url, idx) => (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    key={idx}
                    src={url}
                    alt="Ảnh đánh giá"
                    onClick={() =>
                      setPreviewImg({
                        url,
                        title: `Ảnh đánh giá của ${rv.reviewerName} (#${idx + 1})`,
                      })
                    }
                    title="Bấm để xem ảnh lớn"
                    className="h-10 w-10 rounded border border-[var(--border)] object-cover cursor-zoom-in hover:border-cyan-400 transition-colors"
                  />
                ))}
              </div>
            )}
          </div>
        );
      },
    },
    {
      title: "Ngày đánh giá",
      dataIndex: "createdAt",
      key: "createdAt",
      width: 145,
      sorter: (a, b) =>
        new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(),
      render: (val: string) => (
        <span className="text-xs text-[var(--muted)]">{formatDateTimeVi(val)}</span>
      ),
    },
    {
      title: "Hiển thị",
      dataIndex: "isApproved",
      key: "isApproved",
      width: 115,
      render: (approved: boolean, rv) => (
        <button
          type="button"
          onClick={() => handleToggleReview(rv.id, "isApproved", !approved)}
          className={`rounded-full border px-2.5 py-0.5 font-hud text-[10px] font-bold transition-colors ${
            approved
              ? "border-cyan-400/50 bg-cyan-500/15 text-[var(--cyan)]"
              : "border-red-400/40 bg-red-500/15 text-[var(--red)]"
          }`}
        >
          {approved ? "Đang hiện" : "Đang ẩn"}
        </button>
      ),
    },
    {
      title: "Thao tác",
      key: "actions",
      width: 120,
      fixed: "right",
      render: (_, rv) => (
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => openEditReview(rv)}
            className="inline-flex items-center gap-1 rounded-lg border border-[var(--amber)]/50 bg-[var(--amber)]/10 px-2.5 py-1 font-hud text-[11px] text-[var(--amber)]"
          >
            <Edit3 className="h-3 w-3" /> Sửa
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
            aria-label={`Xóa đánh giá của ${rv.reviewerName}`}
            className="rounded-lg border border-red-500/40 bg-red-500/10 p-1.5 text-red-400 hover:bg-red-500/20"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      ),
    },
  ];

  // --- DELETE ---
  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      if (deleteTarget.kind === "blogs_bulk" && deleteTarget.ids?.length) {
        const res = await fetch("/api/admin/blog/bulk-delete", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ids: deleteTarget.ids }),
        });
        const data = await res.json().catch(() => ({}));
        if (res.ok) {
          const idSet = new Set(deleteTarget.ids);
          setPosts((prev) => prev.filter((p) => !idSet.has(p.id)));
          setSelectedBlogIds([]);
          setDeleteTarget(null);
          notify("ok", `Đã xóa ${data.deletedCount ?? deleteTarget.ids.length} bài viết.`);
        } else {
          notify("err", data.error || "Không thể xóa hàng loạt bài viết.");
        }
        return;
      }

      if (deleteTarget.kind === "reviews_bulk" && deleteTarget.ids?.length) {
        const res = await fetch("/api/admin/reviews/bulk-delete", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ids: deleteTarget.ids }),
        });
        const data = await res.json().catch(() => ({}));
        if (res.ok) {
          const idSet = new Set(deleteTarget.ids);
          setReviews((prev) => prev.filter((r) => !idSet.has(r.id)));
          setSelectedReviewIds([]);
          setDeleteTarget(null);
          notify("ok", `Đã xóa ${data.deletedCount ?? deleteTarget.ids.length} đánh giá.`);
        } else {
          notify("err", data.error || "Không thể xóa hàng loạt.");
        }
        return;
      }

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
          setSelectedBlogIds((prev) => prev.filter((id) => id !== deleteTarget.id));
        } else {
          setReviews((prev) => prev.filter((r) => r.id !== deleteTarget.id));
          setSelectedReviewIds((prev) => prev.filter((id) => id !== deleteTarget.id));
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
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleRunAiBatchBlogs}
                disabled={aiBatchRunning}
                className="inline-flex items-center gap-1.5 rounded-lg border border-purple-400/50 bg-purple-500/15 px-3.5 py-2 font-hud text-xs font-bold uppercase text-purple-200 hover:bg-purple-500/25 disabled:opacity-60"
              >
                {aiBatchRunning ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Sparkles className="h-3.5 w-3.5" />
                )}
                {aiBatchRunning ? "Đang tạo bài AI..." : "Tạo bài viết AI (5 bài/máy)"}
              </button>
              <button
                type="button"
                onClick={handlePingIndexNow}
                disabled={pingingIndexNow}
                title="Gửi tín hiệu báo URL mới/cập nhật cho công cụ tìm kiếm (IndexNow)"
                className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-400/50 bg-cyan-500/12 px-3 py-2 font-hud text-xs font-bold text-[var(--cyan)] hover:bg-cyan-500/20 disabled:opacity-60 transition-colors cursor-pointer"
              >
                {pingingIndexNow ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Zap className="h-3.5 w-3.5" />
                )}
                {pingingIndexNow ? "Đang ping..." : "Ping IndexNow"}
              </button>
              <button
                type="button"
                onClick={openCreateBlog}
                className="hud-btn-gold hud-chamfer-sm inline-flex items-center gap-1.5 px-3.5 py-2 font-hud text-xs font-bold uppercase"
              >
                <Plus className="h-3.5 w-3.5" /> Viết bài mới
              </button>
            </div>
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
          {section === "reviews" && (
            <button
              type="button"
              onClick={() => {
                const msg = `Cảm ơn bạn đã tin tưởng mua laptop tại ${storeName}! Nếu hài lòng, bạn có thể để lại đánh giá thực tế trên trang sản phẩm hoặc tra cứu đơn hàng tại ${
                  typeof window !== "undefined" ? window.location.origin : ""
                }/tai-khoan?tab=orders nhé!`;
                navigator.clipboard
                  ?.writeText(msg)
                  .then(() =>
                    notify("ok", "Đã sao chép mẫu tin nhắn mời khách thật đánh giá!")
                  )
                  .catch(() =>
                    notify("err", "Không thể sao chép mẫu tin nhắn.")
                  );
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-400/45 bg-emerald-500/12 px-3 py-1.5 font-hud text-xs font-bold text-emerald-300 hover:bg-emerald-500/20 transition-colors"
            >
              <Sparkles className="h-3.5 w-3.5" />
              Copy mẫu mời khách đánh giá
            </button>
          )}
          <button
            type="button"
            onClick={loadSectionData}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-400/45 bg-cyan-500/12 px-3 py-1.5 font-hud text-xs font-bold text-[var(--cyan)] hover:bg-cyan-500/20 disabled:cursor-not-allowed disabled:opacity-60 transition-colors"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
            {loading ? "Đang tải..." : "Tải lại"}
          </button>
        </div>
      </div>

      {/* SECTION: MARKETING (FLASH SALE + COUPONS) */}
      {section === "marketing" && (
        <div className="space-y-6">
          {/* AUTO FLASH SALE 12H JOB CONTROL CARD */}
          <div className="hud-frame hud-chamfer p-4 sm:p-5 space-y-3 border-cyan-400/40">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <Zap className="h-4 w-4 text-[var(--amber)]" />
                  <h3 className="font-hud text-sm font-bold text-[var(--text)]">
                    Job Tự Động Flash Sale 2 Phiên/Ngày (00:00 – 12:00 &amp; 12:00 – 24:00)
                  </h3>
                  <span
                    className={`rounded-full border px-2.5 py-0.5 font-hud text-[10px] font-bold ${
                      autoFsEnabled
                        ? "border-emerald-400/50 bg-emerald-500/15 text-emerald-300"
                        : "border-slate-500/40 bg-slate-500/15 text-[var(--muted)]"
                    }`}
                  >
                    {autoFsEnabled ? "ĐANG CHẠY TỰ ĐỘNG" : "ĐANG TẮT"}
                  </span>
                </div>
                <p className="text-xs text-[var(--muted)] leading-relaxed max-w-3xl">
                  Cứ mỗi 12 tiếng (bắt đầu từ <strong>00:00 đêm</strong> và <strong>12:00 trưa</strong>), hệ thống tự lấy tối đa{" "}
                  <strong className="text-[var(--cyan)]">5 máy Còn hàng</strong> (còn ≤5 máy lấy tất cả, &gt;5 máy lấy ngẫu nhiên 5 máy), tự nâng giá niêm yết lên{" "}
                  <strong className="text-[var(--amber)]">+500.000đ</strong> rồi đặt Giá Flash Sale đúng bằng{" "}
                  <strong className="text-emerald-300">giá bán gốc ban đầu</strong>. Khi hết 12 tiếng, hệ thống tự trả sản phẩm về giá bình thường.
                </p>
                {autoFsEnabled && autoFsSlotLabel && (
                  <div className="flex flex-wrap items-center gap-2 pt-0.5 font-hud text-[11px] text-cyan-300">
                    <Clock className="h-3.5 w-3.5 text-[var(--amber)]" />
                    <span>Phiên hiện tại: <strong>{autoFsSlotLabel}</strong></span>
                    {autoFsSlotEndsAt && (
                      <span className="text-[var(--muted)]">
                        • Tự đổi phiên lúc {formatDateTimeVi(autoFsSlotEndsAt)}
                      </span>
                    )}
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {autoFsEnabled && (
                  <button
                    type="button"
                    disabled={rotatingAutoFs || togglingAutoFs}
                    onClick={handleForceRotateAutoFlashSale}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-amber-400/50 bg-amber-500/12 px-3 py-2 font-hud text-xs font-bold text-[var(--amber)] hover:bg-amber-500/22 disabled:opacity-50 transition-colors"
                  >
                    <RefreshCw
                      className={`h-3.5 w-3.5 ${rotatingAutoFs ? "animate-spin" : ""}`}
                    />
                    {rotatingAutoFs ? "Đang xoay vòng..." : "Xoay vòng 5 máy ngay"}
                  </button>
                )}
                <button
                  type="button"
                  disabled={togglingAutoFs || rotatingAutoFs}
                  onClick={() => handleToggleAutoFlashSale(!autoFsEnabled)}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-3.5 py-2 font-hud text-xs font-bold transition-colors disabled:opacity-50 ${
                    autoFsEnabled
                      ? "border-red-500/45 bg-red-500/12 text-red-300 hover:bg-red-500/22"
                      : "border-emerald-400/50 bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25"
                  }`}
                >
                  {togglingAutoFs
                    ? "Đang xử lý..."
                    : autoFsEnabled
                    ? "Tắt Tự Động & Trả Giá Gốc"
                    : "Bật Job Tự Động 12h"}
                </button>
              </div>
            </div>
          </div>

          <form
            onSubmit={handleAssignFlashSale}
            className="hud-frame p-4 sm:p-5 space-y-4 border-red-500/35"
          >
            <h3 className="font-hud text-sm font-bold text-red-400 flex items-center gap-2">
              <Flame className="h-4 w-4" /> Gán Laptop Thủ Công vào Flash Sale (Giá Sale phải rẻ hơn giá đang bán)
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
              <div className="md:col-span-6">
                <label className="mb-1 block font-hud text-xs text-[var(--muted)]">
                  Chọn laptop đang bán
                </label>
                <Select
                  showSearch
                  allowClear
                  optionFilterProp="label"
                  value={fsLaptopId || undefined}
                  onChange={(val) => {
                    const id = val || "";
                    setFsLaptopId(id);
                    const found = laptops.find((l) => l.id === id);
                    if (found) {
                      const baseNormalPrice = found.flashSaleBackupPrice ?? found.price;
                      setFsPrice(Math.max(100000, baseNormalPrice - 500000));
                    }
                  }}
                  placeholder="-- Chọn hoặc tìm máy --"
                  className="!w-full"
                  options={laptops
                    .filter((l) => l.status === "AVAILABLE")
                    .map((l) => {
                      const baseNormalPrice = l.flashSaleBackupPrice ?? l.price;
                      return {
                        value: l.id,
                        label: `${l.title} (Giá gốc: ${formatVnd(baseNormalPrice)})`,
                        coverImageUrl: l.coverImageUrl,
                        title: l.title,
                        baseNormalPrice,
                      };
                    })}
                  optionRender={(opt) => {
                    const d = opt.data as {
                      coverImageUrl?: string | null;
                      title?: string;
                      baseNormalPrice?: number;
                    };
                    return (
                      <div className="flex items-center gap-2 py-0.5">
                        {d.coverImageUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={d.coverImageUrl}
                            alt={d.title || ""}
                            className="h-7 w-10 shrink-0 rounded border border-white/15 object-cover"
                          />
                        ) : (
                          <span className="h-7 w-10 shrink-0 rounded border border-white/15 bg-white/5" />
                        )}
                        <div className="min-w-0 flex-1">
                          <div className="truncate text-xs font-semibold">{d.title}</div>
                          <div className="text-[11px] text-[var(--amber)]">
                            Giá gốc: {formatVnd(d.baseNormalPrice || 0)}
                          </div>
                        </div>
                      </div>
                    );
                  }}
                />
              </div>
              <div className="md:col-span-3">
                <label className="mb-1 block font-hud text-xs text-[var(--muted)]">
                  Giá Flash Sale (VNĐ)
                </label>
                <InputNumber
                  min={0}
                  step={100000}
                  value={fsPrice || null}
                  onChange={(val) => setFsPrice(Number(val || 0))}
                  formatter={(val) =>
                    val ? `${val}`.replace(/\B(?=(\d{3})+(?!\d))/g, ".") : ""
                  }
                  parser={(val) => Number((val || "").replace(/\./g, ""))}
                  placeholder="9.500.000"
                  className="!w-full"
                />
              </div>
              <div className="md:col-span-3 flex gap-2 items-end">
                <div className="w-24">
                  <label className="mb-1 block font-hud text-xs text-[var(--muted)]">
                    Số giờ
                  </label>
                  <InputNumber
                    min={1}
                    max={720}
                    value={fsHours}
                    onChange={(val) => setFsHours(Number(val || 24))}
                    className="!w-full"
                  />
                </div>
                <Button
                  type="primary"
                  danger
                  htmlType="submit"
                  loading={savingFs}
                  className="flex-1 !font-hud !text-xs !font-bold !uppercase"
                >
                  Kích hoạt
                </Button>
              </div>
            </div>

            {(() => {
              const selectedManual = laptops.find((l) => l.id === fsLaptopId);
              if (!selectedManual) return null;
              const basePrice =
                selectedManual.flashSaleBackupPrice ?? selectedManual.price;
              return (
                <Link
                  href={`/laptop/${selectedManual.slug}`}
                  target="_blank"
                  className="flex items-center justify-between gap-3 rounded-lg border border-cyan-400/35 bg-cyan-500/10 p-2.5 hover:border-cyan-400 transition-colors group"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    {selectedManual.coverImageUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={selectedManual.coverImageUrl}
                        alt={selectedManual.title}
                        className="h-10 w-14 shrink-0 rounded border border-[var(--border)] object-cover bg-black/30"
                      />
                    ) : (
                      <span className="flex h-10 w-14 shrink-0 items-center justify-center rounded border border-[var(--border)] bg-[var(--surface-2)] text-[10px] text-[var(--muted)]">
                        N/A
                      </span>
                    )}
                    <div className="min-w-0">
                      <div className="truncate font-hud text-xs font-bold text-[var(--text)] group-hover:text-[var(--cyan)] transition-colors">
                        {selectedManual.title}
                      </div>
                      <div className="text-[11px] text-[var(--muted)]">
                        Giá gốc: <span className="font-semibold text-[var(--amber)]">{formatVnd(basePrice)}</span>
                      </div>
                    </div>
                  </div>
                  <span className="inline-flex items-center gap-1 rounded border border-cyan-400/40 bg-cyan-500/15 px-2 py-1 font-hud text-[11px] font-semibold text-[var(--cyan)] shrink-0">
                    Xem máy <ExternalLink className="h-3 w-3" />
                  </span>
                </Link>
              );
            })()}

            {flashItems.length > 0 && (
              <div className="space-y-2 pt-2">
                <div className="font-hud text-xs font-bold text-[var(--muted)]">
                  Đang chạy Flash Sale ({flashItems.length}):
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                  {flashItems.map((it) => {
                    const isAutoJob = Boolean(it.flashSaleAutoSlot || it.flashSaleBackupPrice != null);
                    return (
                      <div
                        key={it.id}
                        className="flex items-center justify-between gap-2.5 rounded-xl border border-red-500/30 bg-[var(--surface-2)] px-3 py-2.5"
                      >
                        <Link
                          href={`/laptop/${it.slug}`}
                          target="_blank"
                          title={`Mở trang ${it.title}`}
                          className="h-11 w-16 shrink-0 overflow-hidden rounded-lg border border-[var(--border)] bg-black/30 hover:border-cyan-400 transition-colors flex items-center justify-center"
                        >
                          {it.coverImageUrl ? (
                            <SmartMedia
                              src={it.coverImageUrl}
                              alt={it.title}
                              compact
                              className="h-full w-full"
                            />
                          ) : (
                            <span className="text-[10px] text-[var(--muted)]">N/A</span>
                          )}
                        </Link>
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                            <Tooltip title={it.title}>
                              <Link
                                href={`/laptop/${it.slug}`}
                                target="_blank"
                                className="inline-flex items-center gap-1 min-w-0 max-w-full text-xs font-bold text-[var(--text)] hover:text-[var(--cyan)] transition-colors"
                              >
                                <span className="truncate">{it.title}</span>
                                <ExternalLink className="h-3 w-3 shrink-0 text-[var(--cyan)] opacity-75" />
                              </Link>
                            </Tooltip>
                            <span
                              className={`rounded px-1.5 py-0.5 font-hud text-[9.5px] font-bold ${
                                isAutoJob
                                  ? "border border-cyan-400/45 bg-cyan-500/15 text-[var(--cyan)]"
                                  : "border border-amber-400/45 bg-amber-500/15 text-[var(--amber)]"
                              }`}
                            >
                              {isAutoJob ? "AUTO 12H (+500K → GỐC)" : "THỦ CÔNG"}
                            </span>
                          </div>
                          <div className="mt-0.5 text-[11px] text-red-400 font-hud">
                            Sale: <strong>{formatVnd(it.flashSalePrice || 0)}</strong> (Niêm yết:{" "}
                            <span className="line-through text-[var(--muted)]">
                              {formatVnd(it.price)}
                            </span>
                            ) • hết hạn{" "}
                            {it.flashSaleEndsAt
                              ? formatDateTimeVi(it.flashSaleEndsAt)
                              : ""}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleClearFlashSale(it.id)}
                          className="shrink-0 rounded-lg border border-red-500/40 px-2.5 py-1 text-[11px] text-red-300 hover:bg-red-500/15"
                        >
                          Tắt &amp; Trả giá
                        </button>
                      </div>
                    );
                  })}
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
                      <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                        {c.expiresAt ? (
                          (() => {
                            const exp = dayjs(c.expiresAt);
                            const isExpired = exp.isBefore(dayjs());
                            return (
                              <>
                                <span
                                  className={
                                    isExpired ? "text-red-300 font-semibold" : "text-cyan-300"
                                  }
                                >
                                  Hạn: {exp.format("DD/MM/YYYY")}
                                </span>
                                <span
                                  className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                                    isExpired
                                      ? "bg-red-500/20 text-red-300"
                                      : "bg-cyan-500/15 text-cyan-300"
                                  }`}
                                >
                                  {isExpired ? "Đã hết hạn" : "Còn hạn"}
                                </span>
                              </>
                            );
                          })()
                        ) : (
                          <span className="text-[var(--muted)]">
                            Hạn: Không giới hạn
                          </span>
                        )}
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

      {/* SECTION: BLOG & SEO */}
      {section === "blog" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2 border-b border-[var(--border)] pb-3">
            {[
              { key: "posts" as const, label: `Bài viết Blog & AI (${posts.length})` },
              { key: "landing" as const, label: "Landing Page SEO (/mua-laptop/*)" },
              { key: "redirects" as const, label: "Chuyển hướng 301" },
            ].map((sub) => (
              <button
                key={sub.key}
                type="button"
                onClick={() => setBlogSubTab(sub.key)}
                className={`rounded-lg px-3.5 py-2 font-hud text-xs font-bold transition-colors cursor-pointer ${
                  blogSubTab === sub.key
                    ? "border border-[var(--cyan)] bg-cyan-500/15 text-[var(--cyan)]"
                    : "border border-[var(--border)] bg-[var(--surface-2)] text-[var(--muted)] hover:text-[var(--text)]"
                }`}
              >
                {sub.label}
              </button>
            ))}
          </div>

          {blogSubTab === "landing" ? (
            <AdminSeoGrowthPanel mode="landing" notify={notify} />
          ) : blogSubTab === "redirects" ? (
            <AdminSeoGrowthPanel mode="redirects" notify={notify} />
          ) : (
            <>
          <div className="hud-frame rounded-xl p-3.5 grid grid-cols-1 sm:grid-cols-12 gap-2.5">
            <div className="sm:col-span-6">
              <Input
                value={blogSearch}
                onChange={(e) => {
                  setBlogSearch(e.target.value);
                  setBlogPage(1);
                }}
                prefix={<Search className="h-3.5 w-3.5 text-[var(--muted)]" />}
                placeholder="Tìm tiêu đề, slug, từ khóa tag..."
                allowClear
              />
            </div>
            <div className="sm:col-span-3">
              <Select
                value={blogStatusFilter}
                onChange={(val) => {
                  setBlogStatusFilter(val);
                  setBlogPage(1);
                }}
                className="!w-full"
                options={[
                  { value: "ALL", label: "Trạng thái: Tất cả" },
                  { value: "PUBLISHED", label: "Đã xuất bản" },
                  { value: "DRAFT", label: "Bản nháp" },
                ]}
              />
            </div>
            <div className="sm:col-span-3">
              <Select
                value={blogSort}
                onChange={(val) => {
                  setBlogSort(val);
                  setBlogPage(1);
                }}
                className="!w-full"
                options={[
                  { value: "newest", label: "Mới nhất" },
                  { value: "views", label: "Lượt đọc nhiều nhất" },
                ]}
              />
            </div>
          </div>

          {aiBatchProgress && (
            <div className="hud-frame p-4 border-purple-400/40 bg-purple-500/10 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-hud font-bold text-purple-200 flex items-center gap-1.5">
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-purple-300" />
                  Đang tìm top 5 bài Google &amp; viết lại cho máy {aiBatchProgress.current}/{aiBatchProgress.total}:{" "}
                  <strong className="text-[var(--amber)]">{aiBatchProgress.currentLaptop}</strong>
                </span>
                <span className="font-mono text-[var(--muted)]">
                  Đã tạo {aiBatchProgress.createdPosts} bài · Bỏ qua {aiBatchProgress.skippedLaptops} máy đủ 5 bài
                </span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--surface-2)]">
                <div
                  className="h-full bg-gradient-to-r from-purple-400 to-[var(--cyan)] transition-all duration-300"
                  style={{
                    width: `${Math.round(
                      (aiBatchProgress.current / Math.max(1, aiBatchProgress.total)) * 100
                    )}%`,
                  }}
                />
              </div>
            </div>
          )}

          <BulkSelectionBar
            selectedCount={selectedBlogIds.length}
            itemLabel="bài viết"
            onClear={() => setSelectedBlogIds([])}
            onBulkDelete={() =>
              setDeleteTarget({
                kind: "blogs_bulk",
                id: "bulk-blogs",
                ids: selectedBlogIds,
                label: `${selectedBlogIds.length} bài viết đã chọn`,
              })
            }
            deleting={deleting}
          />

          <div className="hud-frame rounded-xl overflow-hidden p-2 sm:p-3">
            <Table<BlogPostRow>
              rowKey="id"
              size="middle"
              loading={loading}
              columns={blogColumns}
              dataSource={filteredPosts}
              scroll={{ x: 1020 }}
              rowSelection={{
                selectedRowKeys: selectedBlogIds,
                preserveSelectedRowKeys: true,
                onChange: (keys) => setSelectedBlogIds(keys.map(String)),
              }}
              pagination={{
                current: safeBlogPage,
                pageSize: blogPageSize,
                total: filteredPosts.length,
                showSizeChanger: true,
                pageSizeOptions: ["10", "20", "50"],
                showTotal: (total, range) =>
                  `Hiển thị ${range[0]}–${range[1]} trong ${total} bài viết`,
                onChange: (page, size) => {
                  setBlogPage(page);
                  if (size && size !== blogPageSize) {
                    setBlogPageSize(size);
                    setBlogPage(1);
                  }
                },
              }}
              locale={{
                emptyText:
                  posts.length === 0
                    ? "Chưa có bài viết blog nào. Hãy bấm \"Viết bài mới\" để tăng SEO!"
                    : "Không có bài viết nào khớp bộ lọc hiện tại.",
              }}
            />
          </div>
            </>
          )}
        </div>
      )}

      {/* SECTION: REVIEWS */}
      {section === "reviews" && (
        <div className="space-y-4">
          {/* Filter Toolbar */}
          <div className="hud-frame rounded-xl p-3.5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-2.5">
            <div className="lg:col-span-4">
              <Input
                value={reviewSearch}
                onChange={(e) => setReviewSearch(e.target.value)}
                prefix={<Search className="h-3.5 w-3.5 text-[var(--muted)]" />}
                placeholder="Tìm tên khách, tên máy, nội dung..."
                allowClear
              />
            </div>
            <div className="lg:col-span-3">
              <Select
                value={reviewSourceFilter}
                onChange={(val) => setReviewSourceFilter(val)}
                className="!w-full"
                options={[
                  { value: "ALL", label: "Nguồn: Tất cả" },
                  { value: "USER", label: "Người dùng thật" },
                  { value: "AI_SEED", label: "Đánh giá AI tạo" },
                ]}
              />
            </div>
            <div className="lg:col-span-3">
              <Select
                value={reviewApprovedFilter}
                onChange={(val) => setReviewApprovedFilter(val)}
                className="!w-full"
                options={[
                  { value: "ALL", label: "Trạng thái: Tất cả" },
                  { value: "APPROVED", label: "Đang hiển thị" },
                  { value: "HIDDEN", label: "Đang ẩn" },
                ]}
              />
            </div>
            <div className="lg:col-span-2">
              <Select
                value={reviewRatingFilter}
                onChange={(val) => setReviewRatingFilter(val)}
                className="!w-full"
                options={[
                  { value: "ALL", label: "Mọi số sao" },
                  { value: "5", label: "5 sao ★★★★★" },
                  { value: "4", label: "4 sao ★★★★" },
                  { value: "LOW", label: "<= 3 sao" },
                ]}
              />
            </div>
          </div>

          <BulkSelectionBar
            selectedCount={selectedReviewIds.length}
            itemLabel="đánh giá"
            onClear={() => setSelectedReviewIds([])}
            onBulkDelete={() =>
              setDeleteTarget({
                kind: "reviews_bulk",
                id: "bulk-reviews",
                ids: selectedReviewIds,
                label: `${selectedReviewIds.length} đánh giá đã chọn`,
              })
            }
            deleting={deleting}
          />

          <div className="hud-frame rounded-xl overflow-hidden p-2 sm:p-3">
            <Table<ReviewRow>
              rowKey="id"
              size="middle"
              loading={loading}
              columns={reviewColumns}
              dataSource={filteredReviews}
              scroll={{ x: 1080 }}
              rowSelection={{
                selectedRowKeys: selectedReviewIds,
                preserveSelectedRowKeys: true,
                onChange: (keys) => setSelectedReviewIds(keys.map(String)),
              }}
              pagination={{
                current: reviewPage,
                pageSize: reviewPageSize,
                showSizeChanger: true,
                pageSizeOptions: ["10", "20", "50"],
                showTotal: (total, range) =>
                  `Hiển thị ${range[0]}–${range[1]} trong ${total} đánh giá`,
                onChange: (page, size) => {
                  setReviewPage(page);
                  if (size && size !== reviewPageSize) {
                    setReviewPageSize(size);
                    setReviewPage(1);
                  }
                },
              }}
              locale={{
                emptyText:
                  reviews.length === 0
                    ? "Chưa có đánh giá nào. Hãy bấm nút \"AI Fake Đánh Giá\" ở góc trên để tự động thêm đánh giá cho các máy chưa có review."
                    : "Không có đánh giá nào khớp bộ lọc.",
              }}
            />
          </div>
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
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block font-hud text-xs text-[var(--muted)]">
                Mã code (VD: HADO300K)
              </label>
              <Input
                value={cCode}
                onChange={(e) => setCCode(e.target.value.toUpperCase())}
                placeholder="HADO300K"
                className="uppercase"
              />
            </div>
            <div>
              <label className="mb-1 block font-hud text-xs text-[var(--muted)]">
                Loại giảm
              </label>
              <Select
                value={cType}
                onChange={(val) => setCType(val)}
                className="!w-full"
                options={[
                  { value: "FIXED", label: "Trừ tiền trực tiếp (VNĐ)" },
                  { value: "PERCENT", label: "Giảm theo phần trăm (%)" },
                ]}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block font-hud text-xs text-[var(--muted)]">
                Giá trị giảm ({cType === "PERCENT" ? "%" : "VNĐ"})
              </label>
              <InputNumber
                min={1}
                max={cType === "PERCENT" ? 100 : undefined}
                step={cType === "PERCENT" ? 1 : 50000}
                value={cValue}
                onChange={(val) => setCValue(Number(val || 0))}
                formatter={(val) =>
                  cType === "PERCENT"
                    ? `${val || ""}`
                    : `${val || ""}`.replace(/\B(?=(\d{3})+(?!\d))/g, ".")
                }
                parser={(val) => Number((val || "").replace(/\./g, ""))}
                className="!w-full"
              />
            </div>
            <div>
              <label className="mb-1 block font-hud text-xs text-[var(--muted)]">
                Đơn tối thiểu (VNĐ)
              </label>
              <InputNumber
                min={0}
                step={500000}
                value={cMinOrder}
                onChange={(val) => setCMinOrder(Number(val || 0))}
                formatter={(val) =>
                  `${val || ""}`.replace(/\B(?=(\d{3})+(?!\d))/g, ".")
                }
                parser={(val) => Number((val || "").replace(/\./g, ""))}
                className="!w-full"
              />
            </div>
          </div>

          {cType === "PERCENT" && (
            <div>
              <label className="mb-1 block font-hud text-xs text-[var(--muted)]">
                Giảm tối đa (VNĐ)
              </label>
              <InputNumber
                min={0}
                step={100000}
                value={cMaxDiscount}
                onChange={(val) => setCMaxDiscount(Number(val || 0))}
                formatter={(val) =>
                  `${val || ""}`.replace(/\B(?=(\d{3})+(?!\d))/g, ".")
                }
                parser={(val) => Number((val || "").replace(/\./g, ""))}
                className="!w-full"
              />
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block font-hud text-xs text-[var(--muted)]">
                Số lượt dùng tối đa
              </label>
              <InputNumber
                min={1}
                value={cMaxUses}
                onChange={(val) => setCMaxUses(Number(val || 1))}
                className="!w-full"
              />
            </div>
            <div>
              <label className="mb-1 block font-hud text-xs text-[var(--muted)]">
                Ngày hết hạn (tùy chọn)
              </label>
              <Select
                value={cExpiryPreset}
                onChange={(val) => setCExpiryPreset(val)}
                className="!w-full"
                options={[
                  { value: "NONE", label: "Không giới hạn thời hạn" },
                  { value: "7", label: "7 ngày kể từ hôm nay" },
                  { value: "15", label: "15 ngày kể từ hôm nay" },
                  { value: "30", label: "30 ngày kể từ hôm nay" },
                  { value: "60", label: "60 ngày kể từ hôm nay" },
                  { value: "90", label: "90 ngày (3 tháng)" },
                  { value: "180", label: "180 ngày (6 tháng)" },
                  { value: "365", label: "365 ngày (1 năm)" },
                  { value: "CUSTOM", label: "Chọn ngày cụ thể..." },
                ]}
              />
              {cExpiryPreset === "CUSTOM" && (
                <DatePicker
                  locale={viVN}
                  format="DD/MM/YYYY"
                  value={cExpiresDate ? dayjs(cExpiresDate) : null}
                  onChange={(d) => setCExpiresDate(d ? d.format("YYYY-MM-DD") : "")}
                  placeholder="Chọn ngày hết hạn"
                  className="!w-full !mt-2"
                />
              )}
            </div>
          </div>

          <div>
            <label className="mb-1 block font-hud text-xs text-[var(--muted)]">
              Mô tả ngắn
            </label>
            <Input
              value={cDesc}
              onChange={(e) => setCDesc(e.target.value)}
              placeholder="Giảm 300k cho khách đặt online"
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
                {effectiveDomainHost}/tin-tuc/{bSlug || "tu-dong-tao-slug"}
              </div>
              <div className="text-sm font-semibold text-cyan-300 line-clamp-1">
                {bMetaTitle ||
                  (bTitle
                    ? `${bTitle} | ${effectiveStoreName}`
                    : `Tiêu đề bài viết | ${effectiveStoreName}`)}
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
                Ảnh bìa bài viết (Upload trực tiếp, chọn từ CDN hoặc dán URL)
              </label>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setCdnPickerOpen(true)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-amber-400/50 bg-amber-500/15 px-3 py-1.5 font-hud text-[11px] font-bold text-amber-300 hover:bg-amber-500/25"
                >
                  <FolderOpen className="h-3.5 w-3.5" />
                  Chọn ảnh từ CDN
                </button>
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
            </div>
            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3">
              {bCover && (
                <div className="relative h-16 w-28 shrink-0 overflow-hidden rounded-lg border border-[var(--border)]">
                  <div
                    onClick={() =>
                      setPreviewImg({
                        url: bCover,
                        title: bTitle || "Ảnh bìa bài viết Blog",
                      })
                    }
                    title="Bấm để xem ảnh lớn"
                    className="h-full w-full cursor-zoom-in"
                  >
                    <SmartMedia src={bCover} alt="Ảnh bìa" compact className="h-full w-full" />
                  </div>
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
                Nội dung bài viết (Soạn thảo Rich Text — dán nhanh văn bản &amp; ảnh Base64) *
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
            <BlogRichEditor
              value={bContent}
              onChange={setBContent}
              placeholder="Nhập hoặc dán (Ctrl+V) nội dung bài viết, ảnh chụp màn hình hoặc nội dung từ web..."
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

      {/* Modal Chỉnh sửa Đánh giá */}
      <Modal
        open={Boolean(editingReview)}
        onCancel={() => setEditingReview(null)}
        onOk={handleSaveReviewEdit}
        confirmLoading={savingReview}
        okText="Lưu thay đổi"
        cancelText="Đóng"
        centered
        destroyOnHidden
        title={
          <span className="font-hud text-sm font-bold text-[var(--amber)]">
            Chỉnh sửa đánh giá khách hàng
          </span>
        }
      >
        <div className="space-y-3.5 py-2">
          <div>
            <label className="mb-1 block font-hud text-xs text-[var(--muted)]">
              Tên người đánh giá *
            </label>
            <Input
              value={editRevName}
              onChange={(e) => setEditRevName(e.target.value)}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block font-hud text-xs text-[var(--muted)]">
                Số sao
              </label>
              <Rate value={editRevRating} onChange={setEditRevRating} />
            </div>
            <div>
              <label className="mb-1 block font-hud text-xs text-[var(--muted)]">
                Ngày mua / đánh giá
              </label>
              <DatePicker
                locale={viVN}
                format="DD/MM/YYYY"
                allowClear={false}
                value={editRevDate ? dayjs(editRevDate, "YYYY-MM-DD") : null}
                onChange={(d) => setEditRevDate(d ? d.format("YYYY-MM-DD") : "")}
                className="!w-full"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block font-hud text-xs text-[var(--muted)]">
              Nội dung đánh giá *
            </label>
            <Input.TextArea
              rows={3}
              value={editRevComment}
              onChange={(e) => setEditRevComment(e.target.value)}
            />
          </div>

          <div className="flex flex-wrap gap-4 pt-1">
            <label className="flex items-center gap-2 text-xs font-medium text-[var(--text)]">
              <input
                type="checkbox"
                checked={editRevVerified}
                onChange={(e) => setEditRevVerified(e.target.checked)}
              />
              Gắn huy hiệu &ldquo;Đã mua tại shop&rdquo;
            </label>
            <label className="flex items-center gap-2 text-xs font-medium text-[var(--text)]">
              <input
                type="checkbox"
                checked={editRevApproved}
                onChange={(e) => setEditRevApproved(e.target.checked)}
              />
              Hiển thị công khai trên web
            </label>
          </div>
        </div>
      </Modal>

      <CdnImagePickerModal
        open={cdnPickerOpen}
        currentUrl={bCover}
        onClose={() => setCdnPickerOpen(false)}
        onSelect={(url) => {
          setBCover(url);
          notify("ok", "Đã chọn ảnh bìa từ Thư viện CDN!");
        }}
      />

      <DeleteConfirmModal
        open={Boolean(deleteTarget)}
        title="Xác nhận xóa"
        description={`Bạn có chắc muốn xóa "${deleteTarget?.label || ""}" không?`}
        loading={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
      />

      {previewImg && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={previewImg.title}
          onClick={() => setPreviewImg(null)}
          className="fixed inset-0 z-[130] flex items-center justify-center bg-black/80 p-3 sm:p-6 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative flex max-h-[92vh] max-w-[94vw] flex-col items-center gap-3"
          >
            <div className="flex w-full max-w-4xl items-center justify-between gap-3 rounded-xl border border-cyan-400/35 bg-[#070d1c]/95 px-4 py-2.5 text-slate-100 shadow-2xl">
              <div className="min-w-0 truncate font-hud text-xs sm:text-sm font-bold text-cyan-300">
                {previewImg.title}
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <a
                  href={previewImg.url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 rounded-lg border border-cyan-400/40 bg-cyan-500/15 px-2.5 py-1 font-hud text-[11px] font-semibold text-cyan-200 hover:bg-cyan-500/25"
                >
                  <ExternalLink className="h-3 w-3" /> Mở tab mới
                </a>
                <button
                  type="button"
                  onClick={() => setPreviewImg(null)}
                  aria-label="Đóng xem ảnh lớn"
                  className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-white/20 bg-white/10 text-slate-200 hover:border-red-400/50 hover:bg-red-500/20 hover:text-red-200"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={previewImg.url}
              alt={previewImg.title}
              className="max-h-[80vh] max-w-[92vw] rounded-xl border border-white/15 bg-[#050811]/90 object-contain shadow-[0_24px_64px_rgba(0,0,0,0.75)]"
            />
          </div>
        </div>
      )}
    </div>
  );
}

"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Input, InputNumber, Modal, Select, Switch, Table, Tag, Tooltip } from "antd";
import type { ColumnsType } from "antd/es/table";
import {
  ArrowRight,
  Edit3,
  ExternalLink,
  Globe2,
  Plus,
  RefreshCw,
  RotateCcw,
  Route,
  Save,
  Trash2,
} from "lucide-react";
import { DeleteConfirmModal } from "./DeleteConfirmModal";
import {
  SEO_LANDING_PAGES,
  parseSeoLandingPagesJson,
  type SeoLandingPageConfig,
} from "@/lib/seo-landing-pages";
import { slugifyVi } from "@/lib/format";

interface RedirectRuleRow {
  id: string;
  fromPath: string;
  toPath: string;
  statusCode: number;
  isActive: boolean;
  hits: number;
  note: string;
  createdAt: string;
}

export function AdminSeoGrowthPanel({
  mode,
  notify,
}: {
  mode: "landing" | "redirects";
  notify: (type: "ok" | "err", msg: string) => void;
}) {
  // === LANDING PAGES STATE ===
  const [pages, setPages] = useState<SeoLandingPageConfig[]>(SEO_LANDING_PAGES);
  const [loadingPages, setLoadingPages] = useState(false);
  const [savingPages, setSavingPages] = useState(false);
  const [lpModalOpen, setLpModalOpen] = useState(false);
  const [editingSlug, setEditingSlug] = useState<string | null>(null);
  const [lpForm, setLpForm] = useState<{
    slug: string;
    label: string;
    badge: string;
    h1: string;
    metaTitle: string;
    metaDescription: string;
    intro: string;
    useCase: string;
    maxPrice: number | null;
    ram: string;
    weight: string;
    inStock: boolean;
    faqsText: string;
  }>({
    slug: "",
    label: "",
    badge: "CHUYÊN MỤC",
    h1: "",
    metaTitle: "",
    metaDescription: "",
    intro: "",
    useCase: "",
    maxPrice: null,
    ram: "",
    weight: "",
    inStock: true,
    faqsText: "",
  });

  // === REDIRECTS STATE ===
  const [redirects, setRedirects] = useState<RedirectRuleRow[]>([]);
  const [loadingRedirects, setLoadingRedirects] = useState(false);
  const [rModalOpen, setRModalOpen] = useState(false);
  const [editingRedirectId, setEditingRedirectId] = useState<string | null>(null);
  const [rFrom, setRFrom] = useState("");
  const [rTo, setRTo] = useState("");
  const [rCode, setRCode] = useState<301 | 302>(301);
  const [rNote, setRNote] = useState("");
  const [savingRedirect, setSavingRedirect] = useState(false);
  const [deleteRedirectTarget, setDeleteRedirectTarget] =
    useState<RedirectRuleRow | null>(null);
  const [deletingRedirect, setDeletingRedirect] = useState(false);

  const loadLandingPages = useCallback(async () => {
    setLoadingPages(true);
    try {
      const res = await fetch("/api/settings", { cache: "no-store" });
      const data = await res.json().catch(() => null);
      if (res.ok && data?.setting) {
        setPages(parseSeoLandingPagesJson(data.setting.seoLandingPagesJson));
      }
    } finally {
      setLoadingPages(false);
    }
  }, []);

  const loadRedirects = useCallback(async () => {
    setLoadingRedirects(true);
    try {
      const res = await fetch("/api/admin/redirects", { cache: "no-store" });
      const data = await res.json().catch(() => null);
      if (res.ok && Array.isArray(data?.rules)) {
        setRedirects(data.rules);
      }
    } finally {
      setLoadingRedirects(false);
    }
  }, []);

  useEffect(() => {
    if (mode === "landing") loadLandingPages();
    else loadRedirects();
  }, [mode, loadLandingPages, loadRedirects]);

  const persistPages = async (nextPages: SeoLandingPageConfig[], msg: string) => {
    setSavingPages(true);
    try {
      const res = await fetch("/api/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ seoLandingPagesJson: JSON.stringify(nextPages) }),
      });
      if (!res.ok) {
        const d = await res.json().catch(() => null);
        notify("err", d?.error || "Không thể lưu danh sách Landing Page.");
        return false;
      }
      setPages(nextPages);
      notify("ok", msg);
      return true;
    } catch {
      notify("err", "Lỗi kết nối khi lưu Landing Page.");
      return false;
    } finally {
      setSavingPages(false);
    }
  };

  const openNewLp = () => {
    setEditingSlug(null);
    setLpForm({
      slug: "",
      label: "",
      badge: "CHUYÊN MỤC SEO",
      h1: "",
      metaTitle: "",
      metaDescription: "",
      intro: "",
      useCase: "",
      maxPrice: null,
      ram: "",
      weight: "",
      inStock: true,
      faqsText: "",
    });
    setLpModalOpen(true);
  };

  const openEditLp = (p: SeoLandingPageConfig) => {
    setEditingSlug(p.slug);
    setLpForm({
      slug: p.slug,
      label: p.label,
      badge: p.badge,
      h1: p.h1,
      metaTitle: p.metaTitle,
      metaDescription: p.metaDescription,
      intro: p.intro,
      useCase: p.filter.useCase || "",
      maxPrice: p.filter.maxPrice ?? null,
      ram: p.filter.ram || "",
      weight: p.filter.weight || "",
      inStock: p.filter.inStock ?? true,
      faqsText: (p.faqs || [])
        .map((f) => `${f.question} || ${f.answer}`)
        .join("\n"),
    });
    setLpModalOpen(true);
  };

  const handleSaveLp = async () => {
    const cleanLabel = lpForm.label.trim();
    const cleanSlug = slugifyVi(lpForm.slug.trim() || cleanLabel);
    if (!cleanLabel || !cleanSlug || !lpForm.h1.trim()) {
      notify("err", "Vui lòng nhập Tên hiển thị, Slug và Tiêu đề H1.");
      return;
    }
    if (!editingSlug && pages.some((p) => p.slug === cleanSlug)) {
      notify("err", `Slug "/mua-laptop/${cleanSlug}" đã tồn tại.`);
      return;
    }

    const faqs = lpForm.faqsText
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line) => {
        const [q, ...rest] = line.split("||");
        return {
          question: (q || "").trim(),
          answer: rest.join("||").trim(),
        };
      })
      .filter((f) => f.question && f.answer);

    const nextItem: SeoLandingPageConfig = {
      slug: cleanSlug,
      label: cleanLabel,
      badge: lpForm.badge.trim() || "CHUYÊN MỤC",
      h1: lpForm.h1.trim(),
      metaTitle: lpForm.metaTitle.trim() || `${cleanLabel} | {storeName}`,
      metaDescription:
        lpForm.metaDescription.trim() || lpForm.intro.trim().slice(0, 155),
      intro: lpForm.intro.trim(),
      filter: {
        ...(lpForm.useCase ? { useCase: lpForm.useCase } : {}),
        ...(lpForm.maxPrice ? { maxPrice: Number(lpForm.maxPrice) } : {}),
        ...(lpForm.ram ? { ram: lpForm.ram } : {}),
        ...(lpForm.weight ? { weight: lpForm.weight } : {}),
        inStock: lpForm.inStock,
        sort: "newest",
      },
      faqs,
    };

    const nextList = editingSlug
      ? pages.map((p) => (p.slug === editingSlug ? nextItem : p))
      : [nextItem, ...pages];

    const ok = await persistPages(
      nextList,
      editingSlug ? "Đã cập nhật Landing Page SEO!" : "Đã tạo Landing Page SEO mới!"
    );
    if (ok) setLpModalOpen(false);
  };

  const handleSaveRedirect = async () => {
    if (!rFrom.trim() || !rTo.trim()) {
      notify("err", "Vui lòng nhập đường dẫn nguồn và đích.");
      return;
    }
    setSavingRedirect(true);
    try {
      const url = editingRedirectId
        ? `/api/admin/redirects/${editingRedirectId}`
        : "/api/admin/redirects";
      const res = await fetch(url, {
        method: editingRedirectId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fromPath: rFrom.trim(),
          toPath: rTo.trim(),
          statusCode: rCode,
          note: rNote.trim(),
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        notify("err", data?.error || "Không thể lưu rule chuyển hướng.");
        return;
      }
      notify(
        "ok",
        editingRedirectId ? "Đã cập nhật chuyển hướng!" : "Đã thêm chuyển hướng 301/302!"
      );
      setRModalOpen(false);
      await loadRedirects();
    } finally {
      setSavingRedirect(false);
    }
  };

  const handleToggleRedirect = async (rule: RedirectRuleRow, nextActive: boolean) => {
    const res = await fetch(`/api/admin/redirects/${rule.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: nextActive }),
    });
    if (res.ok) {
      setRedirects((prev) =>
        prev.map((r) => (r.id === rule.id ? { ...r, isActive: nextActive } : r))
      );
      notify("ok", nextActive ? "Đã bật chuyển hướng." : "Đã tạm tắt chuyển hướng.");
    }
  };

  const handleDeleteRedirect = async () => {
    if (!deleteRedirectTarget) return;
    setDeletingRedirect(true);
    try {
      const res = await fetch(`/api/admin/redirects/${deleteRedirectTarget.id}`, {
        method: "DELETE",
      });
      if (res.ok) {
        setRedirects((prev) => prev.filter((r) => r.id !== deleteRedirectTarget.id));
        setDeleteRedirectTarget(null);
        notify("ok", "Đã xóa rule chuyển hướng.");
      }
    } finally {
      setDeletingRedirect(false);
    }
  };

  const lpColumns: ColumnsType<SeoLandingPageConfig> = [
    {
      title: "STT",
      key: "stt",
      width: 30,
      align: "center",
      className: "admin-stt-col",
      render: (_, __, idx) => (
        <span className="font-hud text-xs font-semibold text-[var(--muted)]">
          {idx + 1}
        </span>
      ),
    },
    {
      title: "Chuyên mục & URL",
      key: "label",
      render: (_, p) => (
        <div className="space-y-0.5 min-w-[200px]">
          <div className="flex items-center gap-2">
            <Tag color="cyan" className="!m-0 text-[10px]">
              {p.badge}
            </Tag>
            <span className="font-bold text-xs text-[var(--text)]">{p.label}</span>
          </div>
          <Link
            href={`/mua-laptop/${p.slug}`}
            target="_blank"
            className="inline-flex items-center gap-1 font-mono text-[11px] text-[var(--cyan)] hover:underline"
          >
            /mua-laptop/{p.slug} <ExternalLink className="h-3 w-3" />
          </Link>
        </div>
      ),
    },
    {
      title: "Tiêu đề H1",
      dataIndex: "h1",
      key: "h1",
      render: (val: string) => (
        <Tooltip title={val}>
          <div className="max-w-[280px] truncate text-xs text-[var(--text)]">{val}</div>
        </Tooltip>
      ),
    },
    {
      title: "FAQ",
      key: "faqs",
      width: 75,
      align: "center",
      render: (_, p) => (
        <Tag color="gold" className="!m-0 font-hud text-[11px]">
          {p.faqs?.length || 0} câu
        </Tag>
      ),
    },
    {
      title: "Thao tác",
      key: "actions",
      width: 120,
      align: "right",
      render: (_, p) => (
        <div className="flex items-center justify-end gap-1.5 whitespace-nowrap">
          <button
            type="button"
            onClick={() => openEditLp(p)}
            className="inline-flex h-7 items-center gap-1 rounded-lg border border-amber-400/50 bg-amber-500/10 px-2 font-hud text-[11px] font-bold text-[var(--amber)] hover:bg-amber-500/20 cursor-pointer"
          >
            <Edit3 className="h-3 w-3" /> Sửa
          </button>
          <button
            type="button"
            disabled={savingPages || pages.length <= 1}
            onClick={() =>
              persistPages(
                pages.filter((x) => x.slug !== p.slug),
                `Đã xóa trang /mua-laptop/${p.slug}`
              )
            }
            className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-red-500/40 bg-red-500/10 text-red-400 hover:bg-red-500/20 disabled:opacity-40 cursor-pointer"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      ),
    },
  ];

  const redirectColumns: ColumnsType<RedirectRuleRow> = [
    {
      title: "STT",
      key: "stt",
      width: 30,
      align: "center",
      className: "admin-stt-col",
      render: (_, __, idx) => (
        <span className="font-hud text-xs font-semibold text-[var(--muted)]">
          {idx + 1}
        </span>
      ),
    },
    {
      title: "URL cũ (Nguồn)",
      dataIndex: "fromPath",
      key: "fromPath",
      render: (val: string) => (
        <span className="font-mono text-xs font-bold text-[var(--amber)]">{val}</span>
      ),
    },
    {
      title: "URL mới (Đích)",
      dataIndex: "toPath",
      key: "toPath",
      render: (val: string) => (
        <span className="inline-flex items-center gap-1 font-mono text-xs text-[var(--cyan)]">
          <ArrowRight className="h-3 w-3 shrink-0" />
          <span className="truncate max-w-[260px]">{val}</span>
        </span>
      ),
    },
    {
      title: "Mã",
      dataIndex: "statusCode",
      key: "statusCode",
      width: 75,
      align: "center",
      render: (code: number) => (
        <Tag color={code === 301 ? "cyan" : "gold"} className="!m-0 font-hud text-[11px] font-bold">
          {code}
        </Tag>
      ),
    },
    {
      title: "Trạng thái",
      dataIndex: "isActive",
      key: "isActive",
      width: 95,
      align: "center",
      render: (active: boolean, r) => (
        <Switch
          size="small"
          checked={active}
          onChange={(val) => handleToggleRedirect(r, val)}
        />
      ),
    },
    {
      title: "Ghi chú",
      dataIndex: "note",
      key: "note",
      render: (val: string) => (
        <span className="text-xs text-[var(--muted)]">{val || "—"}</span>
      ),
    },
    {
      title: "Thao tác",
      key: "actions",
      width: 120,
      align: "right",
      render: (_, r) => (
        <div className="flex items-center justify-end gap-1.5 whitespace-nowrap">
          <button
            type="button"
            onClick={() => {
              setEditingRedirectId(r.id);
              setRFrom(r.fromPath);
              setRTo(r.toPath);
              setRCode(r.statusCode === 302 ? 302 : 301);
              setRNote(r.note || "");
              setRModalOpen(true);
            }}
            className="inline-flex h-7 items-center gap-1 rounded-lg border border-amber-400/50 bg-amber-500/10 px-2 font-hud text-[11px] font-bold text-[var(--amber)] hover:bg-amber-500/20 cursor-pointer"
          >
            <Edit3 className="h-3 w-3" /> Sửa
          </button>
          <button
            type="button"
            onClick={() => setDeleteRedirectTarget(r)}
            className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-red-500/40 bg-red-500/10 text-red-400 hover:bg-red-500/20 cursor-pointer"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      ),
    },
  ];

  if (mode === "landing") {
    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-hud text-sm sm:text-base font-bold text-[var(--text)] flex items-center gap-2">
              <Globe2 className="h-4 w-4 text-[var(--cyan)]" />
              Landing Page SEO ngách (/mua-laptop/*) — {pages.length} trang
            </h3>
            <p className="text-xs text-[var(--muted)] mt-0.5">
              Tự động lọc sản phẩm theo điều kiện, xuất JSON-LD (ItemList + FAQPage) và đưa vào sitemap.xml. Hỗ trợ biến <code>{"{storeName}"}</code>, <code>{"{shortArea}"}</code>, <code>{"{address}"}</code>.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={savingPages}
              onClick={() =>
                persistPages(SEO_LANDING_PAGES, "Đã khôi phục 8 Landing Page SEO mặc định!")
              }
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface-2)] px-3 py-1.5 font-hud text-xs font-semibold text-[var(--muted)] hover:text-[var(--text)] cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" /> Khôi phục mặc định
            </button>
            <button
              type="button"
              onClick={openNewLp}
              className="hud-btn-gold hud-chamfer-sm inline-flex items-center gap-1.5 px-3.5 py-1.5 font-hud text-xs font-bold uppercase cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" /> Thêm Landing Page
            </button>
          </div>
        </div>

        <div className="hud-frame rounded-xl overflow-hidden p-2 sm:p-3">
          <Table<SeoLandingPageConfig>
            rowKey="slug"
            size="middle"
            loading={loadingPages}
            columns={lpColumns}
            dataSource={pages}
            pagination={false}
            scroll={{ x: 760 }}
          />
        </div>

        <Modal
          open={lpModalOpen}
          centered
          destroyOnHidden
          width={720}
          title={editingSlug ? "Cập nhật Landing Page SEO" : "Thêm Landing Page SEO mới"}
          onCancel={() => setLpModalOpen(false)}
          onOk={handleSaveLp}
          confirmLoading={savingPages}
          okText="Lưu Landing Page"
          cancelText="Hủy"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 py-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[var(--muted)]">
                Tên chuyên mục *
              </label>
              <Input
                value={lpForm.label}
                onChange={(e) => setLpForm((p) => ({ ...p, label: e.target.value }))}
                placeholder="Vd: Laptop Gaming dưới 15 triệu"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[var(--muted)]">
                Slug URL (/mua-laptop/...) *
              </label>
              <Input
                value={lpForm.slug}
                onChange={(e) => setLpForm((p) => ({ ...p, slug: e.target.value }))}
                placeholder="laptop-gaming-duoi-15-trieu"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[var(--muted)]">
                Nhãn Badge
              </label>
              <Input
                value={lpForm.badge}
                onChange={(e) => setLpForm((p) => ({ ...p, badge: e.target.value }))}
                placeholder="GAMING < 15TR"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[var(--muted)]">
                Lọc theo tác vụ (Use Case)
              </label>
              <Select
                allowClear
                value={lpForm.useCase || undefined}
                onChange={(val) => setLpForm((p) => ({ ...p, useCase: val || "" }))}
                className="!w-full"
                placeholder="Tất cả tác vụ"
                options={[
                  { value: "gaming", label: "Gaming / CAD-3D" },
                  { value: "design", label: "Đồ họa & Creator" },
                  { value: "office", label: "Văn phòng & Code" },
                  { value: "ultrabook", label: "Mỏng nhẹ" },
                ]}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[var(--muted)]">
                Giá tối đa (VNĐ)
              </label>
              <InputNumber
                value={lpForm.maxPrice}
                onChange={(v) => setLpForm((p) => ({ ...p, maxPrice: v ? Number(v) : null }))}
                step={1000000}
                placeholder="Vd: 15000000"
                className="!w-full"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[var(--muted)]">
                RAM / Trọng lượng
              </label>
              <div className="grid grid-cols-2 gap-2">
                <Select
                  allowClear
                  value={lpForm.ram || undefined}
                  onChange={(v) => setLpForm((p) => ({ ...p, ram: v || "" }))}
                  placeholder="RAM"
                  options={[
                    { value: "8GB", label: "RAM 8GB" },
                    { value: "16GB", label: "RAM 16GB+" },
                    { value: "32GB", label: "RAM 32GB" },
                  ]}
                />
                <Select
                  allowClear
                  value={lpForm.weight || undefined}
                  onChange={(v) => setLpForm((p) => ({ ...p, weight: v || "" }))}
                  placeholder="Trọng lượng"
                  options={[
                    { value: "light", label: "< 1.4kg" },
                    { value: "balanced", label: "1.4 - 1.9kg" },
                  ]}
                />
              </div>
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-[var(--muted)]">
                Tiêu đề H1 *
              </label>
              <Input
                value={lpForm.h1}
                onChange={(e) => setLpForm((p) => ({ ...p, h1: e.target.value }))}
              />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-[var(--muted)]">
                Meta Title
              </label>
              <Input
                value={lpForm.metaTitle}
                onChange={(e) => setLpForm((p) => ({ ...p, metaTitle: e.target.value }))}
              />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-[var(--muted)]">
                Meta Description
              </label>
              <Input.TextArea
                rows={2}
                value={lpForm.metaDescription}
                onChange={(e) =>
                  setLpForm((p) => ({ ...p, metaDescription: e.target.value }))
                }
              />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-[var(--muted)]">
                Đoạn giới thiệu đầu trang
              </label>
              <Input.TextArea
                rows={2}
                value={lpForm.intro}
                onChange={(e) => setLpForm((p) => ({ ...p, intro: e.target.value }))}
              />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-[var(--muted)]">
                FAQ hiển thị &amp; Schema (Mỗi dòng 1 câu theo mẫu: <code>Câu hỏi || Câu trả lời</code>)
              </label>
              <Input.TextArea
                rows={3}
                value={lpForm.faqsText}
                onChange={(e) => setLpForm((p) => ({ ...p, faqsText: e.target.value }))}
                placeholder="Laptop tầm này có chơi game mượt không? || Chiến mượt Valorant, CS2..."
              />
            </div>
          </div>
        </Modal>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="font-hud text-sm sm:text-base font-bold text-[var(--text)] flex items-center gap-2">
            <Route className="h-4 w-4 text-[var(--amber)]" />
            Quản lý Chuyển hướng 301 / 302 ({redirects.length} rule)
          </h3>
          <p className="text-xs text-[var(--muted)] mt-0.5">
            Tự động chuyển hướng URL cũ hoặc link đã ngừng bán sang URL mới để giữ nguyên điểm SEO và tránh lỗi 404.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={loadRedirects}
            className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-400/45 bg-cyan-500/12 px-3 py-1.5 font-hud text-xs font-bold text-[var(--cyan)] hover:bg-cyan-500/20 cursor-pointer"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loadingRedirects ? "animate-spin" : ""}`} />
            Tải lại
          </button>
          <button
            type="button"
            onClick={() => {
              setEditingRedirectId(null);
              setRFrom("");
              setRTo("/mua-laptop/");
              setRCode(301);
              setRNote("");
              setRModalOpen(true);
            }}
            className="hud-btn-gold hud-chamfer-sm inline-flex items-center gap-1.5 px-3.5 py-1.5 font-hud text-xs font-bold uppercase cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" /> Thêm Redirect
          </button>
        </div>
      </div>

      <div className="hud-frame rounded-xl overflow-hidden p-2 sm:p-3">
        <Table<RedirectRuleRow>
          rowKey="id"
          size="middle"
          loading={loadingRedirects}
          columns={redirectColumns}
          dataSource={redirects}
          pagination={{ pageSize: 15 }}
          scroll={{ x: 760 }}
          locale={{
            emptyText: "Chưa có rule chuyển hướng 301/302 nào.",
          }}
        />
      </div>

      <Modal
        open={rModalOpen}
        centered
        destroyOnHidden
        title={editingRedirectId ? "Sửa chuyển hướng" : "Thêm chuyển hướng 301 / 302"}
        onCancel={() => setRModalOpen(false)}
        onOk={handleSaveRedirect}
        confirmLoading={savingRedirect}
        okText="Lưu chuyển hướng"
        cancelText="Hủy"
      >
        <div className="space-y-3 py-2">
          <div>
            <label className="mb-1 block text-xs font-semibold text-[var(--muted)]">
              Đường dẫn cũ (Nguồn) *
            </label>
            <Input
              value={rFrom}
              onChange={(e) => setRFrom(e.target.value)}
              placeholder="Vd: /acer-nitro-cu hoặc /khuyen-mai-cu"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-[var(--muted)]">
              Đường dẫn mới (Đích) *
            </label>
            <Input
              value={rTo}
              onChange={(e) => setRTo(e.target.value)}
              placeholder="Vd: /mua-laptop/laptop-gaming-duoi-15-trieu"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[var(--muted)]">
                Loại chuyển hướng
              </label>
              <Select
                value={rCode}
                onChange={(v) => setRCode(v)}
                className="!w-full"
                options={[
                  { value: 301, label: "301 — Vĩnh viễn (Chuẩn SEO)" },
                  { value: 302, label: "302 — Tạm thời" },
                ]}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[var(--muted)]">
                Ghi chú
              </label>
              <Input
                value={rNote}
                onChange={(e) => setRNote(e.target.value)}
                placeholder="Lý do chuyển hướng..."
              />
            </div>
          </div>
        </div>
      </Modal>

      <DeleteConfirmModal
        open={Boolean(deleteRedirectTarget)}
        title={`Xóa chuyển hướng ${deleteRedirectTarget?.fromPath || ""}?`}
        description="Đường dẫn cũ sẽ ngừng tự động chuyển hướng sang trang mới."
        loading={deletingRedirect}
        onCancel={() => setDeleteRedirectTarget(null)}
        onConfirm={handleDeleteRedirect}
      />
    </div>
  );
}

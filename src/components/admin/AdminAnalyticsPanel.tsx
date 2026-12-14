"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Input, Modal, Select, Table, Tag } from "antd";
import type { ColumnsType } from "antd/es/table";
import {
  Activity,
  Ban,
  Clock,
  ExternalLink,
  Eye,
  Globe2,
  Info,
  MapPin,
  MonitorSmartphone,
  Plus,
  RefreshCw,
  Save,
  Search,
  ShieldOff,
  Trash2,
  UserCheck,
  Users,
} from "lucide-react";
import { BulkSelectionBar } from "./BulkSelectionBar";
import { DeleteConfirmModal } from "./DeleteConfirmModal";
import { formatDateTimeVi } from "@/lib/format";

interface VisitStats {
  totalViews: number;
  todayViews: number;
  uniqueVisitors: number;
  onlineNow: number;
}

interface VisitLogRow {
  id: string;
  visitorId: string;
  ipAddress: string;
  location: string;
  country: string;
  city: string;
  isp: string;
  path: string;
  referrer: string;
  userAgent: string;
  deviceLabel: string;
  customerUserId: string | null;
  customerName: string;
  customerContact: string;
  visitCount: number;
  createdAt: string;
}

interface TopPageRow {
  path: string;
  count: number;
}

interface TopLocationRow {
  location: string;
  count: number;
}

export function AdminAnalyticsPanel({
  notify,
}: {
  notify: (type: "ok" | "err", text: string) => void;
}) {
  const [stats, setStats] = useState<VisitStats>({
    totalViews: 0,
    todayViews: 0,
    uniqueVisitors: 0,
    onlineNow: 0,
  });
  const [logs, setLogs] = useState<VisitLogRow[]>([]);
  const [topPages, setTopPages] = useState<TopPageRow[]>([]);
  const [topLocations, setTopLocations] = useState<TopLocationRow[]>([]);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState("");
  const [visitorTypeFilter, setVisitorTypeFilter] = useState<
    "ALL" | "LOGGED_IN" | "GUEST"
  >("ALL");
  const [clearModalOpen, setClearModalOpen] = useState(false);
  const [clearing, setClearing] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [bulkDeleteOpen, setBulkDeleteOpen] = useState(false);
  const [deletingBulk, setDeletingBulk] = useState(false);
  const [deleteIpTarget, setDeleteIpTarget] = useState<string | null>(null);
  const [deleteIpModalOpen, setDeleteIpModalOpen] = useState(false);
  const [deleteIpInput, setDeleteIpInput] = useState("");
  const [deletingByIp, setDeletingByIp] = useState(false);
  const [currentAdminIp, setCurrentAdminIp] = useState("");
  const [ignoredIps, setIgnoredIps] = useState<string[]>([]);
  const [savingIgnoredIps, setSavingIgnoredIps] = useState(false);

  const notifyRef = useRef(notify);
  useEffect(() => {
    notifyRef.current = notify;
  }, [notify]);

  const loadAnalytics = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/store-traffic?admin=1", {
        cache: "no-store",
        credentials: "include",
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data) {
        notifyRef.current(
          "err",
          data?.error || `Không thể tải dữ liệu thống kê truy cập (HTTP ${res.status}).`
        );
        return;
      }
      if (data.stats) setStats(data.stats);
      setLogs(Array.isArray(data.logs) ? data.logs : []);
      setTopPages(Array.isArray(data.topPages) ? data.topPages : []);
      setTopLocations(Array.isArray(data.topLocations) ? data.topLocations : []);
      if (typeof data.currentAdminIp === "string") {
        setCurrentAdminIp(data.currentAdminIp);
      }
      if (typeof data.ignoredVisitIps === "string") {
        const parsed = data.ignoredVisitIps
          .split(/[\n,;]+/)
          .map((s: string) => s.trim())
          .filter(Boolean);
        setIgnoredIps(Array.from(new Set(parsed)));
      }
    } catch {
      notifyRef.current("err", "Lỗi kết nối khi tải thống kê truy cập.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAnalytics();
  }, [loadAnalytics]);

  const filteredLogs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return logs.filter((item) => {
      if (visitorTypeFilter === "LOGGED_IN" && !item.customerUserId) {
        return false;
      }
      if (visitorTypeFilter === "GUEST" && item.customerUserId) {
        return false;
      }
      if (q) {
        const hay = [
          item.ipAddress,
          item.location,
          item.isp,
          item.path,
          item.customerName,
          item.customerContact,
          item.deviceLabel,
          item.referrer,
        ]
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [logs, search, visitorTypeFilter]);

  const saveIgnoredIps = async (nextList: string[]) => {
    const cleaned = Array.from(
      new Set(nextList.map((s) => s.trim()).filter(Boolean))
    );
    setSavingIgnoredIps(true);
    try {
      const res = await fetch("/api/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ ignoredVisitIps: cleaned.join(", ") }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        notify("err", data?.error || "Không thể lưu danh sách IP loại trừ.");
        return;
      }
      setIgnoredIps(cleaned);
      notify(
        "ok",
        cleaned.length > 0
          ? `Đã lưu ${cleaned.length} IP không theo dõi & không tính lượt xem.`
          : "Đã xóa danh sách IP loại trừ."
      );
    } catch {
      notify("err", "Lỗi kết nối khi lưu danh sách IP.");
    } finally {
      setSavingIgnoredIps(false);
    }
  };

  const handleDeleteByIp = async (targetIp: string) => {
    const clean = targetIp.trim();
    if (!clean) {
      notify("err", "Vui lòng nhập địa chỉ IP cần xóa log.");
      return;
    }
    setDeletingByIp(true);
    try {
      const res = await fetch(
        `/api/store-traffic?ip=${encodeURIComponent(clean)}`,
        {
          method: "DELETE",
          credentials: "include",
        }
      );
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        notify("err", data?.error || "Không thể xóa log theo IP.");
        return;
      }
      notify(
        "ok",
        `Đã xóa ${data?.deletedCount ?? 0} bản ghi truy cập của IP ${data?.ip || clean}.`
      );
      setDeleteIpTarget(null);
      setDeleteIpModalOpen(false);
      setDeleteIpInput("");
      setSelectedIds([]);
      await loadAnalytics();
    } catch {
      notify("err", "Lỗi kết nối khi xóa log theo IP.");
    } finally {
      setDeletingByIp(false);
    }
  };

  const handleBulkDelete = async () => {
    if (selectedIds.length === 0) return;
    setDeletingBulk(true);
    try {
      const res = await fetch("/api/admin/store-traffic/bulk-delete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ ids: selectedIds }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        notify("err", data?.error || "Không thể xóa hàng loạt lượt truy cập.");
        return;
      }
      notify("ok", `Đã xóa ${data?.deletedCount ?? selectedIds.length} lượt truy cập.`);
      setSelectedIds([]);
      setBulkDeleteOpen(false);
      await loadAnalytics();
    } catch {
      notify("err", "Lỗi kết nối khi xóa lượt truy cập.");
    } finally {
      setDeletingBulk(false);
    }
  };

  const handleClearOldLogs = async () => {
    setClearing(true);
    try {
      const res = await fetch("/api/store-traffic?mode=older30d", {
        method: "DELETE",
        credentials: "include",
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        notify(
          "ok",
          `Đã dọn ${data.deletedCount ?? 0} bản ghi truy cập cũ hơn 30 ngày.`
        );
        setClearModalOpen(false);
        await loadAnalytics();
      } else {
        notify("err", "Không thể xóa lịch sử truy cập.");
      }
    } finally {
      setClearing(false);
    }
  };

  const [tablePage, setTablePage] = useState(1);
  const [tablePageSize, setTablePageSize] = useState(15);

  const columns: ColumnsType<VisitLogRow> = [
    {
      title: "STT",
      key: "stt",
      width: 24,
      align: "center",
      className: "admin-stt-col",
      render: (_, __, idx) => (
        <span className="font-hud text-xs font-semibold text-[var(--muted)]">
          {(tablePage - 1) * tablePageSize + idx + 1}
        </span>
      ),
    },
    {
      title: "Thời gian truy cập",
      dataIndex: "createdAt",
      key: "createdAt",
      width: 155,
      sorter: (a, b) =>
        new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(),
      render: (val: string) => (
        <div className="flex items-center gap-1.5 text-xs text-[var(--text)] whitespace-nowrap">
          <Clock className="h-3.5 w-3.5 text-[var(--cyan)] shrink-0" />
          <span>{formatDateTimeVi(val)}</span>
        </div>
      ),
    },
    {
      title: "Ai truy cập & Thiết bị",
      key: "visitor",
      width: 240,
      render: (_, r) => (
        <div className="space-y-1">
          {r.customerUserId ? (
            <div className="flex items-center gap-1.5">
              <UserCheck className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
              <span className="font-hud text-xs font-bold text-emerald-300">
                {r.customerName || "Khách đã đăng nhập"}
              </span>
            </div>
          ) : (
            <div className="flex items-center gap-1.5">
              <Users className="h-3.5 w-3.5 text-[var(--muted)] shrink-0" />
              <span className="font-hud text-xs font-semibold text-[var(--text)]">
                Khách vãng lai
              </span>
              <span className="font-mono text-[10px] text-[var(--muted)]">
                ({r.visitorId.slice(0, 8)})
              </span>
            </div>
          )}
          {r.customerContact && (
            <div className="text-[11px] text-[var(--amber)]">{r.customerContact}</div>
          )}
          <div className="flex items-center gap-1 text-[11px] text-[var(--muted)]">
            <MonitorSmartphone className="h-3 w-3 shrink-0" />
            <span>{r.deviceLabel || "Không rõ thiết bị"}</span>
          </div>
        </div>
      ),
    },
    {
      title: "IP & Địa điểm / Nhà mạng",
      key: "geo",
      width: 240,
      render: (_, r) => {
        const isIgnored = ignoredIps.includes(r.ipAddress);
        return (
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="font-mono text-xs font-bold text-[var(--cyan)]">
                {r.ipAddress}
              </span>
              {r.ipAddress && (
                <>
                  <button
                    type="button"
                    disabled={savingIgnoredIps || isIgnored}
                    onClick={() => saveIgnoredIps([...ignoredIps, r.ipAddress])}
                    className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 font-hud text-[10px] font-semibold border transition-colors ${
                      isIgnored
                        ? "border-amber-400/40 bg-amber-500/15 text-[var(--amber)] cursor-default"
                        : "border-white/15 bg-white/5 text-[var(--muted)] hover:border-amber-400/50 hover:text-[var(--amber)] cursor-pointer"
                    }`}
                  >
                    <Ban className="h-2.5 w-2.5" />
                    {isIgnored ? "Đang chặn" : "Chặn IP"}
                  </button>
                  <button
                    type="button"
                    disabled={deletingByIp}
                    onClick={() => setDeleteIpTarget(r.ipAddress)}
                    title={`Xóa tất cả log của IP ${r.ipAddress}`}
                    className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 font-hud text-[10px] font-semibold border border-red-500/35 bg-red-500/10 text-red-300 hover:bg-red-500/20 transition-colors cursor-pointer"
                  >
                    <Trash2 className="h-2.5 w-2.5" />
                    Xóa log
                  </button>
                </>
              )}
            </div>
            <div className="flex items-center gap-1 text-xs text-[var(--text)]">
              <MapPin className="h-3.5 w-3.5 text-[var(--amber)] shrink-0" />
              <span>{r.location || "Không xác định"}</span>
            </div>
            {r.isp && (
              <div className="text-[10.5px] text-[var(--muted)] truncate max-w-[220px]">
                ISP: {r.isp}
              </div>
            )}
          </div>
        );
      },
    },
    {
      title: "Trang đã xem & Nguồn",
      key: "path",
      render: (_, r) => (
        <div className="min-w-[200px] max-w-[340px] space-y-1">
          <div className="flex items-center gap-1.5">
            <a
              href={r.path}
              target="_blank"
              rel="noreferrer"
              className="font-mono text-xs font-semibold text-[var(--text)] hover:text-[var(--cyan)] truncate inline-flex items-center gap-1"
            >
              <span className="truncate">{r.path}</span>
              <ExternalLink className="h-3 w-3 shrink-0 opacity-70" />
            </a>
          </div>
          <div className="text-[11px] text-[var(--muted)]">
            Nguồn:{" "}
            <span className="text-[var(--teal)]">
              {r.referrer || "Truy cập trực tiếp"}
            </span>
          </div>
        </div>
      ),
    },
    {
      title: "Số lần truy cập",
      dataIndex: "visitCount",
      key: "visitCount",
      width: 135,
      align: "center",
      sorter: (a, b) => a.visitCount - b.visitCount,
      render: (count: number) => (
        <Tag
          color={count >= 5 ? "gold" : count >= 2 ? "cyan" : "default"}
          className="!m-0 font-hud text-xs font-bold"
        >
          {count} lần
        </Tag>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-hud text-lg font-bold text-[var(--text)] flex items-center gap-2">
            <Activity className="h-5 w-5 text-[var(--cyan)]" />
            Thống Kê Lượt Truy Cập, IP &amp; Vị Trí Khách Hàng
          </h2>
          <p className="text-xs text-[var(--muted)] mt-0.5">
            Theo dõi thời gian thực ai đang ghé shop, địa chỉ IP, khu vực địa lý, trang đang xem và số lần quay lại.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setDeleteIpInput(currentAdminIp || "");
              setDeleteIpModalOpen(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 py-1.5 font-hud text-xs font-semibold text-[var(--amber)] hover:bg-amber-500/20 transition-colors cursor-pointer"
          >
            <Trash2 className="h-3.5 w-3.5" /> Xóa log theo IP
          </button>
          <button
            type="button"
            onClick={() => setClearModalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-1.5 font-hud text-xs font-semibold text-red-300 hover:bg-red-500/20 transition-colors"
          >
            <Trash2 className="h-3.5 w-3.5" /> Dọn log &gt; 30 ngày
          </button>
          <button
            type="button"
            onClick={loadAnalytics}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-400/45 bg-cyan-500/12 px-3 py-1.5 font-hud text-xs font-bold text-[var(--cyan)] hover:bg-cyan-500/20 disabled:opacity-60 transition-colors"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
            {loading ? "Đang tải..." : "Tải lại"}
          </button>
        </div>
      </div>

      {/* 4 KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="hud-frame hud-chamfer p-4">
          <div className="font-hud text-xs text-[var(--muted)] flex items-center gap-1.5">
            <Globe2 className="h-3.5 w-3.5 text-[var(--cyan)]" /> Tổng lượt truy cập
          </div>
          <div className="mt-1 font-hud text-2xl font-bold text-[var(--cyan)]">
            {stats.totalViews.toLocaleString("vi-VN")}
          </div>
        </div>
        <div className="hud-frame hud-chamfer p-4">
          <div className="font-hud text-xs text-[var(--muted)] flex items-center gap-1.5">
            <Eye className="h-3.5 w-3.5 text-[var(--amber)]" /> Lượt xem hôm nay
          </div>
          <div className="mt-1 font-hud text-2xl font-bold text-[var(--amber)]">
            {stats.todayViews.toLocaleString("vi-VN")}
          </div>
        </div>
        <div className="hud-frame hud-chamfer p-4">
          <div className="font-hud text-xs text-[var(--muted)] flex items-center gap-1.5">
            <Users className="h-3.5 w-3.5 text-purple-300" /> Khách duy nhất (Cookie/IP)
          </div>
          <div className="mt-1 font-hud text-2xl font-bold text-purple-300">
            {stats.uniqueVisitors.toLocaleString("vi-VN")}
          </div>
        </div>
        <div className="hud-frame hud-chamfer p-4">
          <div className="font-hud text-xs text-[var(--muted)] flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
            Đang online (5 phút gần đây)
          </div>
          <div className="mt-1 font-hud text-2xl font-bold text-emerald-400">
            {stats.onlineNow.toLocaleString("vi-VN")}
          </div>
        </div>
      </div>

      {/* Nguyên tắc ghi nhận */}
      <div className="hud-frame rounded-xl p-4 border-cyan-400/35 bg-cyan-500/8 text-xs text-[var(--text)] space-y-1.5">
        <div className="font-hud font-bold text-[var(--cyan)] flex items-center gap-1.5">
          <Info className="h-4 w-4" />
          Nguyên tắc ghi nhận &amp; định danh khách truy cập
        </div>
        <ul className="list-disc pl-5 space-y-1 text-[var(--muted)] leading-relaxed">
          <li>
            <strong className="text-[var(--text)]">Ai truy cập:</strong> Nếu khách đã đăng nhập tài khoản trên web, hệ thống hiển thị rõ <strong>Tên + SĐT/Email</strong>. Khách chưa đăng nhập được gắn mã định danh ẩn danh (Cookie 1 năm) kèm tên thiết bị &amp; trình duyệt để đếm chính xác <strong>số lần quay lại</strong>.
          </li>
          <li>
            <strong className="text-[var(--text)]">IP &amp; Địa điểm:</strong> Lấy IP thực từ Proxy/Cloudflare và tra cứu Tỉnh/Thành, Quốc gia, Nhà mạng (ISP). Khi chạy thử ở máy nội bộ (<code>localhost</code>), vị trí hiển thị là <em>Localhost / Mạng nội bộ</em>.
          </li>
          <li>
            <strong className="text-[var(--text)]">Chống đếm ảo:</strong> Bỏ qua bot/crawler, không tính các trang <code>/admin</code>, bỏ qua các IP nằm trong danh sách loại trừ bên dưới và tự gộp nếu khách bấm F5 liên tục cùng một trang trong vòng 15 giây.
          </li>
        </ul>
      </div>

      {/* Cấu hình không theo dõi theo IP */}
      <div className="hud-frame rounded-xl p-4 border-amber-400/35 bg-amber-500/5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-hud text-sm font-bold text-[var(--amber)] flex items-center gap-1.5">
              <ShieldOff className="h-4 w-4" />
              Cấu hình không theo dõi theo IP (Admin / Nội bộ)
            </h3>
            <p className="text-xs text-[var(--muted)] mt-0.5">
              Các IP trong danh sách này sẽ không bị ghi log truy cập, không tăng tổng lượt truy cập, không tăng lượt xem laptop và lượt đọc bài viết blog. Hỗ trợ nhập IP chính xác (vd: <code>127.0.0.1</code>, <code>113.161.10.25</code>) hoặc theo dải (vd: <code>192.168.1.*</code>).
            </p>
          </div>
          {currentAdminIp && (
            <div className="flex items-center gap-2 shrink-0">
              <span className="text-xs text-[var(--muted)]">
                IP của bạn:{" "}
                <code className="rounded bg-black/25 px-1.5 py-0.5 font-mono text-[var(--cyan)]">
                  {currentAdminIp}
                </code>
              </span>
              <button
                type="button"
                disabled={savingIgnoredIps || ignoredIps.includes(currentAdminIp)}
                onClick={() => saveIgnoredIps([...ignoredIps, currentAdminIp])}
                className="inline-flex items-center gap-1 rounded-lg border border-amber-400/50 bg-amber-500/15 px-2.5 py-1 font-hud text-xs font-bold text-[var(--amber)] hover:bg-amber-500/25 disabled:opacity-50 transition-colors cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                {ignoredIps.includes(currentAdminIp) ? "Đã chặn IP này" : "Chặn IP hiện tại"}
              </button>
            </div>
          )}
        </div>

        <div className="flex flex-col sm:flex-row gap-2 items-stretch sm:items-center">
          <Select
            mode="tags"
            value={ignoredIps}
            onChange={(vals) =>
              setIgnoredIps(
                Array.from(new Set(vals.map((v) => String(v).trim()).filter(Boolean)))
              )
            }
            tokenSeparators={[",", ";", " ", "\n"]}
            placeholder="Nhập IP muốn loại trừ rồi nhấn Enter (vd: 127.0.0.1, ::1, 192.168.1.*)"
            className="flex-1"
            open={false}
            suffix={null}
          />
          <button
            type="button"
            disabled={savingIgnoredIps}
            onClick={() => saveIgnoredIps(ignoredIps)}
            className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border border-emerald-400/50 bg-emerald-500/15 px-4 font-hud text-xs font-bold text-emerald-300 hover:bg-emerald-500/25 disabled:opacity-60 transition-colors shrink-0 cursor-pointer"
          >
            <Save className="h-3.5 w-3.5" />
            {savingIgnoredIps ? "Đang lưu..." : "Lưu danh sách IP"}
          </button>
        </div>
      </div>

      {/* Top Pages & Top Locations */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="hud-frame rounded-xl p-4 space-y-3">
          <h3 className="font-hud text-xs font-bold uppercase tracking-wider text-[var(--amber)]">
            Top trang được xem nhiều nhất
          </h3>
          {topPages.length === 0 ? (
            <p className="text-xs text-[var(--muted)]">Chưa có dữ liệu.</p>
          ) : (
            <div className="space-y-2">
              {topPages.map((p) => (
                <div
                  key={p.path}
                  className="flex items-center justify-between gap-2 rounded-lg border border-[var(--border)] bg-[var(--surface-2)]/50 px-3 py-1.5 text-xs"
                >
                  <span className="font-mono text-[var(--text)] truncate">{p.path}</span>
                  <span className="font-hud font-bold text-[var(--cyan)] shrink-0">
                    {p.count.toLocaleString("vi-VN")} lượt
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="hud-frame rounded-xl p-4 space-y-3">
          <h3 className="font-hud text-xs font-bold uppercase tracking-wider text-[var(--cyan)]">
            Top khu vực / địa điểm truy cập
          </h3>
          {topLocations.length === 0 ? (
            <p className="text-xs text-[var(--muted)]">Chưa có dữ liệu.</p>
          ) : (
            <div className="space-y-2">
              {topLocations.map((loc) => (
                <div
                  key={loc.location}
                  className="flex items-center justify-between gap-2 rounded-lg border border-[var(--border)] bg-[var(--surface-2)]/50 px-3 py-1.5 text-xs"
                >
                  <span className="flex items-center gap-1.5 text-[var(--text)] truncate">
                    <MapPin className="h-3.5 w-3.5 text-[var(--amber)] shrink-0" />
                    <span className="truncate">{loc.location}</span>
                  </span>
                  <span className="font-hud font-bold text-[var(--amber)] shrink-0">
                    {loc.count.toLocaleString("vi-VN")} lượt
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Search & Filter */}
      <div className="hud-frame rounded-xl p-3.5 grid grid-cols-1 sm:grid-cols-12 gap-2.5">
        <div className="sm:col-span-8">
          <Input
            allowClear
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            prefix={<Search className="h-3.5 w-3.5 text-[var(--muted)]" />}
            placeholder="Tìm theo IP, địa điểm, tên khách, SĐT, đường dẫn (/laptop/...), thiết bị..."
          />
        </div>
        <div className="sm:col-span-4">
          <Select
            value={visitorTypeFilter}
            onChange={(val) => setVisitorTypeFilter(val)}
            className="!w-full"
            options={[
              { value: "ALL", label: "Đối tượng: Tất cả lượt truy cập" },
              { value: "LOGGED_IN", label: "Khách đã đăng nhập tài khoản" },
              { value: "GUEST", label: "Khách vãng lai" },
            ]}
          />
        </div>
      </div>

      <BulkSelectionBar
        selectedCount={selectedIds.length}
        itemLabel="lượt truy cập"
        onClear={() => setSelectedIds([])}
        onBulkDelete={() => setBulkDeleteOpen(true)}
        deleting={deletingBulk}
      />

      {/* Table */}
      <div className="hud-frame rounded-xl overflow-hidden p-2 sm:p-3">
        <Table<VisitLogRow>
          rowKey="id"
          size="middle"
          loading={loading}
          columns={columns}
          dataSource={filteredLogs}
          rowSelection={{
            columnWidth: 28,
            selectedRowKeys: selectedIds,
            preserveSelectedRowKeys: true,
            onChange: (keys) => setSelectedIds(keys.map(String)),
          }}
          scroll={{ x: 960 }}
          pagination={{
            current: tablePage,
            pageSize: tablePageSize,
            showSizeChanger: true,
            pageSizeOptions: ["15", "30", "50", "100"],
            showTotal: (total, range) =>
              `Hiển thị ${range[0]}–${range[1]} trong ${total} lượt truy cập gần nhất`,
            onChange: (page, size) => {
              setTablePage(page);
              if (size && size !== tablePageSize) {
                setTablePageSize(size);
                setTablePage(1);
              }
            },
          }}
          locale={{
            emptyText:
              logs.length === 0
                ? "Chưa ghi nhận lượt truy cập công khai nào."
                : "Không có lượt truy cập nào khớp bộ lọc.",
          }}
        />
      </div>

      <DeleteConfirmModal
        open={Boolean(deleteIpTarget)}
        title={`Xóa toàn bộ log của IP ${deleteIpTarget || ""}?`}
        description={`Tất cả lịch sử truy cập của địa chỉ IP "${deleteIpTarget || ""}" sẽ bị xóa khỏi thống kê.`}
        loading={deletingByIp}
        onCancel={() => setDeleteIpTarget(null)}
        onConfirm={() => deleteIpTarget && handleDeleteByIp(deleteIpTarget)}
      />

      <Modal
        open={deleteIpModalOpen}
        centered
        destroyOnHidden
        title="Xóa lịch sử truy cập theo IP"
        onCancel={() => setDeleteIpModalOpen(false)}
        onOk={() => handleDeleteByIp(deleteIpInput)}
        confirmLoading={deletingByIp}
        okText="Xóa tất cả log của IP này"
        cancelText="Hủy"
        okButtonProps={{ danger: true }}
      >
        <div className="space-y-3 py-2">
          <p className="text-xs text-[var(--muted)]">
            Nhập địa chỉ IP cần xóa sạch lịch sử truy cập (hỗ trợ cả dải IP như <code>192.168.1.*</code>).
          </p>
          <Input
            value={deleteIpInput}
            onChange={(e) => setDeleteIpInput(e.target.value)}
            placeholder="Ví dụ: 127.0.0.1 hoặc ::1 hoặc 113.161.10.25"
            onPressEnter={() => handleDeleteByIp(deleteIpInput)}
          />
          {ignoredIps.length > 0 && (
            <div className="space-y-1">
              <div className="text-[11px] text-[var(--muted)]">Chọn nhanh từ IP đang chặn:</div>
              <div className="flex flex-wrap gap-1.5">
                {ignoredIps.map((ip) => (
                  <button
                    key={ip}
                    type="button"
                    onClick={() => setDeleteIpInput(ip)}
                    className="rounded border border-amber-400/40 bg-amber-500/10 px-2 py-0.5 font-mono text-[11px] text-[var(--amber)] hover:bg-amber-500/20 cursor-pointer"
                  >
                    {ip}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </Modal>

      <DeleteConfirmModal
        open={bulkDeleteOpen}
        title={`Xóa ${selectedIds.length} lượt truy cập đã chọn?`}
        description="Các bản ghi lượt truy cập đã chọn sẽ bị xóa vĩnh viễn khỏi lịch sử thống kê."
        loading={deletingBulk}
        onCancel={() => setBulkDeleteOpen(false)}
        onConfirm={handleBulkDelete}
      />

      <DeleteConfirmModal
        open={clearModalOpen}
        title="Dọn lịch sử truy cập cũ (> 30 ngày)"
        description="Hệ thống sẽ xóa các bản ghi lượt truy cập cũ hơn 30 ngày để giữ cơ sở dữ liệu nhẹ và nhanh. Bạn có chắc muốn thực hiện?"
        loading={clearing}
        onCancel={() => setClearModalOpen(false)}
        onConfirm={handleClearOldLogs}
      />
    </div>
  );
}

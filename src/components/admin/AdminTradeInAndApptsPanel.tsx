"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Input, Modal, Select, Table, Tag } from "antd";
import type { ColumnsType } from "antd/es/table";
import {
  BellRing,
  CalendarClock,
  Edit3,
  ExternalLink,
  Eye,
  Phone,
  RefreshCw,
  Repeat,
  Search,
  Trash2,
  Wrench,
  X,
} from "lucide-react";
import { BulkSelectionBar } from "./BulkSelectionBar";
import { DeleteConfirmModal } from "./DeleteConfirmModal";
import { formatDateTimeVi, formatVnd, parseJsonSafe } from "@/lib/format";
import { CHARGER_TYPE_LABELS } from "@/lib/trade-in-estimate";

interface TradeInRow {
  id: string;
  customerName: string;
  customerPhone: string;
  deviceBrand: string;
  deviceModel: string;
  cpu: string;
  ram: string;
  ssd: string;
  gpu?: string;
  batteryInfo?: string;
  chargerType?: string;
  chargerNote?: string;
  screenSize?: string;
  screenResolution?: string;
  screenRefreshRate?: string;
  screenNote?: string;
  isFullbox?: boolean;
  conditionGrade: string;
  estimatedMin: number;
  estimatedMax: number;
  targetLaptopId: string | null;
  targetTitle?: string;
  note: string;
  imageUrls: string;
  status: string;
  adminNote: string;
  createdAt: string;
}

interface AppointmentRow {
  id: string;
  type: string;
  customerName: string;
  customerPhone: string;
  scheduledDate: string;
  timeSlot: string;
  laptopId: string | null;
  laptopTitle: string;
  note: string;
  status: string;
  createdAt: string;
}

interface StockAlertRow {
  id: string;
  laptopId: string | null;
  laptopTitle: string;
  customerName: string;
  customerPhone: string;
  alertType: string;
  note: string;
  status: string;
  createdAt: string;
}

interface Props {
  notify: (type: "ok" | "err", text: string) => void;
}

const TRADE_STATUS_OPTIONS = [
  { value: "NEW", label: "Mới gửi" },
  { value: "REVIEWING", label: "Đang thẩm định" },
  { value: "QUOTED", label: "Đã báo giá" },
  { value: "COMPLETED", label: "Đã thu máy" },
  { value: "CANCELLED", label: "Đã hủy" },
];

const APPT_STATUS_OPTIONS = [
  { value: "PENDING", label: "Chờ xác nhận" },
  { value: "CONFIRMED", label: "Đã xác nhận" },
  { value: "COMPLETED", label: "Đã đến shop" },
  { value: "CANCELLED", label: "Khách hủy" },
];

export function AdminTradeInAndApptsPanel({ notify }: Props) {
  const [subTab, setSubTab] = useState<"tradein" | "appointments">("tradein");
  const [tradeIns, setTradeIns] = useState<TradeInRow[]>([]);
  const [appointments, setAppointments] = useState<AppointmentRow[]>([]);
  const [loading, setLoading] = useState(true);

  const [tradeSearch, setTradeSearch] = useState("");
  const [tradeStatusFilter, setTradeStatusFilter] = useState("ALL");
  const [selectedTradeIds, setSelectedTradeIds] = useState<string[]>([]);

  const [apptSearch, setApptSearch] = useState("");
  const [apptTypeFilter, setApptTypeFilter] = useState("ALL");
  const [apptStatusFilter, setApptStatusFilter] = useState("ALL");
  const [selectedApptIds, setSelectedApptIds] = useState<string[]>([]);

  const [detailTrade, setDetailTrade] = useState<TradeInRow | null>(null);
  const [editingTrade, setEditingTrade] = useState<TradeInRow | null>(null);
  const [quoteMin, setQuoteMin] = useState<number>(0);
  const [quoteMax, setQuoteMax] = useState<number>(0);
  const [adminNote, setAdminNote] = useState("");
  const [savingQuote, setSavingQuote] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<{
    kind: "tradein" | "appointment";
    id: string;
    title: string;
  } | null>(null);
  const [bulkDeleteKind, setBulkDeleteKind] = useState<
    "tradein" | "appointment" | null
  >(null);
  const [deleting, setDeleting] = useState(false);
  const [previewImg, setPreviewImg] = useState<{
    url: string;
    title: string;
  } | null>(null);
  const [stockAlerts, setStockAlerts] = useState<StockAlertRow[]>([]);

  const notifyRef = useRef(notify);
  useEffect(() => {
    notifyRef.current = notify;
  }, [notify]);

  const fetchAll = useCallback(async () => {
    setLoading(true);
    try {
      const [tRes, aRes, sRes] = await Promise.all([
        fetch("/api/trade-in", { cache: "no-store", credentials: "include" }),
        fetch("/api/appointments", { cache: "no-store", credentials: "include" }),
        fetch("/api/stock-alerts", { cache: "no-store", credentials: "include" }),
      ]);
      if (tRes.ok) {
        const d = await tRes.json();
        setTradeIns(Array.isArray(d.requests) ? d.requests : []);
      }
      if (aRes.ok) {
        const d = await aRes.json();
        setAppointments(Array.isArray(d.appointments) ? d.appointments : []);
      }
      if (sRes.ok) {
        const d = await sRes.json();
        setStockAlerts(Array.isArray(d.alerts) ? d.alerts : []);
      }
    } catch {
      notifyRef.current("err", "Không thể tải dữ liệu Thu cũ & Lịch hẹn");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  const filteredTradeIns = useMemo(() => {
    const q = tradeSearch.trim().toLowerCase();
    return tradeIns.filter((item) => {
      if (tradeStatusFilter !== "ALL" && item.status !== tradeStatusFilter)
        return false;
      if (q) {
        const hay = `${item.customerName} ${item.customerPhone} ${item.deviceBrand} ${item.deviceModel} ${item.cpu} ${item.gpu || ""} ${item.targetTitle || ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [tradeIns, tradeSearch, tradeStatusFilter]);

  const filteredAppointments = useMemo(() => {
    const q = apptSearch.trim().toLowerCase();
    return appointments.filter((a) => {
      if (apptTypeFilter !== "ALL" && a.type !== apptTypeFilter) return false;
      if (apptStatusFilter !== "ALL" && a.status !== apptStatusFilter)
        return false;
      if (q) {
        const hay = `${a.customerName} ${a.customerPhone} ${a.laptopTitle || ""} ${a.scheduledDate} ${a.note || ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [appointments, apptSearch, apptTypeFilter, apptStatusFilter]);

  const handleUpdateTradeStatus = async (id: string, status: string) => {
    const res = await fetch(`/api/admin/trade-in/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      const data = await res.json();
      setTradeIns((prev) => prev.map((r) => (r.id === id ? data.request : r)));
      notifyRef.current("ok", "Đã cập nhật trạng thái thu cũ.");
    } else {
      notifyRef.current("err", "Cập nhật thất bại.");
    }
  };

  const handleSaveQuote = async () => {
    if (!editingTrade) return;
    setSavingQuote(true);
    try {
      const res = await fetch(`/api/admin/trade-in/${editingTrade.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          estimatedMin: Math.max(0, Number(quoteMin) || 0),
          estimatedMax: Math.max(0, Number(quoteMax) || 0),
          adminNote,
          status: editingTrade.status === "NEW" ? "QUOTED" : editingTrade.status,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        setTradeIns((prev) =>
          prev.map((r) => (r.id === editingTrade.id ? data.request : r))
        );
        setEditingTrade(null);
        notifyRef.current("ok", "Đã lưu báo giá thu cũ!");
      } else {
        notifyRef.current("err", "Lưu báo giá thất bại.");
      }
    } finally {
      setSavingQuote(false);
    }
  };

  const handleUpdateApptStatus = async (id: string, status: string) => {
    const res = await fetch(`/api/admin/appointments/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      const data = await res.json();
      setAppointments((prev) =>
        prev.map((a) => (a.id === id ? data.appointment : a))
      );
      notifyRef.current("ok", "Đã cập nhật trạng thái lịch hẹn.");
    } else {
      notifyRef.current("err", "Cập nhật lịch hẹn thất bại.");
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const endpoint =
        deleteTarget.kind === "tradein"
          ? `/api/admin/trade-in/${deleteTarget.id}`
          : `/api/admin/appointments/${deleteTarget.id}`;
      const res = await fetch(endpoint, {
        method: "DELETE",
        credentials: "include",
      });
      if (res.ok) {
        if (deleteTarget.kind === "tradein") {
          setTradeIns((prev) => prev.filter((r) => r.id !== deleteTarget.id));
          setSelectedTradeIds((prev) =>
            prev.filter((id) => id !== deleteTarget.id)
          );
        } else {
          setAppointments((prev) =>
            prev.filter((a) => a.id !== deleteTarget.id)
          );
          setSelectedApptIds((prev) =>
            prev.filter((id) => id !== deleteTarget.id)
          );
        }
        setDeleteTarget(null);
        notifyRef.current("ok", "Đã xóa bản ghi.");
      } else {
        notifyRef.current("err", "Xóa thất bại.");
      }
    } finally {
      setDeleting(false);
    }
  };

  const handleConfirmBulkDelete = async () => {
    if (!bulkDeleteKind) return;
    const ids =
      bulkDeleteKind === "tradein" ? selectedTradeIds : selectedApptIds;
    if (ids.length === 0) return;
    setDeleting(true);
    try {
      const endpoint =
        bulkDeleteKind === "tradein"
          ? "/api/admin/trade-in/bulk-delete"
          : "/api/admin/appointments/bulk-delete";
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ ids }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        notifyRef.current("err", data?.error || "Xóa hàng loạt thất bại.");
        return;
      }
      if (bulkDeleteKind === "tradein") {
        setTradeIns((prev) => prev.filter((r) => !ids.includes(r.id)));
        setSelectedTradeIds([]);
      } else {
        setAppointments((prev) => prev.filter((a) => !ids.includes(a.id)));
        setSelectedApptIds([]);
      }
      setBulkDeleteOpenNull();
      notifyRef.current(
        "ok",
        `Đã xóa ${data?.deletedCount ?? ids.length} mục đã chọn.`
      );
    } finally {
      setDeleting(false);
    }
  };

  const setBulkDeleteOpenNull = () => setBulkDeleteKind(null);

  const [tradePage, setTradePage] = useState(1);
  const [tradePageSize, setTradePageSize] = useState(10);
  const [apptPage, setApptPage] = useState(1);
  const [apptPageSize, setApptPageSize] = useState(10);

  const tradeColumns: ColumnsType<TradeInRow> = [
    {
      title: "STT",
      key: "stt",
      width: 24,
      align: "center",
      className: "admin-stt-col",
      render: (_, __, idx) => (
        <span className="font-hud text-xs font-semibold text-[var(--muted)]">
          {(tradePage - 1) * tradePageSize + idx + 1}
        </span>
      ),
    },
    {
      title: "Thiết bị & Tình trạng",
      key: "device",
      width: 250,
      render: (_, item) => {
        const photos = parseJsonSafe<string[]>(item.imageUrls, []);
        return (
          <div className="space-y-1">
            <div className="font-hud text-xs font-bold text-[var(--text)]">
              {item.deviceBrand} — {item.deviceModel}
            </div>
            <div className="flex flex-wrap gap-1">
              <Tag color="cyan" className="!m-0 text-[10px]">
                {item.conditionGrade}
              </Tag>
              {item.isFullbox && (
                <Tag color="gold" className="!m-0 text-[10px]">
                  FULLBOX
                </Tag>
              )}
              {photos.length > 0 && (
                <Tag color="purple" className="!m-0 text-[10px]">
                  {photos.length} ảnh
                </Tag>
              )}
            </div>
            <div className="text-[11px] text-[var(--muted)]">
              {formatDateTimeVi(item.createdAt)}
            </div>
          </div>
        );
      },
    },
    {
      title: "Khách hàng",
      key: "customer",
      width: 175,
      render: (_, item) => (
        <div className="space-y-0.5 text-xs">
          <div className="font-bold text-[var(--text)]">{item.customerName}</div>
          <a
            href={`tel:${item.customerPhone}`}
            className="inline-flex items-center gap-1 font-hud text-[11px] font-bold text-[var(--teal)] hover:underline"
          >
            <Phone className="h-3 w-3" /> {item.customerPhone}
          </a>
        </div>
      ),
    },
    {
      title: "Cấu hình & Đổi lên",
      key: "specs",
      width: 245,
      render: (_, item) => (
        <div className="space-y-1 text-[11px]">
          <div className="text-[var(--text)] line-clamp-2">
            {[item.cpu, item.ram, item.ssd, item.gpu].filter(Boolean).join(" • ") ||
              "Chưa rõ cấu hình"}
          </div>
          {item.targetTitle && (
            <div className="text-emerald-400 font-semibold truncate">
              Đổi lên: {item.targetTitle}
            </div>
          )}
        </div>
      ),
    },
    {
      title: "Khung giá dự kiến",
      key: "estimate",
      width: 185,
      sorter: (a, b) => a.estimatedMax - b.estimatedMax,
      render: (_, item) => (
        <div className="space-y-0.5">
          <div className="font-hud text-xs font-extrabold text-[var(--amber)] whitespace-nowrap">
            {formatVnd(item.estimatedMin)} – {formatVnd(item.estimatedMax)}
          </div>
          {item.adminNote && (
            <div className="text-[11px] text-[var(--teal)] line-clamp-1">
              {item.adminNote}
            </div>
          )}
        </div>
      ),
    },
    {
      title: "Trạng thái",
      key: "status",
      width: 155,
      render: (_, item) => (
        <Select
          size="small"
          value={item.status}
          onChange={(val) => handleUpdateTradeStatus(item.id, val)}
          className="!w-full"
          options={TRADE_STATUS_OPTIONS}
        />
      ),
    },
    {
      title: "Thao tác",
      key: "actions",
      width: 195,
      align: "right",
      render: (_, item) => (
        <div className="flex items-center justify-end gap-1.5 whitespace-nowrap">
          <button
            type="button"
            onClick={() => setDetailTrade(item)}
            className="inline-flex h-7 shrink-0 items-center gap-1 rounded-lg border border-cyan-400/45 bg-cyan-500/10 px-2 font-hud text-[11px] font-bold text-[var(--cyan)] hover:bg-cyan-500/20 cursor-pointer whitespace-nowrap"
          >
            <Eye className="h-3 w-3 shrink-0" /> Chi tiết
          </button>
          <button
            type="button"
            onClick={() => {
              setEditingTrade(item);
              setQuoteMin(item.estimatedMin);
              setQuoteMax(item.estimatedMax);
              setAdminNote(item.adminNote || "");
            }}
            className="inline-flex h-7 shrink-0 items-center gap-1 rounded-lg border border-amber-400/45 bg-amber-500/10 px-2 font-hud text-[11px] font-bold text-[var(--amber)] hover:bg-amber-500/20 cursor-pointer whitespace-nowrap"
          >
            <Edit3 className="h-3 w-3 shrink-0" /> Giá
          </button>
          <button
            type="button"
            onClick={() =>
              setDeleteTarget({
                kind: "tradein",
                id: item.id,
                title: `${item.deviceBrand} ${item.deviceModel}`,
              })
            }
            aria-label="Xóa yêu cầu"
            className="inline-flex items-center justify-center rounded-lg border border-red-500/40 bg-red-500/10 p-1.5 text-red-400 hover:bg-red-500/20 cursor-pointer"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      ),
    },
  ];

  const apptColumns: ColumnsType<AppointmentRow> = [
    {
      title: "STT",
      key: "stt",
      width: 24,
      align: "center",
      className: "admin-stt-col",
      render: (_, __, idx) => (
        <span className="font-hud text-xs font-semibold text-[var(--muted)]">
          {(apptPage - 1) * apptPageSize + idx + 1}
        </span>
      ),
    },
    {
      title: "Loại lịch & Thời gian",
      key: "type",
      width: 215,
      sorter: (a, b) => a.scheduledDate.localeCompare(b.scheduledDate),
      render: (_, appt) => (
        <div className="space-y-1">
          <Tag
            color={appt.type === "VIEW_LAPTOP" ? "cyan" : "gold"}
            className="!m-0 inline-flex items-center gap-1 text-[10px] font-bold"
          >
            {appt.type === "VIEW_LAPTOP" ? (
              <>
                <CalendarClock className="h-3 w-3" /> Xem máy tại shop
              </>
            ) : (
              <>
                <Wrench className="h-3 w-3" /> Vệ sinh / Nâng cấp
              </>
            )}
          </Tag>
          <div className="font-hud text-xs font-bold text-[var(--amber)]">
            {appt.timeSlot} — {appt.scheduledDate}
          </div>
        </div>
      ),
    },
    {
      title: "Khách hàng",
      key: "customer",
      width: 190,
      render: (_, appt) => (
        <div className="space-y-0.5 text-xs">
          <div className="font-bold text-[var(--text)]">{appt.customerName}</div>
          <a
            href={`tel:${appt.customerPhone}`}
            className="inline-flex items-center gap-1 font-hud text-[11px] font-bold text-[var(--teal)] hover:underline"
          >
            <Phone className="h-3 w-3" /> {appt.customerPhone}
          </a>
        </div>
      ),
    },
    {
      title: "Máy đặt xem & Ghi chú",
      key: "laptop",
      width: 280,
      render: (_, appt) => (
        <div className="space-y-1 text-xs">
          {appt.laptopTitle ? (
            <div className="font-semibold text-[var(--cyan)] line-clamp-1">
              {appt.laptopTitle}
            </div>
          ) : (
            <span className="text-[var(--muted)]">—</span>
          )}
          {appt.note && (
            <div className="text-[11px] text-[var(--muted)] line-clamp-2">
              {appt.note}
            </div>
          )}
        </div>
      ),
    },
    {
      title: "Trạng thái",
      key: "status",
      width: 160,
      render: (_, appt) => (
        <Select
          size="small"
          value={appt.status}
          onChange={(val) => handleUpdateApptStatus(appt.id, val)}
          className="!w-full"
          options={APPT_STATUS_OPTIONS}
        />
      ),
    },
    {
      title: "Thao tác",
      key: "actions",
      width: 85,
      align: "right",
      render: (_, appt) => (
        <button
          type="button"
          onClick={() =>
            setDeleteTarget({
              kind: "appointment",
              id: appt.id,
              title: `${appt.customerName} (${appt.scheduledDate})`,
            })
          }
          aria-label="Xóa lịch hẹn"
          className="inline-flex items-center justify-center rounded-lg border border-red-500/40 bg-red-500/10 p-1.5 text-red-400 hover:bg-red-500/20 cursor-pointer"
        >
          <Trash2 className="h-3.5 w-3.5" />
        </button>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      {/* Header switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setSubTab("tradein")}
            className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2 font-hud text-xs font-bold transition cursor-pointer ${
              subTab === "tradein"
                ? "border-[var(--amber)] bg-amber-500/15 text-[var(--amber)]"
                : "border-[var(--border)] bg-[var(--surface-2)] text-[var(--muted)] hover:text-[var(--text)]"
            }`}
          >
            <Repeat className="h-4 w-4" />
            Thu cũ đổi mới ({tradeIns.length})
          </button>
          <button
            type="button"
            onClick={() => setSubTab("appointments")}
            className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2 font-hud text-xs font-bold transition cursor-pointer ${
              subTab === "appointments"
                ? "border-cyan-400 bg-cyan-500/15 text-[var(--cyan)]"
                : "border-[var(--border)] bg-[var(--surface-2)] text-[var(--muted)] hover:text-[var(--text)]"
            }`}
          >
            <CalendarClock className="h-4 w-4" />
            Lịch hẹn xem máy &amp; sửa chữa ({appointments.length})
          </button>
        </div>

        <button
          type="button"
          onClick={fetchAll}
          disabled={loading}
          className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-400/45 bg-cyan-500/12 px-3 py-1.5 font-hud text-xs font-bold text-[var(--cyan)] hover:bg-cyan-500/20 disabled:cursor-not-allowed disabled:opacity-60 transition-colors cursor-pointer"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
          {loading ? "Đang tải..." : "Tải lại"}
        </button>
      </div>

      {subTab === "tradein" && (
        <div className="space-y-3">
          <div className="hud-frame rounded-xl p-3 grid grid-cols-1 sm:grid-cols-12 gap-2.5">
            <div className="sm:col-span-7">
              <Input
                value={tradeSearch}
                onChange={(e) => setTradeSearch(e.target.value)}
                prefix={<Search className="h-3.5 w-3.5 text-[var(--muted)]" />}
                placeholder="Tìm tên khách, SĐT, dòng máy cũ, CPU..."
                allowClear
              />
            </div>
            <div className="sm:col-span-5">
              <Select
                value={tradeStatusFilter}
                onChange={(val) => setTradeStatusFilter(val)}
                className="!w-full"
                options={[
                  { value: "ALL", label: "Trạng thái: Tất cả" },
                  ...TRADE_STATUS_OPTIONS,
                ]}
              />
            </div>
          </div>

          <BulkSelectionBar
            selectedCount={selectedTradeIds.length}
            itemLabel="yêu cầu thu cũ"
            onClear={() => setSelectedTradeIds([])}
            onBulkDelete={() => setBulkDeleteKind("tradein")}
            deleting={deleting}
          />

          <div className="hud-frame rounded-xl overflow-hidden p-2 sm:p-3">
            <Table<TradeInRow>
              rowKey="id"
              size="middle"
              loading={loading}
              columns={tradeColumns}
              dataSource={filteredTradeIns}
              rowSelection={{
                selectedRowKeys: selectedTradeIds,
                onChange: (keys) => setSelectedTradeIds(keys.map(String)),
              }}
              scroll={{ x: 1020 }}
              pagination={{
                current: tradePage,
                pageSize: tradePageSize,
                showSizeChanger: true,
                pageSizeOptions: ["10", "20", "50"],
                showTotal: (total, range) =>
                  `Hiển thị ${range[0]}–${range[1]} trong ${total} yêu cầu`,
                onChange: (page, size) => {
                  setTradePage(page);
                  if (size && size !== tradePageSize) {
                    setTradePageSize(size);
                    setTradePage(1);
                  }
                },
              }}
              locale={{
                emptyText:
                  tradeIns.length === 0
                    ? "Chưa có yêu cầu định giá thu cũ nào."
                    : "Không có yêu cầu thu cũ nào khớp bộ lọc.",
              }}
            />
          </div>
        </div>
      )}

      {subTab === "appointments" && (
        <div className="space-y-3">
          <div className="hud-frame rounded-xl p-3 grid grid-cols-1 sm:grid-cols-12 gap-2.5">
            <div className="sm:col-span-5">
              <Input
                value={apptSearch}
                onChange={(e) => setApptSearch(e.target.value)}
                prefix={<Search className="h-3.5 w-3.5 text-[var(--muted)]" />}
                placeholder="Tìm tên khách, SĐT, máy đặt xem..."
                allowClear
              />
            </div>
            <div className="sm:col-span-3">
              <Select
                value={apptTypeFilter}
                onChange={(val) => setApptTypeFilter(val)}
                className="!w-full"
                options={[
                  { value: "ALL", label: "Loại lịch: Tất cả" },
                  { value: "VIEW_LAPTOP", label: "Xem & Test máy" },
                  { value: "REPAIR_SERVICE", label: "Vệ sinh / Nâng cấp" },
                ]}
              />
            </div>
            <div className="sm:col-span-4">
              <Select
                value={apptStatusFilter}
                onChange={(val) => setApptStatusFilter(val)}
                className="!w-full"
                options={[
                  { value: "ALL", label: "Trạng thái: Tất cả" },
                  ...APPT_STATUS_OPTIONS,
                ]}
              />
            </div>
          </div>

          <BulkSelectionBar
            selectedCount={selectedApptIds.length}
            itemLabel="lịch hẹn"
            onClear={() => setSelectedApptIds([])}
            onBulkDelete={() => setBulkDeleteKind("appointment")}
            deleting={deleting}
          />

          <div className="hud-frame rounded-xl overflow-hidden p-2 sm:p-3">
            <Table<AppointmentRow>
              rowKey="id"
              size="middle"
              loading={loading}
              columns={apptColumns}
              dataSource={filteredAppointments}
              rowSelection={{
                selectedRowKeys: selectedApptIds,
                onChange: (keys) => setSelectedApptIds(keys.map(String)),
              }}
              scroll={{ x: 920 }}
              pagination={{
                current: apptPage,
                pageSize: apptPageSize,
                showSizeChanger: true,
                pageSizeOptions: ["10", "20", "50"],
                showTotal: (total, range) =>
                  `Hiển thị ${range[0]}–${range[1]} trong ${total} lịch hẹn`,
                onChange: (page, size) => {
                  setApptPage(page);
                  if (size && size !== apptPageSize) {
                    setApptPageSize(size);
                    setApptPage(1);
                  }
                },
              }}
              locale={{
                emptyText:
                  appointments.length === 0
                    ? "Chưa có lịch hẹn nào."
                    : "Không có lịch hẹn nào khớp bộ lọc.",
              }}
            />
          </div>
        </div>
      )}

      {/* Modal chi tiết thu cũ */}
      <Modal
        open={Boolean(detailTrade)}
        onCancel={() => setDetailTrade(null)}
        footer={null}
        width={720}
        title={
          detailTrade ? (
            <span className="font-hud text-sm font-bold text-[var(--cyan)]">
              Chi tiết thu cũ: {detailTrade.deviceBrand} —{" "}
              {detailTrade.deviceModel}
            </span>
          ) : null
        }
      >
        {detailTrade && (
          <div className="space-y-3 pt-2 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] p-3.5">
              <div className="space-y-1">
                <div>
                  <strong className="text-[var(--text)]">Khách:</strong>{" "}
                  {detailTrade.customerName} —{" "}
                  <a
                    href={`tel:${detailTrade.customerPhone}`}
                    className="font-bold text-[var(--teal)] underline"
                  >
                    {detailTrade.customerPhone}
                  </a>
                </div>
                <div>
                  <strong className="text-[var(--text)]">Cấu hình:</strong>{" "}
                  {[
                    detailTrade.cpu,
                    detailTrade.ram,
                    detailTrade.ssd,
                    detailTrade.gpu ? `GPU: ${detailTrade.gpu}` : "",
                  ]
                    .filter(Boolean)
                    .join(" • ")}
                </div>
                {(detailTrade.screenSize ||
                  detailTrade.screenResolution ||
                  detailTrade.screenRefreshRate ||
                  detailTrade.screenNote) && (
                  <div>
                    <strong className="text-[var(--text)]">Màn hình:</strong>{" "}
                    {[
                      detailTrade.screenSize,
                      detailTrade.screenResolution,
                      detailTrade.screenRefreshRate,
                      detailTrade.screenNote,
                    ]
                      .filter(Boolean)
                      .join(" • ")}
                  </div>
                )}
              </div>
              <div className="space-y-1">
                {detailTrade.batteryInfo && (
                  <div>
                    <strong className="text-[var(--text)]">Pin:</strong>{" "}
                    {detailTrade.batteryInfo}
                  </div>
                )}
                {(detailTrade.chargerType || detailTrade.chargerNote) && (
                  <div>
                    <strong className="text-[var(--text)]">Sạc:</strong>{" "}
                    {[
                      detailTrade.chargerType
                        ? CHARGER_TYPE_LABELS[detailTrade.chargerType] ||
                          detailTrade.chargerType
                        : "",
                      detailTrade.chargerNote,
                    ]
                      .filter(Boolean)
                      .join(" — ")}
                  </div>
                )}
                <div className="font-hud font-bold text-[var(--amber)]">
                  Khung giá: {formatVnd(detailTrade.estimatedMin)} –{" "}
                  {formatVnd(detailTrade.estimatedMax)}
                </div>
                {detailTrade.targetTitle && (
                  <div className="text-emerald-400 font-semibold">
                    Đổi lên: {detailTrade.targetTitle}
                  </div>
                )}
              </div>
            </div>

            {detailTrade.note && (
              <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-2)] p-3 text-[var(--cyan)]">
                Ghi chú khách: {detailTrade.note}
              </div>
            )}

            {(() => {
              const photos = parseJsonSafe<string[]>(detailTrade.imageUrls, []);
              if (photos.length === 0) return null;
              return (
                <div className="flex flex-wrap gap-2">
                  {photos.map((url, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() =>
                        setPreviewImg({
                          url,
                          title: `${detailTrade.deviceBrand} ${detailTrade.deviceModel} — Ảnh #${idx + 1}`,
                        })
                      }
                      className="block h-16 w-16 overflow-hidden rounded-lg border border-[var(--border)] cursor-zoom-in hover:border-cyan-400"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={url}
                        alt="Ảnh thu cũ"
                        className="h-full w-full object-cover"
                      />
                    </button>
                  ))}
                </div>
              );
            })()}
          </div>
        )}
      </Modal>

      {/* Modal cập nhật báo giá thu cũ */}
      <Modal
        open={Boolean(editingTrade)}
        onCancel={() => setEditingTrade(null)}
        onOk={handleSaveQuote}
        confirmLoading={savingQuote}
        okText="Lưu báo giá"
        cancelText="Đóng"
        title={
          <span className="font-hud text-sm font-bold text-[var(--amber)]">
            Cập nhật thẩm định giá thu cũ
          </span>
        }
      >
        <div className="space-y-3 py-2">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block font-hud text-xs text-[var(--muted)]">
                Giá thu tối thiểu (VNĐ)
              </label>
              <input
                type="number"
                value={quoteMin}
                onChange={(e) => setQuoteMin(Number(e.target.value))}
                className="w-full rounded-lg border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block font-hud text-xs text-[var(--muted)]">
                Giá thu tối đa (VNĐ)
              </label>
              <input
                type="number"
                value={quoteMax}
                onChange={(e) => setQuoteMax(Number(e.target.value))}
                className="w-full rounded-lg border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2 text-sm"
              />
            </div>
          </div>
          <div>
            <label className="mb-1 block font-hud text-xs text-[var(--muted)]">
              Ghi chú nội bộ / Thẩm định kỹ thuật
            </label>
            <textarea
              rows={3}
              value={adminNote}
              onChange={(e) => setAdminNote(e.target.value)}
              placeholder="Ví dụ: Đã gọi khách hẹn mang máy kiểm tra màn hình..."
              className="w-full rounded-lg border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2 text-sm"
            />
          </div>
        </div>
      </Modal>

      <section className="hud-frame hud-chamfer p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-hud text-sm sm:text-base font-bold text-[var(--amber)] flex items-center gap-2">
            <BellRing className="h-4 w-4 text-[var(--cyan)]" />
            Lịch sử đăng ký nhận thông báo giảm giá / hàng về ({stockAlerts.length})
          </h3>
        </div>
        <Table<StockAlertRow>
          rowKey="id"
          loading={loading}
          dataSource={stockAlerts}
          pagination={{ pageSize: 10 }}
          scroll={{ x: 720 }}
          columns={[
            {
              title: "Khách hàng",
              key: "customer",
              render: (_, r) => (
                <div className="text-xs">
                  <div className="font-bold text-[var(--text)]">
                    {r.customerName || "Khách"}
                  </div>
                  <a
                    href={`tel:${r.customerPhone}`}
                    className="text-[var(--cyan)] font-semibold hover:underline"
                  >
                    {r.customerPhone}
                  </a>
                </div>
              ),
            },
            {
              title: "Loại",
              dataIndex: "alertType",
              width: 150,
              render: (val: string) => (
                <Tag color={val === "PRICE_DROP" ? "gold" : "cyan"}>
                  {val === "PRICE_DROP" ? "Báo giảm giá" : "Báo hàng về"}
                </Tag>
              ),
            },
            {
              title: "Sản phẩm quan tâm",
              key: "laptop",
              render: (_, r) => (
                <div className="text-xs">
                  <div className="font-semibold text-[var(--text)]">{r.laptopTitle || "—"}</div>
                  {r.note && <div className="text-[11px] text-[var(--muted)]">{r.note}</div>}
                </div>
              ),
            },
            {
              title: "Thời gian",
              dataIndex: "createdAt",
              width: 150,
              render: (v: string) => (
                <span className="text-[11px] text-[var(--muted)]">{formatDateTimeVi(v)}</span>
              ),
            },
            {
              title: "Trạng thái",
              key: "status",
              width: 150,
              render: (_, r) => (
                <Select
                  size="small"
                  className="!w-full"
                  value={r.status}
                  onChange={async (val) => {
                    const res = await fetch("/api/stock-alerts", {
                      method: "PATCH",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({ id: r.id, status: val }),
                    });
                    if (res.ok) {
                      setStockAlerts((prev) =>
                        prev.map((x) => (x.id === r.id ? { ...x, status: val } : x))
                      );
                      notify("ok", "Đã cập nhật trạng thái thông báo!");
                    }
                  }}
                  options={[
                    { value: "OPEN", label: "Chờ báo khách" },
                    { value: "NOTIFIED", label: "Đã báo khách" },
                  ]}
                />
              ),
            },
            {
              title: "",
              key: "del",
              width: 60,
              align: "right",
              render: (_, r) => (
                <button
                  type="button"
                  aria-label="Xóa đăng ký"
                  onClick={async () => {
                    const res = await fetch(`/api/stock-alerts?id=${encodeURIComponent(r.id)}`, {
                      method: "DELETE",
                    });
                    if (res.ok) {
                      setStockAlerts((prev) => prev.filter((x) => x.id !== r.id));
                      notify("ok", "Đã xóa đăng ký");
                    }
                  }}
                  className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-red-500/40 bg-red-500/10 text-red-400 hover:bg-red-500/20 cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              ),
            },
          ]}
        />
      </section>

      <DeleteConfirmModal
        open={Boolean(deleteTarget)}
        title="Xác nhận xóa"
        description={`Bạn có chắc muốn xóa mục "${deleteTarget?.title || ""}" không?`}
        loading={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
      />

      <DeleteConfirmModal
        open={Boolean(bulkDeleteKind)}
        title={`Xóa ${
          bulkDeleteKind === "tradein"
            ? selectedTradeIds.length
            : selectedApptIds.length
        } mục đã chọn?`}
        description="Các bản ghi đã chọn sẽ bị xóa vĩnh viễn khỏi hệ thống."
        loading={deleting}
        onCancel={setBulkDeleteOpenNull}
        onConfirm={handleConfirmBulkDelete}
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

"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Input, Modal, Pagination, Select } from "antd";
import {
  CalendarClock,
  CheckCircle2,
  Edit3,
  ExternalLink,
  Phone,
  RefreshCw,
  Repeat,
  Search,
  Trash2,
  Wrench,
  X,
} from "lucide-react";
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

  // Filters & Pagination for Trade-in
  const [tradeSearch, setTradeSearch] = useState("");
  const [tradeStatusFilter, setTradeStatusFilter] = useState("ALL");
  const [tradePage, setTradePage] = useState(1);
  const [tradePageSize, setTradePageSize] = useState(10);

  // Filters & Pagination for Appointments
  const [apptSearch, setApptSearch] = useState("");
  const [apptTypeFilter, setApptTypeFilter] = useState("ALL");
  const [apptStatusFilter, setApptStatusFilter] = useState("ALL");
  const [apptPage, setApptPage] = useState(1);
  const [apptPageSize, setApptPageSize] = useState(10);

  const filteredTradeIns = useMemo(() => {
    const q = tradeSearch.trim().toLowerCase();
    return tradeIns.filter((item) => {
      if (tradeStatusFilter !== "ALL" && item.status !== tradeStatusFilter) return false;
      if (q) {
        const hay = `${item.customerName} ${item.customerPhone} ${item.deviceBrand} ${item.deviceModel} ${item.cpu} ${item.gpu || ""} ${item.targetTitle || ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [tradeIns, tradeSearch, tradeStatusFilter]);

  const safeTradePage = Math.min(
    tradePage,
    Math.max(1, Math.ceil(filteredTradeIns.length / tradePageSize))
  );
  const paginatedTradeIns = useMemo(() => {
    const start = (safeTradePage - 1) * tradePageSize;
    return filteredTradeIns.slice(start, start + tradePageSize);
  }, [filteredTradeIns, safeTradePage, tradePageSize]);

  const filteredAppointments = useMemo(() => {
    const q = apptSearch.trim().toLowerCase();
    return appointments.filter((a) => {
      if (apptTypeFilter !== "ALL" && a.type !== apptTypeFilter) return false;
      if (apptStatusFilter !== "ALL" && a.status !== apptStatusFilter) return false;
      if (q) {
        const hay = `${a.customerName} ${a.customerPhone} ${a.laptopTitle || ""} ${a.scheduledDate} ${a.note || ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [appointments, apptSearch, apptTypeFilter, apptStatusFilter]);

  const safeApptPage = Math.min(
    apptPage,
    Math.max(1, Math.ceil(filteredAppointments.length / apptPageSize))
  );
  const paginatedAppointments = useMemo(() => {
    const start = (safeApptPage - 1) * apptPageSize;
    return filteredAppointments.slice(start, start + apptPageSize);
  }, [filteredAppointments, safeApptPage, apptPageSize]);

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
  const [deleting, setDeleting] = useState(false);
  const [previewImg, setPreviewImg] = useState<{ url: string; title: string } | null>(null);

  const fetchAll = useCallback(async () => {
    setLoading(true);
    try {
      const [tRes, aRes] = await Promise.all([
        fetch("/api/trade-in", { cache: "no-store" }),
        fetch("/api/appointments", { cache: "no-store" }),
      ]);
      if (tRes.ok) {
        const d = await tRes.json();
        setTradeIns(Array.isArray(d.requests) ? d.requests : []);
      }
      if (aRes.ok) {
        const d = await aRes.json();
        setAppointments(Array.isArray(d.appointments) ? d.appointments : []);
      }
    } catch {
      notify("err", "Không thể tải dữ liệu Thu cũ & Lịch hẹn");
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  const handleUpdateTradeStatus = async (id: string, status: string) => {
    const res = await fetch(`/api/admin/trade-in/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      const data = await res.json();
      setTradeIns((prev) => prev.map((r) => (r.id === id ? data.request : r)));
      notify("ok", "Đã cập nhật trạng thái thu cũ.");
    } else {
      notify("err", "Cập nhật thất bại.");
    }
  };

  const handleSaveQuote = async () => {
    if (!editingTrade) return;
    setSavingQuote(true);
    try {
      const res = await fetch(`/api/admin/trade-in/${editingTrade.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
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
        notify("ok", "Đã lưu báo giá thu cũ!");
      } else {
        notify("err", "Lưu báo giá thất bại.");
      }
    } finally {
      setSavingQuote(false);
    }
  };

  const handleUpdateApptStatus = async (id: string, status: string) => {
    const res = await fetch(`/api/admin/appointments/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      const data = await res.json();
      setAppointments((prev) =>
        prev.map((a) => (a.id === id ? data.appointment : a))
      );
      notify("ok", "Đã cập nhật trạng thái lịch hẹn.");
    } else {
      notify("err", "Cập nhật lịch hẹn thất bại.");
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
      const res = await fetch(endpoint, { method: "DELETE" });
      if (res.ok) {
        if (deleteTarget.kind === "tradein") {
          setTradeIns((prev) => prev.filter((r) => r.id !== deleteTarget.id));
        } else {
          setAppointments((prev) => prev.filter((a) => a.id !== deleteTarget.id));
        }
        setDeleteTarget(null);
        notify("ok", "Đã xóa yêu cầu.");
      } else {
        notify("err", "Không thể xóa.");
      }
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setSubTab("tradein")}
            className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2 font-hud text-xs font-bold transition ${
              subTab === "tradein"
                ? "border-amber-400 bg-amber-500/15 text-[var(--amber)]"
                : "border-[var(--border)] bg-[var(--surface-2)] text-[var(--muted)] hover:text-[var(--text)]"
            }`}
          >
            <Repeat className="h-4 w-4" />
            Yêu cầu Thu cũ đổi mới ({tradeIns.length})
          </button>
          <button
            type="button"
            onClick={() => setSubTab("appointments")}
            className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2 font-hud text-xs font-bold transition ${
              subTab === "appointments"
                ? "border-cyan-400 bg-cyan-500/15 text-cyan-300"
                : "border-[var(--border)] bg-[var(--surface-2)] text-[var(--muted)] hover:text-[var(--text)]"
            }`}
          >
            <CalendarClock className="h-4 w-4" />
            Lịch hẹn xem máy & sửa chữa ({appointments.length})
          </button>
        </div>

        <button
          type="button"
          onClick={fetchAll}
          disabled={loading}
          className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-400/45 bg-cyan-500/12 px-3 py-1.5 font-hud text-xs font-bold text-[var(--cyan)] hover:bg-cyan-500/20 disabled:cursor-not-allowed disabled:opacity-60 transition-colors"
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
                onChange={(e) => {
                  setTradeSearch(e.target.value);
                  setTradePage(1);
                }}
                prefix={<Search className="h-3.5 w-3.5 text-[var(--muted)]" />}
                placeholder="Tìm tên khách, SĐT, dòng máy cũ, CPU..."
                allowClear
              />
            </div>
            <div className="sm:col-span-5">
              <Select
                value={tradeStatusFilter}
                onChange={(val) => {
                  setTradeStatusFilter(val);
                  setTradePage(1);
                }}
                className="!w-full"
                options={[
                  { value: "ALL", label: "Trạng thái: Tất cả" },
                  ...TRADE_STATUS_OPTIONS,
                ]}
              />
            </div>
          </div>

          {filteredTradeIns.length === 0 ? (
            <div className="hud-frame p-8 text-center text-sm text-[var(--muted)]">
              {loading
                ? "Đang tải..."
                : tradeIns.length === 0
                  ? "Chưa có yêu cầu định giá thu cũ nào."
                  : "Không có yêu cầu thu cũ nào khớp bộ lọc."}
            </div>
          ) : (
            <>
              {paginatedTradeIns.map((item) => {
              const photos = parseJsonSafe<string[]>(item.imageUrls, []);
              return (
                <div
                  key={item.id}
                  className="hud-frame p-4 sm:p-5 space-y-3 border-[var(--border)]"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)]/70 pb-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-hud text-sm font-bold text-[var(--text)]">
                          {item.deviceBrand} — {item.deviceModel}
                        </span>
                        {item.isFullbox && (
                          <span className="rounded-full border border-amber-400/50 bg-amber-500/15 px-2 py-0.5 font-hud text-[10px] font-bold text-[var(--amber)]">
                            FULLBOX
                          </span>
                        )}
                        {item.chargerType && (
                          <span
                            className={`rounded-full border px-2 py-0.5 font-hud text-[10px] font-bold ${
                              item.chargerType === "ORIGINAL"
                                ? "border-emerald-400/45 bg-emerald-500/15 text-emerald-300"
                                : item.chargerType === "REPLACEMENT"
                                ? "border-amber-400/45 bg-amber-500/15 text-[var(--amber)]"
                                : "border-red-400/45 bg-red-500/15 text-red-300"
                            }`}
                          >
                            {item.chargerType === "ORIGINAL"
                              ? "Sạc chính hãng"
                              : item.chargerType === "REPLACEMENT"
                              ? "Sạc lô"
                              : "Không sạc"}
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-[var(--muted)] mt-0.5">
                        Gửi lúc {formatDateTimeVi(item.createdAt)} • Ngoại hình:{" "}
                        <span className="font-semibold text-cyan-400">
                          {item.conditionGrade}
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <select
                        value={item.status}
                        onChange={(e) =>
                          handleUpdateTradeStatus(item.id, e.target.value)
                        }
                        className="rounded-lg border border-[var(--border)] bg-[var(--surface-2)] px-2.5 py-1.5 font-hud text-xs text-[var(--text)]"
                      >
                        {TRADE_STATUS_OPTIONS.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingTrade(item);
                          setQuoteMin(item.estimatedMin);
                          setQuoteMax(item.estimatedMax);
                          setAdminNote(item.adminNote || "");
                        }}
                        className="inline-flex items-center gap-1 rounded-lg border border-cyan-400/40 bg-cyan-500/10 px-2.5 py-1.5 font-hud text-xs text-cyan-300"
                      >
                        <Edit3 className="h-3.5 w-3.5" /> Báo giá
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
                        className="inline-flex items-center rounded-lg border border-red-500/40 bg-red-500/10 px-2 py-1.5 text-red-400 hover:bg-red-500/20"
                        aria-label="Xóa yêu cầu"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs sm:text-sm">
                    <div className="space-y-1">
                      <div>
                        <strong className="text-[var(--text)]">
                          {item.customerName}
                        </strong>{" "}
                        —{" "}
                        <a
                          href={`tel:${item.customerPhone}`}
                          className="inline-flex items-center gap-1 font-hud font-bold text-[var(--teal)] underline"
                        >
                          <Phone className="h-3 w-3" /> {item.customerPhone}
                        </a>
                      </div>
                      <div className="text-[var(--muted)]">
                        <strong className="text-[var(--text)]">Cấu hình:</strong>{" "}
                        {[
                          item.cpu || "Chưa rõ CPU",
                          item.ram || "Chưa rõ RAM",
                          item.ssd || "Chưa rõ SSD",
                          item.gpu ? `GPU: ${item.gpu}` : "",
                        ]
                          .filter(Boolean)
                          .join(" • ")}
                      </div>
                      {(item.screenSize ||
                        item.screenResolution ||
                        item.screenRefreshRate ||
                        item.screenNote) && (
                        <div className="text-[var(--muted)]">
                          <strong className="text-[var(--text)]">Màn hình:</strong>{" "}
                          {[
                            item.screenSize,
                            item.screenResolution,
                            item.screenRefreshRate,
                            item.screenNote,
                          ]
                            .filter(Boolean)
                            .join(" • ")}
                        </div>
                      )}
                      {item.batteryInfo && (
                        <div className="text-[var(--muted)]">
                          <strong className="text-[var(--text)]">Pin:</strong>{" "}
                          {item.batteryInfo}
                        </div>
                      )}
                      {(item.chargerType || item.chargerNote) && (
                        <div className="text-[var(--muted)]">
                          <strong className="text-[var(--text)]">Sạc:</strong>{" "}
                          {[
                            item.chargerType
                              ? CHARGER_TYPE_LABELS[item.chargerType] || item.chargerType
                              : "",
                            item.chargerNote,
                          ]
                            .filter(Boolean)
                            .join(" — ")}
                        </div>
                      )}
                      {item.targetTitle && (
                        <div className="text-emerald-300 font-medium">
                          ✨ Muốn đổi lên (Sẵn hàng): <strong>{item.targetTitle}</strong>
                        </div>
                      )}
                      {item.note && (
                        <div className="text-cyan-300">Ghi chú khách: {item.note}</div>
                      )}
                    </div>

                    <div className="space-y-1.5">
                      <div className="font-hud font-bold text-[var(--amber)]">
                        Khung giá dự kiến: {formatVnd(item.estimatedMin)} –{" "}
                        {formatVnd(item.estimatedMax)}
                      </div>
                      {item.adminNote && (
                        <div className="text-xs text-[var(--teal)]">
                          Ghi chú shop: {item.adminNote}
                        </div>
                      )}
                      {photos.length > 0 && (
                        <div className="flex flex-wrap gap-2 pt-1">
                          {photos.map((url, idx) => (
                            <button
                              key={idx}
                              type="button"
                              onClick={() =>
                                setPreviewImg({
                                  url,
                                  title: `${item.deviceBrand} ${item.deviceModel} — Ảnh #${idx + 1}`,
                                })
                              }
                              title="Bấm để xem ảnh lớn"
                              className="block h-14 w-14 overflow-hidden rounded-lg border border-[var(--border)] cursor-zoom-in hover:border-cyan-400 transition-colors"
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
                      )}
                    </div>
                  </div>
                </div>
              );
            })}

              <div className="hud-frame rounded-xl px-4 py-3 flex flex-col sm:flex-row items-center justify-between gap-3">
                <span className="font-hud text-xs text-[var(--muted)]">
                  Hiển thị{" "}
                  <strong className="text-[var(--text)]">
                    {(safeTradePage - 1) * tradePageSize + 1}–
                    {Math.min(safeTradePage * tradePageSize, filteredTradeIns.length)}
                  </strong>{" "}
                  trong{" "}
                  <strong className="text-[var(--amber)]">{filteredTradeIns.length}</strong>{" "}
                  yêu cầu
                </span>
                <Pagination
                  current={safeTradePage}
                  pageSize={tradePageSize}
                  total={filteredTradeIns.length}
                  showSizeChanger
                  pageSizeOptions={["10", "20", "50"]}
                  onChange={(page, size) => {
                    setTradePage(page);
                    if (size && size !== tradePageSize) {
                      setTradePageSize(size);
                      setTradePage(1);
                    }
                  }}
                />
              </div>
            </>
          )}
        </div>
      )}

      {subTab === "appointments" && (
        <div className="space-y-3">
          <div className="hud-frame rounded-xl p-3 grid grid-cols-1 sm:grid-cols-12 gap-2.5">
            <div className="sm:col-span-5">
              <Input
                value={apptSearch}
                onChange={(e) => {
                  setApptSearch(e.target.value);
                  setApptPage(1);
                }}
                prefix={<Search className="h-3.5 w-3.5 text-[var(--muted)]" />}
                placeholder="Tìm tên khách, SĐT, máy đặt xem..."
                allowClear
              />
            </div>
            <div className="sm:col-span-3">
              <Select
                value={apptTypeFilter}
                onChange={(val) => {
                  setApptTypeFilter(val);
                  setApptPage(1);
                }}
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
                onChange={(val) => {
                  setApptStatusFilter(val);
                  setApptPage(1);
                }}
                className="!w-full"
                options={[
                  { value: "ALL", label: "Trạng thái: Tất cả" },
                  ...APPT_STATUS_OPTIONS,
                ]}
              />
            </div>
          </div>

          {filteredAppointments.length === 0 ? (
            <div className="hud-frame p-8 text-center text-sm text-[var(--muted)]">
              {loading
                ? "Đang tải..."
                : appointments.length === 0
                  ? "Chưa có lịch hẹn nào."
                  : "Không có lịch hẹn nào khớp bộ lọc."}
            </div>
          ) : (
            <>
              {paginatedAppointments.map((appt) => (
              <div
                key={appt.id}
                className="hud-frame p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 font-hud text-[11px] font-bold ${
                        appt.type === "VIEW_LAPTOP"
                          ? "border-cyan-400/40 bg-cyan-500/10 text-cyan-300"
                          : "border-amber-400/40 bg-amber-500/10 text-[var(--amber)]"
                      }`}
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
                    </span>
                    <span className="font-hud text-xs font-bold text-[var(--amber)]">
                      {appt.timeSlot} — {appt.scheduledDate}
                    </span>
                  </div>

                  <div className="text-sm">
                    <strong className="text-[var(--text)]">
                      {appt.customerName}
                    </strong>{" "}
                    —{" "}
                    <a
                      href={`tel:${appt.customerPhone}`}
                      className="font-hud font-bold text-[var(--teal)] underline"
                    >
                      {appt.customerPhone}
                    </a>
                  </div>

                  {appt.laptopTitle && (
                    <div className="text-xs text-cyan-300">
                      Máy đặt xem: {appt.laptopTitle}
                    </div>
                  )}
                  {appt.note && (
                    <div className="text-xs text-[var(--muted)]">
                      Ghi chú: {appt.note}
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <select
                    value={appt.status}
                    onChange={(e) =>
                      handleUpdateApptStatus(appt.id, e.target.value)
                    }
                    className="rounded-lg border border-[var(--border)] bg-[var(--surface-2)] px-2.5 py-1.5 font-hud text-xs text-[var(--text)]"
                  >
                    {APPT_STATUS_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() =>
                      setDeleteTarget({
                        kind: "appointment",
                        id: appt.id,
                        title: `${appt.customerName} (${appt.scheduledDate})`,
                      })
                    }
                    className="inline-flex items-center rounded-lg border border-red-500/40 bg-red-500/10 px-2.5 py-1.5 text-red-400 hover:bg-red-500/20"
                    aria-label="Xóa lịch hẹn"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}

              <div className="hud-frame rounded-xl px-4 py-3 flex flex-col sm:flex-row items-center justify-between gap-3">
                <span className="font-hud text-xs text-[var(--muted)]">
                  Hiển thị{" "}
                  <strong className="text-[var(--text)]">
                    {(safeApptPage - 1) * apptPageSize + 1}–
                    {Math.min(safeApptPage * apptPageSize, filteredAppointments.length)}
                  </strong>{" "}
                  trong{" "}
                  <strong className="text-[var(--amber)]">{filteredAppointments.length}</strong>{" "}
                  lịch hẹn
                </span>
                <Pagination
                  current={safeApptPage}
                  pageSize={apptPageSize}
                  total={filteredAppointments.length}
                  showSizeChanger
                  pageSizeOptions={["10", "20", "50"]}
                  onChange={(page, size) => {
                    setApptPage(page);
                    if (size && size !== apptPageSize) {
                      setApptPageSize(size);
                      setApptPage(1);
                    }
                  }}
                />
              </div>
            </>
          )}
        </div>
      )}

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

      <DeleteConfirmModal
        open={Boolean(deleteTarget)}
        title="Xác nhận xóa"
        description={`Bạn có chắc muốn xóa mục "${deleteTarget?.title || ""}" không?`}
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

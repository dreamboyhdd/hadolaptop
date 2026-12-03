"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Modal } from "antd";
import {
  CalendarClock,
  CheckCircle2,
  Edit3,
  Phone,
  RefreshCw,
  Repeat,
  Trash2,
  Wrench,
} from "lucide-react";
import { DeleteConfirmModal } from "./DeleteConfirmModal";
import { formatDateTimeVi, formatVnd, parseJsonSafe } from "@/lib/format";

interface TradeInRow {
  id: string;
  customerName: string;
  customerPhone: string;
  deviceBrand: string;
  deviceModel: string;
  cpu: string;
  ram: string;
  ssd: string;
  conditionGrade: string;
  estimatedMin: number;
  estimatedMax: number;
  targetLaptopId: string | null;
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
          className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2 font-hud text-xs text-[var(--text)] hover:border-cyan-400"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
          Làm mới
        </button>
      </div>

      {subTab === "tradein" && (
        <div className="space-y-3">
          {tradeIns.length === 0 ? (
            <div className="hud-frame p-8 text-center text-sm text-[var(--muted)]">
              {loading ? "Đang tải..." : "Chưa có yêu cầu định giá thu cũ nào."}
            </div>
          ) : (
            tradeIns.map((item) => {
              const photos = parseJsonSafe<string[]>(item.imageUrls, []);
              return (
                <div
                  key={item.id}
                  className="hud-frame p-4 sm:p-5 space-y-3 border-[var(--border)]"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)]/70 pb-3">
                    <div>
                      <div className="font-hud text-sm font-bold text-[var(--text)]">
                        {item.deviceBrand} — {item.deviceModel}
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
                        Cấu hình: {item.cpu || "Chưa rõ CPU"} •{" "}
                        {item.ram || "Chưa rõ RAM"} • {item.ssd || "Chưa rõ SSD"}
                      </div>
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
                            <a
                              key={idx}
                              href={url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="block h-14 w-14 overflow-hidden rounded-lg border border-[var(--border)]"
                            >
                              <img
                                src={url}
                                alt="Ảnh thu cũ"
                                className="h-full w-full object-cover"
                              />
                            </a>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {subTab === "appointments" && (
        <div className="space-y-3">
          {appointments.length === 0 ? (
            <div className="hud-frame p-8 text-center text-sm text-[var(--muted)]">
              {loading ? "Đang tải..." : "Chưa có lịch hẹn nào."}
            </div>
          ) : (
            appointments.map((appt) => (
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
            ))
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
    </div>
  );
}

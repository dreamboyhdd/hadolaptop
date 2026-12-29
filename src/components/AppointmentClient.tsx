"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  CalendarClock,
  CheckCircle2,
  Laptop,
  Loader2,
  MapPin,
  Phone,
  Send,
  Wrench,
} from "lucide-react";
import { toast } from "sonner";
import { Select } from "antd";
import { useStore } from "./StoreProvider";
import { TurnstileWidget, useTurnstileEnabled } from "./TurnstileWidget";
import {
  AppointmentDatePicker,
  formatAppointmentDateVi,
  getTodayLocalDateStr,
} from "./AppointmentDatePicker";
import { formatVnd } from "@/lib/format";

interface AppointmentLaptopOption {
  id: string;
  title: string;
  price: number;
  brand?: string;
  cpu?: string;
  ram?: string;
  ssd?: string;
  gpu?: string;
  coverImageUrl?: string | null;
}

interface AppointmentClientProps {
  laptops: AppointmentLaptopOption[];
  initialLaptopId?: string;
  storeAddress: string;
  storePhone: string;
  workingHours: string;
}

const TIME_SLOTS = [
  "09:00 - 10:30",
  "10:30 - 12:00",
  "13:30 - 15:00",
  "15:00 - 17:00",
  "17:00 - 19:00",
  "19:00 - 20:30",
];

export function AppointmentClient({
  laptops,
  initialLaptopId = "",
  storeAddress,
  storePhone,
  workingHours,
}: AppointmentClientProps) {
  const { user } = useStore();
  const todayStr = getTodayLocalDateStr();

  const [type, setType] = useState<"VIEW_LAPTOP" | "REPAIR_SERVICE">(
    "VIEW_LAPTOP"
  );
  const [customerName, setCustomerName] = useState(user?.name || "");
  const [customerPhone, setCustomerPhone] = useState(user?.phone || "");
  const [scheduledDate, setScheduledDate] = useState(todayStr);
  const [timeSlot, setTimeSlot] = useState(TIME_SLOTS[1]);
  const [laptopId, setLaptopId] = useState(initialLaptopId);
  const [note, setNote] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const turnstileEnabled = useTurnstileEnabled();
  const [turnstileToken, setTurnstileToken] = useState("");
  const [turnstileReset, setTurnstileReset] = useState(0);
  const [created, setCreated] = useState<{
    scheduledDate: string;
    timeSlot: string;
    laptopTitle: string;
    type: string;
  } | null>(null);

  useEffect(() => {
    if (!user) return;
    setCustomerName((prev) => prev || user.name || "");
    setCustomerPhone((prev) => prev || user.phone || "");
  }, [user]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!scheduledDate) {
      toast.error("Vui lòng chọn ngày hẹn.");
      return;
    }
    if (turnstileEnabled && !turnstileToken) {
      toast.error("Vui lòng hoàn tất xác minh bảo mật trước khi đặt lịch.");
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch("/api/appointments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type,
          customerName,
          customerPhone,
          scheduledDate,
          timeSlot,
          laptopId: type === "VIEW_LAPTOP" ? laptopId : "",
          note,
          turnstileToken,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Đặt lịch thất bại.");
        return;
      }
      setCreated(data.appointment);
      toast.success("Đặt lịch hẹn thành công! Shop đã nhận thông báo.");
    } catch {
      toast.error("Lỗi kết nối máy chủ.");
    } finally {
      setSubmitting(false);
      setTurnstileReset((v) => v + 1);
    }
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:py-10 space-y-6">
      <div className="space-y-2">
        <div className="inline-flex items-center gap-2 rounded-full border border-cyan-400/45 bg-cyan-500/12 px-3 py-1 font-hud text-xs font-bold text-[var(--cyan)]">
          <CalendarClock className="h-3.5 w-3.5" />
          ĐẶT LỊCH GHÉ SHOP CHUẨN BỊ SẴN MÁY
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-[var(--text)]">
          Đặt Lịch Xem Máy / Vệ Sinh & Nâng Cấp
        </h1>
        <p className="text-xs sm:text-sm text-[var(--muted)]">
          Hẹn trước khung giờ để shop sạc đầy pin, vệ sinh sạch sẽ và chuẩn bị
          sẵn máy cho bạn test trực tiếp tại {storeAddress}.
        </p>
      </div>

      {created ? (
        <div className="hud-frame hud-chamfer p-6 sm:p-8 text-center space-y-4">
          <CheckCircle2 className="mx-auto h-12 w-12 text-[var(--teal)]" />
          <h2 className="font-hud text-xl font-bold text-[var(--amber)]">
            Đã xác nhận lịch hẹn của bạn!
          </h2>
          <p className="text-sm text-[var(--text)]">
            Khung giờ: <strong>{created.timeSlot}</strong> ngày{" "}
            <strong>{formatAppointmentDateVi(created.scheduledDate)}</strong>
            {created.laptopTitle ? ` • Máy: ${created.laptopTitle}` : ""}
          </p>
          <p className="text-xs text-[var(--muted)]">
            Địa chỉ: {storeAddress} ({workingHours}) • Hotline: {storePhone}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
            {user && (
              <Link
                href="/tai-khoan?tab=appointments"
                className="hud-btn-gold hud-chamfer-sm inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold"
              >
                <CalendarClock className="h-4 w-4" /> Quản lý lịch hẹn của tôi →
              </Link>
            )}
            <button
              type="button"
              onClick={() => setCreated(null)}
              className="rounded-xl border border-cyan-400/40 px-4 py-2 text-xs font-bold text-[var(--cyan)]"
            >
              Đặt thêm lịch hẹn khác
            </button>
          </div>
        </div>
      ) : (
        <form
          onSubmit={handleSubmit}
          className="hud-frame hud-chamfer p-5 sm:p-7 space-y-5"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setType("VIEW_LAPTOP")}
              className={`flex items-start gap-3 rounded-xl p-3.5 text-left ${
                type === "VIEW_LAPTOP"
                  ? "liquid-glass-pill-active text-[var(--text)]"
                  : "liquid-glass-pill text-[var(--muted)]"
              }`}
            >
              <Laptop className="h-5 w-5 shrink-0 text-[var(--cyan)] mt-0.5" />
              <div>
                <div className="font-hud text-xs font-bold">
                  Xem & Test Laptop tại Shop
                </div>
                <div className="mt-0.5 text-[11px] opacity-80">
                  Shop giữ máy, sạc đầy pin & chuẩn bị phần mềm test sẵn
                </div>
              </div>
            </button>
            <button
              type="button"
              onClick={() => setType("REPAIR_SERVICE")}
              className={`flex items-start gap-3 rounded-xl p-3.5 text-left ${
                type === "REPAIR_SERVICE"
                  ? "liquid-glass-pill-gold text-[var(--text)]"
                  : "liquid-glass-pill text-[var(--muted)]"
              }`}
            >
              <Wrench className="h-5 w-5 shrink-0 text-[var(--amber)] mt-0.5" />
              <div>
                <div className="font-hud text-xs font-bold">
                  Vệ sinh / Tra keo / Cài Win / Nâng cấp RAM-SSD
                </div>
                <div className="mt-0.5 text-[11px] opacity-80">
                  Làm lấy liền trong 30 phút, theo dõi trực tiếp
                </div>
              </div>
            </button>
          </div>

          {type === "VIEW_LAPTOP" && (
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <label className="block font-hud text-xs text-[var(--muted)]">
                  Chọn mẫu laptop tại shop muốn xem trước (Chỉ hiện máy còn hàng)
                </label>
                <span className="rounded-full border border-emerald-400/40 bg-emerald-500/12 px-2 py-0.5 font-hud text-[10px] font-bold text-emerald-300">
                  {laptops.length} máy sẵn kho
                </span>
              </div>
              <Select
                showSearch
                allowClear
                listHeight={360}
                value={laptopId || undefined}
                onChange={(val) => setLaptopId(val || "")}
                optionFilterProp="searchLabel"
                placeholder="-- Tư vấn chọn trực tiếp tại cửa hàng / Gõ tìm mẫu máy --"
                className="!w-full"
                options={laptops.map((t) => {
                  const specShort = [t.cpu, t.ram, t.ssd, t.gpu]
                    .filter(Boolean)
                    .map((s) => (s || "").split("(")[0].trim())
                    .filter(Boolean)
                    .join(" • ");
                  return {
                    value: t.id,
                    searchLabel: `${t.title} ${t.brand || ""} ${specShort} ${t.price}`,
                    label: `${t.title} — ${formatVnd(t.price)}`,
                    laptop: t,
                    specShort,
                  };
                })}
                labelRender={(item) => {
                  const t = laptops.find((x) => x.id === item.value);
                  if (!t) return item.label;
                  return (
                    <div className="flex items-center justify-between gap-2 min-w-0">
                      <div className="flex items-center gap-2 min-w-0">
                        {t.coverImageUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={t.coverImageUrl}
                            alt={t.title}
                            className="h-5 w-7 shrink-0 rounded object-cover border border-[var(--border)]"
                          />
                        ) : (
                          <Laptop className="h-4 w-4 shrink-0 text-[var(--cyan)]" />
                        )}
                        <span className="truncate text-xs font-semibold text-[var(--text)]">
                          {t.title}
                        </span>
                      </div>
                      <span className="shrink-0 font-hud text-xs font-extrabold text-[var(--amber)] whitespace-nowrap">
                        {formatVnd(t.price)}
                      </span>
                    </div>
                  );
                }}
                optionRender={(option) => {
                  const data = option.data as {
                    laptop: AppointmentLaptopOption;
                    specShort: string;
                  };
                  const t = data.laptop;
                  return (
                    <div className="flex items-center justify-between gap-3 py-1">
                      <div className="flex items-center gap-2.5 min-w-0 flex-1">
                        <div className="h-10 w-14 shrink-0 overflow-hidden rounded-md border border-[var(--border)] bg-[var(--surface-2)] flex items-center justify-center">
                          {t.coverImageUrl ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={t.coverImageUrl}
                              alt={t.title}
                              loading="lazy"
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <Laptop className="h-5 w-5 text-[var(--muted)]" />
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="truncate text-xs font-bold text-[var(--text)]">
                            {t.title}
                          </div>
                          {data.specShort && (
                            <div className="truncate text-[11px] text-[var(--muted)]">
                              {data.specShort}
                            </div>
                          )}
                        </div>
                      </div>
                      <div className="shrink-0 text-right">
                        <div className="font-hud text-xs font-extrabold text-[var(--amber)] whitespace-nowrap">
                          {formatVnd(t.price)}
                        </div>
                        <div className="text-[10px] font-semibold text-[var(--teal)]">
                          Sẵn hàng
                        </div>
                      </div>
                    </div>
                  );
                }}
              />
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="mb-1.5 block font-hud text-xs text-[var(--muted)]">
                Ngày hẹn *
              </label>
              <AppointmentDatePicker
                value={scheduledDate}
                onChange={setScheduledDate}
              />
            </div>
            <div>
              <label className="mb-1.5 block font-hud text-xs text-[var(--muted)]">
                Khung giờ dự kiến *
              </label>
              <div className="grid grid-cols-2 gap-2">
                {TIME_SLOTS.map((slot) => (
                  <button
                    key={slot}
                    type="button"
                    onClick={() => setTimeSlot(slot)}
                    className={`min-h-[42px] rounded-xl font-hud text-[11px] ${
                      timeSlot === slot
                        ? "liquid-glass-pill-gold font-bold"
                        : "liquid-glass-pill text-[var(--muted)] hover:text-[var(--text)]"
                    }`}
                  >
                    {slot}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="mb-1.5 block font-hud text-xs text-[var(--muted)]">
                Họ và tên *
              </label>
              <input
                type="text"
                required
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="Nguyễn Văn A"
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-3.5 py-2.5 text-xs text-[var(--text)] outline-none focus:border-cyan-400"
              />
            </div>
            <div>
              <label className="mb-1.5 block font-hud text-xs text-[var(--muted)]">
                Số điện thoại / Zalo *
              </label>
              <input
                type="tel"
                required
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                placeholder="09xx xxx xxx"
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-3.5 py-2.5 text-xs text-[var(--text)] outline-none focus:border-cyan-400"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block font-hud text-xs text-[var(--muted)]">
              Yêu cầu chuẩn bị trước (nếu có)
            </label>
            <textarea
              rows={2}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Ví dụ: Chuẩn bị thêm 1 máy so sánh, hoặc cài sẵn AutoCAD để test..."
              className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-3.5 py-2 text-xs text-[var(--text)] outline-none focus:border-cyan-400"
            />
          </div>

          <TurnstileWidget
            action="appointment"
            onTokenChange={setTurnstileToken}
            resetSignal={turnstileReset}
          />

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[var(--border)]">
            <div className="text-xs text-[var(--muted)] space-y-0.5">
              <div className="flex items-center gap-1.5">
                <MapPin className="h-3.5 w-3.5 text-[var(--cyan)]" />
                {storeAddress}
              </div>
              <div className="flex items-center gap-1.5">
                <Phone className="h-3.5 w-3.5 text-[var(--amber)]" />
                Hotline: {storePhone} ({workingHours})
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting || (turnstileEnabled && !turnstileToken)}
              className="hud-btn-gold hud-chamfer-sm inline-flex items-center gap-2 px-6 py-3 text-sm font-extrabold disabled:opacity-50"
            >
              {submitting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Send className="h-4 w-4" />
              )}
              Xác nhận đặt lịch
            </button>
          </div>
        </form>
      )}
    </div>
  );
}

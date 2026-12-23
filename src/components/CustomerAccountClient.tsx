"use client";

import React, { useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Input, Modal } from "antd";
import { toast } from "sonner";
import { motion } from "framer-motion";
import {
  AppointmentDatePicker,
  formatAppointmentDateVi,
} from "./AppointmentDatePicker";
import {
  ArrowLeft,
  CalendarClock,
  Camera,
  CheckCircle2,
  CreditCard,
  Edit3,
  Heart,
  KeyRound,
  Laptop,
  Loader2,
  Lock,
  LogOut,
  Mail,
  MapPin,
  Package,
  Phone,
  Plus,
  Save,
  Search,
  ShieldCheck,
  ShoppingBag,
  Trash2,
  Truck,
  User,
  Wallet,
  Wrench,
  XCircle,
} from "lucide-react";
import { formatDateTimeVi, formatVnd } from "@/lib/format";
import { useStore } from "./StoreProvider";
import { RhfInput, RhfPassword, RhfTextArea } from "./FormFields";
import { WishlistGridClient } from "./WishlistGridClient";

interface CustomerOrderRow {
  id: string;
  orderCode: string;
  deliveryMethod: string;
  shippingAddress: string;
  paymentMethod: string;
  totalAmount: number;
  status: string;
  createdAt: Date | string;
  items: Array<{
    id: string;
    titleSnapshot: string;
    slugSnapshot: string;
    priceSnapshot: number;
    quantity: number;
  }>;
}

interface CustomerAppointmentRow {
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
  createdAt: Date | string;
}

interface CustomerAccountClientProps {
  initialUser: {
    id: string;
    name: string;
    email: string;
    phone: string | null;
    avatarUrl: string | null;
    defaultAddress: string;
    hasPassword: boolean;
    googleLinked: boolean;
  };
  initialOrders: CustomerOrderRow[];
  initialAppointments?: CustomerAppointmentRow[];
  initialTab?: AccountTab;
  storePhone: string;
}

type AccountTab = "orders" | "appointments" | "wishlist" | "profile" | "security";

const TIME_SLOTS = [
  "09:00 - 10:30",
  "10:30 - 12:00",
  "13:30 - 15:00",
  "15:00 - 17:00",
  "17:00 - 19:00",
  "19:00 - 20:30",
];

const APPT_STATUS_LABELS: Record<string, { label: string; cls: string }> = {
  PENDING: {
    label: "Chờ xác nhận",
    cls: "border-[var(--amber)]/50 bg-[var(--amber)]/15 text-[var(--amber)]",
  },
  CONFIRMED: {
    label: "Shop đã xác nhận",
    cls: "border-cyan-400/50 bg-cyan-500/15 text-cyan-400",
  },
  COMPLETED: {
    label: "Đã hoàn thành",
    cls: "border-[var(--teal)]/50 bg-[var(--teal)]/15 text-[var(--teal)]",
  },
  CANCELLED: {
    label: "Đã hủy",
    cls: "border-[var(--red)]/50 bg-[var(--red)]/10 text-[var(--red)]",
  },
};

const ORDER_STATUS_LABELS: Record<string, { label: string; cls: string }> = {
  NEW: {
    label: "Mới tiếp nhận",
    cls: "border-[var(--amber)]/50 bg-[var(--amber)]/15 text-[var(--amber)]",
  },
  CONFIRMED: {
    label: "Đã xác nhận",
    cls: "border-cyan-400/50 bg-cyan-500/15 text-cyan-400",
  },
  SHIPPING: {
    label: "Đang giao",
    cls: "border-purple-400/50 bg-purple-500/15 text-purple-400",
  },
  COMPLETED: {
    label: "Hoàn thành",
    cls: "border-[var(--teal)]/50 bg-[var(--teal)]/15 text-[var(--teal)]",
  },
  CANCELLED: {
    label: "Đã hủy",
    cls: "border-[var(--red)]/50 bg-[var(--red)]/10 text-[var(--red)]",
  },
};

const DELIVERY_METHOD_LABELS: Record<string, string> = {
  DELIVERY: "Giao tận nơi (COD toàn quốc)",
  FREE_CITY_20KM: "Giao miễn phí nội thành (≤20km)",
  SHOP_PICKUP: "Nhận tại cửa hàng",
  PICKUP: "Nhận tại cửa hàng",
};

const PAYMENT_METHOD_LABELS: Record<string, string> = {
  COD: "Thanh toán khi nhận (COD)",
  BANK_TRANSFER: "Chuyển khoản ngân hàng",
  STORE_CASH: "Thanh toán tại cửa hàng",
};

const profileSchema = z.object({
  name: z.string().trim().min(2, "Họ tên tối thiểu 2 ký tự").max(100),
  phone: z.string().trim(),
  defaultAddress: z.string().trim().max(300, "Địa chỉ tối đa 300 ký tự"),
});

type ProfileFormValues = z.infer<typeof profileSchema>;

const createPasswordSchema = (requireCurrent: boolean) =>
  z
    .object({
      currentPassword: z.string(),
      newPassword: z.string().min(6, "Mật khẩu mới tối thiểu 6 ký tự"),
      confirmPassword: z.string().min(6, "Vui lòng xác nhận mật khẩu mới"),
    })
    .superRefine((vals, ctx) => {
      if (requireCurrent && !vals.currentPassword.trim()) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Vui lòng nhập mật khẩu hiện tại",
          path: ["currentPassword"],
        });
      }
      if (vals.newPassword !== vals.confirmPassword) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Mật khẩu xác nhận không khớp",
          path: ["confirmPassword"],
        });
      }
    });

type PasswordFormValues = {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
};

export function CustomerAccountClient({
  initialUser,
  initialOrders,
  initialAppointments = [],
  initialTab = "orders",
  storePhone,
}: CustomerAccountClientProps) {
  const router = useRouter();
  const { refreshUser, totalItems, wishlistIds } = useStore();

  const [activeTab, setActiveTab] = useState<AccountTab>(initialTab);
  const [appointments, setAppointments] =
    useState<CustomerAppointmentRow[]>(initialAppointments);
  const [apptFilter, setApptFilter] = useState<string>("ALL");
  const [rescheduleTarget, setRescheduleTarget] =
    useState<CustomerAppointmentRow | null>(null);
  const [editDate, setEditDate] = useState("");
  const [editTimeSlot, setEditTimeSlot] = useState(TIME_SLOTS[1]);
  const [editNote, setEditNote] = useState("");
  const [savingAppt, setSavingAppt] = useState(false);
  const [cancelTarget, setCancelTarget] =
    useState<CustomerAppointmentRow | null>(null);
  const [cancellingAppt, setCancellingAppt] = useState(false);
  const [hasPassword, setHasPassword] = useState(initialUser.hasPassword);
  const [displayName, setDisplayName] = useState(initialUser.name);
  const [displayPhone, setDisplayPhone] = useState(initialUser.phone || "");
  const [avatarUrl, setAvatarUrl] = useState<string | null>(initialUser.avatarUrl);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const avatarInputRef = useRef<HTMLInputElement | null>(null);
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [orderSearch, setOrderSearch] = useState<string>("");

  const profileForm = useForm<ProfileFormValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      name: initialUser.name,
      phone: initialUser.phone || "",
      defaultAddress: initialUser.defaultAddress || "",
    },
  });

  const passwordSchema = useMemo(
    () => createPasswordSchema(hasPassword),
    [hasPassword]
  );

  const passwordForm = useForm<PasswordFormValues>({
    resolver: zodResolver(passwordSchema),
    defaultValues: {
      currentPassword: "",
      newPassword: "",
      confirmPassword: "",
    },
  });

  const stats = useMemo(() => {
    const total = initialOrders.length;
    const processing = initialOrders.filter((o) =>
      ["NEW", "CONFIRMED", "SHIPPING"].includes(o.status)
    ).length;
    const completed = initialOrders.filter(
      (o) => o.status === "COMPLETED"
    ).length;
    const totalSpent = initialOrders
      .filter((o) => o.status !== "CANCELLED")
      .reduce((sum, o) => sum + o.totalAmount, 0);

    return { total, processing, completed, totalSpent };
  }, [initialOrders]);

  const statusCounts = useMemo(() => {
    const counts: Record<string, number> = { ALL: initialOrders.length };
    for (const o of initialOrders) {
      counts[o.status] = (counts[o.status] || 0) + 1;
    }
    return counts;
  }, [initialOrders]);

  const filteredOrders = useMemo(() => {
    const q = orderSearch.trim().toLowerCase();
    return initialOrders.filter((order) => {
      if (statusFilter !== "ALL" && order.status !== statusFilter) {
        return false;
      }
      if (!q) return true;
      const matchCode = order.orderCode.toLowerCase().includes(q);
      const matchItem = order.items.some((item) =>
        item.titleSnapshot.toLowerCase().includes(q)
      );
      return matchCode || matchItem;
    });
  }, [initialOrders, statusFilter, orderSearch]);

  const handleAvatarFileChange = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setUploadingAvatar(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/auth/avatar", {
        method: "POST",
        body: fd,
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        toast.error(data?.error || "Cập nhật ảnh đại diện thất bại.");
        return;
      }
      setAvatarUrl(data.avatarUrl || null);
      await refreshUser();
      toast.success("Đã cập nhật ảnh đại diện!");
    } catch {
      toast.error("Lỗi kết nối khi tải ảnh đại diện.");
    } finally {
      setUploadingAvatar(false);
    }
  };

  const handleRemoveAvatar = async () => {
    if (!avatarUrl || uploadingAvatar) return;
    setUploadingAvatar(true);
    try {
      const res = await fetch("/api/auth/avatar", { method: "DELETE" });
      if (!res.ok) {
        toast.error("Không thể xóa ảnh đại diện.");
        return;
      }
      setAvatarUrl(null);
      await refreshUser();
      toast.success("Đã gỡ ảnh đại diện.");
    } catch {
      toast.error("Lỗi kết nối.");
    } finally {
      setUploadingAvatar(false);
    }
  };

  const handleSaveProfile = profileForm.handleSubmit(async (values) => {
    try {
      const res = await fetch("/api/auth/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Cập nhật thông tin thất bại.");
        return;
      }
      setDisplayName(values.name.trim());
      setDisplayPhone(values.phone.trim());
      await refreshUser();
      toast.success("Đã lưu thông tin nhận hàng.");
    } catch {
      toast.error("Lỗi kết nối máy chủ.");
    }
  });

  const handleChangePassword = passwordForm.handleSubmit(async (values) => {
    try {
      const res = await fetch("/api/auth/change-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          currentPassword: values.currentPassword,
          newPassword: values.newPassword,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Đổi mật khẩu thất bại.");
        return;
      }
      setHasPassword(true);
      passwordForm.reset({
        currentPassword: "",
        newPassword: "",
        confirmPassword: "",
      });
      toast.success(data.message || "Đã cập nhật mật khẩu thành công.");
    } catch {
      toast.error("Lỗi kết nối máy chủ.");
    }
  });

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    await refreshUser();
    toast.success("Đã đăng xuất tài khoản.");
    router.push("/");
    router.refresh();
  };

  const initials = (displayName || initialUser.email || "TB")
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || "")
    .join("");

  const filteredAppointments = useMemo(() => {
    if (apptFilter === "ALL") return appointments;
    return appointments.filter((a) => a.status === apptFilter);
  }, [appointments, apptFilter]);

  const handleOpenReschedule = (appt: CustomerAppointmentRow) => {
    setRescheduleTarget(appt);
    setEditDate(appt.scheduledDate);
    setEditTimeSlot(appt.timeSlot || TIME_SLOTS[0]);
    setEditNote(appt.note || "");
  };

  const handleSaveReschedule = async () => {
    if (!rescheduleTarget) return;
    if (!editDate || !editTimeSlot) {
      toast.error("Vui lòng chọn ngày và khung giờ hẹn.");
      return;
    }
    setSavingAppt(true);
    try {
      const res = await fetch("/api/appointments/mine", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: rescheduleTarget.id,
          action: "reschedule",
          scheduledDate: editDate,
          timeSlot: editTimeSlot,
          note: editNote,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Không thể đổi lịch hẹn.");
        return;
      }
      setAppointments((prev) =>
        prev.map((a) => (a.id === rescheduleTarget.id ? data.appointment : a))
      );
      setRescheduleTarget(null);
      toast.success("Đã cập nhật lịch hẹn mới và báo lại cho shop!");
    } catch {
      toast.error("Lỗi kết nối khi đổi lịch hẹn.");
    } finally {
      setSavingAppt(false);
    }
  };

  const handleConfirmCancelAppt = async () => {
    if (!cancelTarget) return;
    setCancellingAppt(true);
    try {
      const res = await fetch("/api/appointments/mine", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: cancelTarget.id,
          action: "cancel",
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Không thể hủy lịch hẹn.");
        return;
      }
      setAppointments((prev) =>
        prev.map((a) => (a.id === cancelTarget.id ? data.appointment : a))
      );
      setCancelTarget(null);
      toast.success("Đã hủy lịch hẹn.");
    } catch {
      toast.error("Lỗi kết nối khi hủy lịch hẹn.");
    } finally {
      setCancellingAppt(false);
    }
  };

  const tabs: Array<{
    id: AccountTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: number;
  }> = [
    {
      id: "orders",
      label: "Đơn hàng của tôi",
      icon: ShoppingBag,
      badge: initialOrders.length,
    },
    {
      id: "appointments",
      label: "Lịch hẹn của tôi",
      icon: CalendarClock,
      badge: appointments.length,
    },
    {
      id: "wishlist",
      label: "Yêu thích",
      icon: Heart,
      badge: wishlistIds.length,
    },
    { id: "profile", label: "Thông tin nhận hàng", icon: MapPin },
    { id: "security", label: "Bảo mật & Mật khẩu", icon: ShieldCheck },
  ];

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:py-10 space-y-6">
      {/* Hero Banner */}
      <motion.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
        className="cyber-hologram-card hud-chamfer relative overflow-hidden p-5 sm:p-7"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-12 -top-12 h-44 w-44 rounded-full bg-[var(--amber)]/10 blur-2xl"
        />

        <div className="relative flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-col sm:flex-row sm:items-center gap-4">
            <div className="relative shrink-0 self-start sm:self-center">
              <input
                ref={avatarInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                className="hidden"
                onChange={handleAvatarFileChange}
              />
              <button
                type="button"
                disabled={uploadingAvatar}
                onClick={() => avatarInputRef.current?.click()}
                title="Bấm để cập nhật ảnh đại diện"
                aria-label="Cập nhật ảnh đại diện"
                className="group relative block h-16 w-16 overflow-hidden rounded-2xl border-2 border-[var(--amber)]/60 shadow-md focus:outline-none focus:ring-2 focus:ring-[var(--cyan)] cursor-pointer disabled:opacity-60"
              >
                {avatarUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={avatarUrl}
                    alt={displayName}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[var(--amber)]/20 to-[var(--teal)]/20 text-xl font-extrabold text-[var(--amber)]">
                    {initials}
                  </div>
                )}
                <span className="absolute inset-0 flex items-center justify-center bg-black/55 opacity-0 group-hover:opacity-100 transition-opacity text-white">
                  {uploadingAvatar ? (
                    <Loader2 className="h-5 w-5 animate-spin" />
                  ) : (
                    <Camera className="h-5 w-5" />
                  )}
                </span>
              </button>
              <button
                type="button"
                disabled={uploadingAvatar}
                onClick={() => avatarInputRef.current?.click()}
                title="Đổi ảnh đại diện"
                className="absolute -bottom-1.5 -right-1.5 flex h-6 w-6 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--surface)] text-[var(--cyan)] shadow hover:border-[var(--cyan)] transition-colors cursor-pointer"
              >
                {uploadingAvatar ? (
                  <Loader2 className="h-3 w-3 animate-spin" />
                ) : (
                  <Camera className="h-3 w-3" />
                )}
              </button>
              {avatarUrl && !uploadingAvatar && (
                <button
                  type="button"
                  onClick={handleRemoveAvatar}
                  title="Gỡ ảnh đại diện"
                  aria-label="Gỡ ảnh đại diện"
                  className="absolute -top-1.5 -right-1.5 flex h-5 w-5 items-center justify-center rounded-full border border-red-400/50 bg-[var(--surface)] text-red-400 shadow hover:bg-red-500/20 transition-colors cursor-pointer"
                >
                  <Trash2 className="h-2.5 w-2.5" />
                </button>
              )}
            </div>

            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl sm:text-2xl font-extrabold text-[var(--text)]">
                  {displayName}
                </h1>
                {initialUser.googleLinked && (
                  <span className="inline-flex items-center gap-1 rounded-full border border-[var(--teal)]/40 bg-[var(--teal)]/12 px-2.5 py-0.5 text-[11px] font-semibold text-[var(--teal)]">
                    <CheckCircle2 className="h-3 w-3" /> Google đã liên kết
                  </span>
                )}
                <span
                  className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                    hasPassword
                      ? "border-[var(--cyan)]/40 bg-[var(--cyan)]/10 text-[var(--cyan)]"
                      : "border-[var(--amber)]/40 bg-[var(--amber)]/10 text-[var(--amber)]"
                  }`}
                >
                  <KeyRound className="h-3 w-3" />
                  {hasPassword ? "Đã bật mật khẩu" : "Chưa đặt mật khẩu"}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[var(--muted)]">
                <span className="inline-flex items-center gap-1.5">
                  <Mail className="h-3.5 w-3.5 text-[var(--cyan)]" />
                  {initialUser.email}
                </span>
                {displayPhone && (
                  <span className="inline-flex items-center gap-1.5">
                    <Phone className="h-3.5 w-3.5 text-[var(--amber)]" />
                    {displayPhone}
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              href="/"
              className="liquid-glass-pill inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold text-[var(--text)] hover:text-[var(--cyan)]"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> Về shop
            </Link>

            <Link
              href="/thanh-toan"
              className="liquid-glass-pill-gold inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold"
            >
              <ShoppingBag className="h-3.5 w-3.5" />
              Giỏ hàng {totalItems > 0 ? `(${totalItems})` : ""}
            </Link>

            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/40 bg-rose-500/10 px-3.5 py-2 text-xs font-semibold text-[var(--red)] hover:bg-rose-500/20 transition-colors"
            >
              <LogOut className="h-3.5 w-3.5" /> Đăng xuất
            </button>
          </div>
        </div>
      </motion.section>

      {/* 4 KPI Summary Cards */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="hud-frame p-4 flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[var(--cyan)]/30 bg-[var(--cyan)]/10 text-[var(--cyan)]">
            <Package className="h-5 w-5" />
          </div>
          <div>
            <p className="text-[11px] font-hud uppercase text-[var(--muted)]">
              Tổng đơn hàng
            </p>
            <p className="text-xl font-extrabold text-[var(--text)]">
              {stats.total}
            </p>
          </div>
        </div>

        <div className="hud-frame p-4 flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[var(--amber)]/30 bg-[var(--amber)]/10 text-[var(--amber)]">
            <Truck className="h-5 w-5" />
          </div>
          <div>
            <p className="text-[11px] font-hud uppercase text-[var(--muted)]">
              Đang xử lý / giao
            </p>
            <p className="text-xl font-extrabold text-[var(--amber)]">
              {stats.processing}
            </p>
          </div>
        </div>

        <div className="hud-frame p-4 flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[var(--teal)]/30 bg-[var(--teal)]/10 text-[var(--teal)]">
            <CheckCircle2 className="h-5 w-5" />
          </div>
          <div>
            <p className="text-[11px] font-hud uppercase text-[var(--muted)]">
              Đã hoàn thành
            </p>
            <p className="text-xl font-extrabold text-[var(--teal)]">
              {stats.completed}
            </p>
          </div>
        </div>

        <div className="hud-frame p-4 flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-purple-400/30 bg-purple-500/10 text-purple-400">
            <Wallet className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <p className="text-[11px] font-hud uppercase text-[var(--muted)]">
              Tổng chi tiêu
            </p>
            <p className="text-base sm:text-lg font-extrabold text-[var(--text)] truncate">
              {formatVnd(stats.totalSpent)}
            </p>
          </div>
        </div>
      </section>

      {/* Navigation Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar border-b hairline-border pb-3">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`shrink-0 inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs sm:text-sm font-bold transition-all ${
                isActive
                  ? "hud-btn-gold"
                  : "liquid-glass-pill text-[var(--muted)] hover:text-[var(--text)]"
              }`}
            >
              <Icon className="h-4 w-4" />
              {tab.label}
              {typeof tab.badge === "number" && (
                <span
                  className={`rounded-full px-2 py-0.5 text-[11px] font-extrabold ${
                    isActive
                      ? "bg-slate-950/15 text-slate-950"
                      : "bg-[var(--surface-2)] text-[var(--text)]"
                  }`}
                >
                  {tab.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Tab Content */}
      {activeTab === "orders" && (
        <section className="space-y-4">
          {/* Filter + Search Bar */}
          <div className="hud-frame p-4 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <div className="flex flex-wrap items-center gap-1.5">
              {[
                { key: "ALL", label: "Tất cả" },
                { key: "NEW", label: "Mới tiếp nhận" },
                { key: "CONFIRMED", label: "Đã xác nhận" },
                { key: "SHIPPING", label: "Đang giao" },
                { key: "COMPLETED", label: "Hoàn thành" },
                { key: "CANCELLED", label: "Đã hủy" },
              ].map((st) => {
                const count = statusCounts[st.key] || 0;
                const active = statusFilter === st.key;
                return (
                  <button
                    key={st.key}
                    type="button"
                    onClick={() => setStatusFilter(st.key)}
                    className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold ${
                      active
                        ? "liquid-glass-pill-active font-bold"
                        : "liquid-glass-pill text-[var(--muted)] hover:text-[var(--text)]"
                    }`}
                  >
                    {st.label} ({count})
                  </button>
                );
              })}
            </div>

            <div className="w-full md:w-72">
              <Input
                value={orderSearch}
                onChange={(e) => setOrderSearch(e.target.value)}
                allowClear
                prefix={<Search className="h-3.5 w-3.5 text-[var(--muted)]" />}
                placeholder="Tìm theo mã đơn hoặc tên máy..."
              />
            </div>
          </div>

          {filteredOrders.length === 0 ? (
            <div className="hud-frame p-10 text-center space-y-3">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] text-[var(--muted)]">
                <ShoppingBag className="h-6 w-6" />
              </div>
              <p className="text-sm font-semibold text-[var(--text)]">
                {initialOrders.length === 0
                  ? "Bạn chưa có đơn hàng nào."
                  : "Không tìm thấy đơn hàng phù hợp bộ lọc."}
              </p>
              <p className="text-xs text-[var(--muted)]">
                {initialOrders.length === 0
                  ? "Khám phá các mẫu Laptop đã kiểm tra kỹ phần cứng và đặt hàng ngay."
                  : "Thử đổi trạng thái lọc hoặc xóa từ khóa tìm kiếm."}
              </p>
              <div className="pt-1">
                {initialOrders.length === 0 ? (
                  <Link
                    href="/laptop"
                    className="inline-flex items-center gap-2 rounded-xl bg-[var(--amber)] px-4 py-2.5 text-xs font-extrabold text-slate-950 hover:brightness-110 transition-all"
                  >
                    <Laptop className="h-4 w-4" /> Xem kho Laptop
                  </Link>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setStatusFilter("ALL");
                      setOrderSearch("");
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border)] px-4 py-2 text-xs font-semibold text-[var(--cyan)] hover:border-[var(--cyan)]/50"
                  >
                    Đặt lại bộ lọc
                  </button>
                )}
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              {filteredOrders.map((order) => {
                const st = ORDER_STATUS_LABELS[order.status] || {
                  label: order.status,
                  cls: "border-[var(--border)] text-[var(--muted)]",
                };

                return (
                  <article
                    key={order.id}
                    className="hud-frame p-4 sm:p-5 space-y-4 transition-colors hover:border-[var(--cyan)]/40"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b hairline-border pb-3">
                      <div className="space-y-0.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-hud text-sm font-extrabold text-[var(--amber)]">
                            #{order.orderCode}
                          </span>
                          <span
                            className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${st.cls}`}
                          >
                            {st.label}
                          </span>
                        </div>
                        <p className="text-[11px] text-[var(--muted)]">
                          Đặt lúc {formatDateTimeVi(order.createdAt)}
                        </p>
                      </div>

                      <div className="text-right">
                        <p className="text-[11px] text-[var(--muted)]">
                          Tổng thanh toán
                        </p>
                        <p className="text-base sm:text-lg font-extrabold text-[var(--amber)]">
                          {formatVnd(order.totalAmount)}
                        </p>
                      </div>
                    </div>

                    <div className="liquid-glass divide-y divide-[var(--border)] rounded-xl px-3.5">
                      {order.items.map((item) => (
                        <div
                          key={item.id}
                          className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-xs sm:text-sm"
                        >
                          <div className="min-w-0 flex-1">
                            <Link
                              href={`/laptop/${item.slugSnapshot}`}
                              className="font-semibold text-[var(--text)] hover:text-[var(--cyan)] transition-colors"
                            >
                              {item.titleSnapshot}
                            </Link>
                            <span className="ml-2 text-xs text-[var(--muted)]">
                              × {item.quantity}
                            </span>
                          </div>
                          <span className="font-bold text-[var(--text)]">
                            {formatVnd(item.priceSnapshot * item.quantity)}
                          </span>
                        </div>
                      ))}
                    </div>

                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-xs text-[var(--muted)]">
                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
                        <span className="inline-flex items-center gap-1.5">
                          <Truck className="h-3.5 w-3.5 text-[var(--cyan)]" />
                          {DELIVERY_METHOD_LABELS[order.deliveryMethod] ||
                            order.deliveryMethod}
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <CreditCard className="h-3.5 w-3.5 text-[var(--teal)]" />
                          {PAYMENT_METHOD_LABELS[order.paymentMethod] ||
                            order.paymentMethod}
                        </span>
                        {order.shippingAddress && (
                          <span className="inline-flex items-center gap-1.5">
                            <MapPin className="h-3.5 w-3.5 text-[var(--amber)]" />
                            {order.shippingAddress}
                          </span>
                        )}
                      </div>

                      {storePhone && (
                        <a
                          href={`tel:${storePhone}`}
                          className="inline-flex shrink-0 items-center gap-1.5 font-semibold text-[var(--cyan)] hover:underline"
                        >
                          <Phone className="h-3.5 w-3.5" /> Hỗ trợ: {storePhone}
                        </a>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      )}

      {activeTab === "appointments" && (
        <section className="space-y-4">
          <div className="hud-frame p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {[
                { key: "ALL", label: "Tất cả" },
                { key: "PENDING", label: "Chờ xác nhận" },
                { key: "CONFIRMED", label: "Đã xác nhận" },
                { key: "COMPLETED", label: "Đã hoàn thành" },
                { key: "CANCELLED", label: "Đã hủy" },
              ].map((st) => {
                const count =
                  st.key === "ALL"
                    ? appointments.length
                    : appointments.filter((a) => a.status === st.key).length;
                const active = apptFilter === st.key;
                return (
                  <button
                    key={st.key}
                    type="button"
                    onClick={() => setApptFilter(st.key)}
                    className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold ${
                      active
                        ? "liquid-glass-pill-active font-bold"
                        : "liquid-glass-pill text-[var(--muted)] hover:text-[var(--text)]"
                    }`}
                  >
                    {st.label} ({count})
                  </button>
                );
              })}
            </div>

            <Link
              href="/dat-lich"
              className="hud-btn-gold hud-chamfer-sm inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold"
            >
              <Plus className="h-3.5 w-3.5" /> Đặt lịch hẹn mới
            </Link>
          </div>

          {filteredAppointments.length === 0 ? (
            <div className="hud-frame p-10 text-center space-y-3">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] text-[var(--cyan)]">
                <CalendarClock className="h-6 w-6" />
              </div>
              <p className="text-sm font-semibold text-[var(--text)]">
                {appointments.length === 0
                  ? "Bạn chưa có lịch hẹn nào tại cửa hàng."
                  : "Không có lịch hẹn nào khớp trạng thái này."}
              </p>
              <p className="text-xs text-[var(--muted)]">
                Đặt lịch trước để shop chuẩn bị sẵn máy sạc đầy pin hoặc tiếp nhận vệ sinh / nâng cấp nhanh không cần chờ.
              </p>
              <div className="pt-1">
                <Link
                  href="/dat-lich"
                  className="inline-flex items-center gap-2 rounded-xl bg-[var(--amber)] px-4 py-2.5 text-xs font-extrabold text-slate-950 hover:brightness-110 transition-all"
                >
                  <CalendarClock className="h-4 w-4" /> Đặt lịch hẹn ngay
                </Link>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredAppointments.map((appt) => {
                const st =
                  APPT_STATUS_LABELS[appt.status] || {
                    label: appt.status,
                    cls: "border-[var(--border)] bg-[var(--surface-2)] text-[var(--muted)]",
                  };
                const canModify =
                  appt.status === "PENDING" || appt.status === "CONFIRMED";
                return (
                  <article
                    key={appt.id}
                    className="hud-frame p-4 sm:p-5 space-y-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] pb-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 font-hud text-[11px] font-bold ${
                            appt.type === "VIEW_LAPTOP"
                              ? "border-cyan-400/40 bg-cyan-500/10 text-[var(--cyan)]"
                              : "border-amber-400/40 bg-amber-500/10 text-[var(--amber)]"
                          }`}
                        >
                          {appt.type === "VIEW_LAPTOP" ? (
                            <>
                              <Laptop className="h-3 w-3" /> Xem &amp; Test máy tại shop
                            </>
                          ) : (
                            <>
                              <Wrench className="h-3 w-3" /> Vệ sinh / Nâng cấp / Sửa chữa
                            </>
                          )}
                        </span>
                        <span
                          className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${st.cls}`}
                        >
                          {st.label}
                        </span>
                      </div>

                      <span className="font-hud text-sm font-extrabold text-[var(--amber)]">
                        {appt.timeSlot} • {formatAppointmentDateVi(appt.scheduledDate)}
                      </span>
                    </div>

                    <div className="space-y-1.5 text-xs sm:text-sm">
                      {appt.laptopTitle && (
                        <div className="text-[var(--text)]">
                          Máy đặt hẹn:{" "}
                          <strong className="text-[var(--cyan)]">
                            {appt.laptopTitle}
                          </strong>
                        </div>
                      )}
                      <div className="text-xs text-[var(--muted)]">
                        Người hẹn: <strong className="text-[var(--text)]">{appt.customerName}</strong> —{" "}
                        {appt.customerPhone} • Tạo lúc {formatDateTimeVi(appt.createdAt)}
                      </div>
                      {appt.note && (
                        <div className="text-xs text-[var(--muted)]">
                          Ghi chú: <span className="text-[var(--text)]">{appt.note}</span>
                        </div>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t hairline-border">
                      <a
                        href={`tel:${storePhone}`}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--teal)] hover:underline"
                      >
                        <Phone className="h-3.5 w-3.5" /> Cần hỗ trợ nhanh: {storePhone}
                      </a>

                      {canModify && (
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleOpenReschedule(appt)}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-400/50 bg-cyan-500/12 px-3 py-1.5 font-hud text-xs font-bold text-[var(--cyan)] hover:bg-cyan-500/20"
                          >
                            <Edit3 className="h-3.5 w-3.5" /> Đổi ngày / giờ hẹn
                          </button>
                          <button
                            type="button"
                            onClick={() => setCancelTarget(appt)}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-red-500/45 bg-red-500/10 px-3 py-1.5 font-hud text-xs font-bold text-red-400 hover:bg-red-500/20"
                          >
                            <XCircle className="h-3.5 w-3.5" /> Hủy lịch
                          </button>
                        </div>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      )}

      {activeTab === "wishlist" && (
        <section className="space-y-4">
          <WishlistGridClient compact />
        </section>
      )}

      {activeTab === "profile" && (
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 hud-frame p-5 sm:p-6 space-y-5">
            <div className="flex items-center gap-2.5 border-b border-[var(--border)] pb-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--cyan)]/30 bg-[var(--cyan)]/10 text-[var(--cyan)]">
                <User className="h-4 w-4" />
              </div>
              <div>
                <h2 className="text-base font-bold text-[var(--text)]">
                  Thông tin nhận hàng mặc định
                </h2>
                <p className="text-xs text-[var(--muted)]">
                  Được điền tự động mỗi khi bạn đặt mua Laptop mới
                </p>
              </div>
            </div>

            <form onSubmit={handleSaveProfile} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <RhfInput
                  control={profileForm.control}
                  name="name"
                  label="Họ và tên"
                  required
                  size="large"
                  prefix={<User className="h-4 w-4 text-[var(--muted)] mr-1" />}
                  placeholder="Nguyễn Văn A"
                />

                <RhfInput
                  control={profileForm.control}
                  name="phone"
                  label="Số điện thoại"
                  size="large"
                  prefix={
                    <Phone className="h-4 w-4 text-[var(--muted)] mr-1" />
                  }
                  placeholder="09xx xxx xxx"
                />
              </div>

              <div>
                <label className="mb-1.5 block font-hud text-xs text-[var(--muted)]">
                  Email tài khoản
                </label>
                <Input
                  value={initialUser.email}
                  disabled
                  size="large"
                  prefix={<Mail className="h-4 w-4 text-[var(--muted)] mr-1" />}
                />
              </div>

              <RhfTextArea
                control={profileForm.control}
                name="defaultAddress"
                label="Địa chỉ nhận hàng mặc định"
                rows={3}
                placeholder="Số nhà, tên đường, phường/xã, quận/huyện, tỉnh/thành phố..."
              />

              <div className="pt-1 flex justify-end">
                <button
                  type="submit"
                  disabled={profileForm.formState.isSubmitting}
                  className="inline-flex items-center gap-2 rounded-xl bg-[var(--amber)] px-5 py-2.5 text-sm font-extrabold text-slate-950 shadow-md shadow-[var(--amber)]/20 hover:brightness-110 transition-all disabled:opacity-60"
                >
                  {profileForm.formState.isSubmitting ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Save className="h-4 w-4" />
                  )}
                  Lưu thay đổi
                </button>
              </div>
            </form>
          </div>

          <div className="lg:col-span-5 space-y-4">
            <div className="hud-frame p-5 space-y-3">
              <h3 className="text-sm font-bold text-[var(--amber)]">
                Lợi ích khi hoàn thiện hồ sơ
              </h3>
              <ul className="space-y-2.5 text-xs text-[var(--muted)] leading-relaxed">
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-[var(--teal)] mt-0.5" />
                  <span>
                    Rút ngắn thời gian đặt hàng xuống còn dưới 10 giây khi mua
                    máy online.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-[var(--teal)] mt-0.5" />
                  <span>
                    Nhân viên kỹ thuật liên hệ xác nhận nhanh cấu hình, tình
                    trạng pin/màn hình trước khi giao.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-[var(--teal)] mt-0.5" />
                  <span>
                    Lưu trữ đầy đủ lịch sử đơn hàng và thông tin bảo hành theo
                    số điện thoại.
                  </span>
                </li>
              </ul>
            </div>
          </div>
        </section>
      )}

      {activeTab === "security" && (
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 hud-frame p-5 sm:p-6 space-y-5">
            <div className="flex items-center gap-2.5 border-b border-[var(--border)] pb-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--teal)]/30 bg-[var(--teal)]/10 text-[var(--teal)]">
                <Lock className="h-4 w-4" />
              </div>
              <div>
                <h2 className="text-base font-bold text-[var(--text)]">
                  {hasPassword ? "Đổi mật khẩu đăng nhập" : "Thiết lập mật khẩu"}
                </h2>
                <p className="text-xs text-[var(--muted)]">
                  {hasPassword
                    ? "Nên sử dụng mật khẩu mạnh từ 6 ký tự trở lên"
                    : "Tài khoản của bạn đang đăng nhập bằng Google — tạo thêm mật khẩu để đăng nhập bằng Email/SĐT"}
                </p>
              </div>
            </div>

            <form onSubmit={handleChangePassword} className="space-y-4">
              {hasPassword && (
                <RhfPassword
                  control={passwordForm.control}
                  name="currentPassword"
                  label="Mật khẩu hiện tại"
                  required
                  size="large"
                  autoComplete="current-password"
                  prefix={
                    <Lock className="h-4 w-4 text-[var(--muted)] mr-1" />
                  }
                  placeholder="Nhập mật khẩu hiện tại"
                />
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <RhfPassword
                  control={passwordForm.control}
                  name="newPassword"
                  label="Mật khẩu mới"
                  required
                  size="large"
                  autoComplete="new-password"
                  prefix={
                    <KeyRound className="h-4 w-4 text-[var(--muted)] mr-1" />
                  }
                  placeholder="Tối thiểu 6 ký tự"
                />

                <RhfPassword
                  control={passwordForm.control}
                  name="confirmPassword"
                  label="Xác nhận mật khẩu mới"
                  required
                  size="large"
                  autoComplete="new-password"
                  prefix={
                    <KeyRound className="h-4 w-4 text-[var(--muted)] mr-1" />
                  }
                  placeholder="Nhập lại mật khẩu mới"
                />
              </div>

              <div className="pt-1 flex justify-end">
                <button
                  type="submit"
                  disabled={passwordForm.formState.isSubmitting}
                  className="inline-flex items-center gap-2 rounded-xl border border-[var(--teal)]/50 bg-[var(--teal)]/15 px-5 py-2.5 text-sm font-bold text-[var(--teal)] hover:bg-[var(--teal)]/25 transition-all disabled:opacity-60"
                >
                  {passwordForm.formState.isSubmitting ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <ShieldCheck className="h-4 w-4" />
                  )}
                  {hasPassword ? "Cập nhật mật khẩu" : "Tạo mật khẩu ngay"}
                </button>
              </div>
            </form>
          </div>

          <div className="lg:col-span-5 hud-frame p-5 space-y-4">
            <h3 className="text-sm font-bold text-[var(--text)]">
              Trạng thái bảo mật tài khoản
            </h3>
            <div className="space-y-3 text-xs">
              <div className="flex items-center justify-between rounded-xl border border-[var(--border)] bg-[var(--bg)]/45 p-3">
                <span className="text-[var(--muted)]">Đăng nhập Google</span>
                <span
                  className={`font-bold ${
                    initialUser.googleLinked
                      ? "text-[var(--teal)]"
                      : "text-[var(--muted)]"
                  }`}
                >
                  {initialUser.googleLinked ? "Đã kết nối" : "Chưa liên kết"}
                </span>
              </div>
              <div className="flex items-center justify-between rounded-xl border border-[var(--border)] bg-[var(--bg)]/45 p-3">
                <span className="text-[var(--muted)]">Mật khẩu riêng</span>
                <span
                  className={`font-bold ${
                    hasPassword ? "text-[var(--teal)]" : "text-[var(--amber)]"
                  }`}
                >
                  {hasPassword ? "Đã thiết lập" : "Chưa thiết lập"}
                </span>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Modal Đổi Lịch Hẹn */}
      <Modal
        open={Boolean(rescheduleTarget)}
        onCancel={() => setRescheduleTarget(null)}
        onOk={handleSaveReschedule}
        confirmLoading={savingAppt}
        okText="Lưu lịch hẹn mới"
        cancelText="Đóng"
        title={
          <span className="font-hud text-sm font-bold text-[var(--amber)]">
            Thay đổi ngày / khung giờ hẹn
          </span>
        }
      >
        <div className="space-y-4 py-2">
          <div>
            <label className="mb-1 block font-hud text-xs text-[var(--muted)]">
              Ngày hẹn mới *
            </label>
            <AppointmentDatePicker
              value={editDate}
              onChange={setEditDate}
              placeholder="Chọn ngày hẹn mới"
              className="!w-full !rounded-lg"
            />
          </div>

          <div>
            <label className="mb-1.5 block font-hud text-xs text-[var(--muted)]">
              Chọn khung giờ *
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {TIME_SLOTS.map((slot) => (
                <button
                  key={slot}
                  type="button"
                  onClick={() => setEditTimeSlot(slot)}
                  className={`rounded-lg border px-2.5 py-2 font-hud text-xs transition-colors ${
                    editTimeSlot === slot
                      ? "border-[var(--amber)] bg-[var(--amber)]/20 text-[var(--amber)] font-bold"
                      : "border-[var(--border)] bg-[var(--surface-2)] text-[var(--muted)]"
                  }`}
                >
                  {slot}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="mb-1 block font-hud text-xs text-[var(--muted)]">
              Ghi chú cho cửa hàng
            </label>
            <textarea
              rows={2}
              value={editNote}
              onChange={(e) => setEditNote(e.target.value)}
              placeholder="Ví dụ: Chuẩn bị giúp mình thêm máy dòng X..."
              className="w-full rounded-lg border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2 text-sm text-[var(--text)]"
            />
          </div>
        </div>
      </Modal>

      {/* Modal Xác Nhận Hủy Lịch Hẹn */}
      <Modal
        open={Boolean(cancelTarget)}
        onCancel={() => setCancelTarget(null)}
        onOk={handleConfirmCancelAppt}
        confirmLoading={cancellingAppt}
        okText="Xác nhận hủy lịch"
        cancelText="Giữ lại lịch"
        okButtonProps={{ danger: true }}
        title={
          <span className="font-hud text-sm font-bold text-red-400">
            Xác nhận hủy lịch hẹn
          </span>
        }
      >
        <p className="py-2 text-xs sm:text-sm text-[var(--muted)]">
          Bạn có chắc muốn hủy lịch hẹn khung giờ{" "}
          <strong className="text-[var(--text)]">
            {cancelTarget?.timeSlot} ({cancelTarget?.scheduledDate})
          </strong>{" "}
          không? Shop sẽ nhận được thông báo cập nhật ngay.
        </p>
      </Modal>
    </div>
  );
}

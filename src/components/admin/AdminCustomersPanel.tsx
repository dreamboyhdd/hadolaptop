"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Input, Modal, Select, Table, Tag } from "antd";
import type { ColumnsType } from "antd/es/table";
import {
  Activity,
  CalendarClock,
  Edit3,
  Eye,
  Mail,
  MapPin,
  Phone,
  RefreshCw,
  Save,
  Search,
  ShoppingBag,
  ShoppingCart,
  Trash2,
  UserCheck,
  UserPlus,
  Users,
  Wallet,
} from "lucide-react";
import { BulkSelectionBar } from "./BulkSelectionBar";
import { DeleteConfirmModal } from "./DeleteConfirmModal";
import { formatDateTimeVi, formatVnd } from "@/lib/format";

interface CustomerRow {
  id: string;
  isRegistered: boolean;
  name: string;
  email: string;
  phone: string;
  avatarUrl: string | null;
  defaultAddress: string;
  hasGoogle: boolean;
  hasPassword: boolean;
  ordersCount: number;
  totalSpent: number;
  lastOrderAt: string | null;
  appointmentsCount: number;
  cartItemsCount: number;
  createdAt: string;
}

interface CustomersSummary {
  registeredCount: number;
  guestBuyersCount: number;
  buyersCount: number;
  newLast30Days: number;
  totalSpent: number;
}

interface CustomerDetailData {
  customer: {
    id: string;
    name: string;
    email: string;
    phone: string | null;
    avatarUrl: string | null;
    defaultAddress: string;
    hasGoogle: boolean;
    createdAt: string;
    orders: Array<{
      id: string;
      orderCode: string;
      totalAmount: number;
      status: string;
      paymentMethod: string;
      paymentStatus: string;
      createdAt: string;
      items: Array<{
        id: string;
        titleSnapshot: string;
        priceSnapshot: number;
        quantity: number;
        upgradeSummary?: string;
      }>;
    }>;
    appointments: Array<{
      id: string;
      type: string;
      scheduledDate: string;
      timeSlot: string;
      laptopTitle: string;
      status: string;
    }>;
    cartItems: Array<{
      id: string;
      quantity: number;
      laptop: {
        id: string;
        title: string;
        slug: string;
        price: number;
      };
    }>;
  };
  recentVisits: Array<{
    id: string;
    path: string;
    ipAddress: string;
    location: string;
    deviceLabel: string;
    createdAt: string;
  }>;
}

export function AdminCustomersPanel({
  notify,
}: {
  notify: (type: "ok" | "err", msg: string) => void;
}) {
  const [summary, setSummary] = useState<CustomersSummary>({
    registeredCount: 0,
    guestBuyersCount: 0,
    buyersCount: 0,
    newLast30Days: 0,
    totalSpent: 0,
  });
  const [customers, setCustomers] = useState<CustomerRow[]>([]);
  const [guestBuyers, setGuestBuyers] = useState<CustomerRow[]>([]);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState("");
  const [segmentFilter, setSegmentFilter] = useState<
    "ALL" | "REGISTERED" | "GUEST_BUYER" | "HAS_ORDERS" | "GOOGLE"
  >("ALL");

  // Detail & Edit Modal
  const [detailOpen, setDetailOpen] = useState(false);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailData, setDetailData] = useState<CustomerDetailData | null>(null);
  const [detailTab, setDetailTab] = useState<
    "orders" | "appointments" | "cart" | "visits"
  >("orders");
  const [editName, setEditName] = useState("");
  const [editPhone, setEditPhone] = useState("");
  const [editEmail, setEditEmail] = useState("");
  const [editAddress, setEditAddress] = useState("");
  const [editPassword, setEditPassword] = useState("");
  const [savingEdit, setSavingEdit] = useState(false);

  // Delete & Bulk Selection State
  const [selectedCustomerIds, setSelectedCustomerIds] = useState<string[]>([]);
  const [bulkDeleteOpen, setBulkDeleteOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<CustomerRow | null>(null);
  const [deleting, setDeleting] = useState(false);

  const notifyRef = useRef(notify);
  useEffect(() => {
    notifyRef.current = notify;
  }, [notify]);

  const loadCustomers = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/customers", {
        cache: "no-store",
        credentials: "include",
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data) {
        notifyRef.current(
          "err",
          data?.error || `Không thể tải danh sách khách hàng (HTTP ${res.status}).`
        );
        return;
      }
      if (data.summary) setSummary(data.summary);
      setCustomers(Array.isArray(data.customers) ? data.customers : []);
      setGuestBuyers(Array.isArray(data.guestBuyers) ? data.guestBuyers : []);
    } catch {
      notifyRef.current("err", "Lỗi kết nối khi tải danh sách khách hàng.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCustomers();
  }, [loadCustomers]);

  const combinedRows = useMemo(
    () => [...customers, ...guestBuyers],
    [customers, guestBuyers]
  );

  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return combinedRows.filter((row) => {
      if (segmentFilter === "REGISTERED" && !row.isRegistered) return false;
      if (segmentFilter === "GUEST_BUYER" && row.isRegistered) return false;
      if (segmentFilter === "HAS_ORDERS" && row.ordersCount === 0) return false;
      if (segmentFilter === "GOOGLE" && !row.hasGoogle) return false;
      if (q) {
        const hay = [row.name, row.phone, row.email, row.defaultAddress]
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [combinedRows, search, segmentFilter]);

  const openDetailModal = async (row: CustomerRow) => {
    if (!row.isRegistered) return;
    setDetailOpen(true);
    setDetailLoading(true);
    setDetailData(null);
    setDetailTab("orders");
    setEditName(row.name);
    setEditPhone(row.phone);
    setEditEmail(row.email);
    setEditAddress(row.defaultAddress);
    setEditPassword("");

    try {
      const res = await fetch(`/api/admin/customers/${encodeURIComponent(row.id)}`, {
        cache: "no-store",
        credentials: "include",
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.customer) {
        notifyRef.current(
          "err",
          data?.error || "Không thể tải hồ sơ khách hàng."
        );
        setDetailOpen(false);
        return;
      }
      setDetailData(data);
      setEditName(data.customer.name || "");
      setEditPhone(data.customer.phone || "");
      setEditEmail(data.customer.email || "");
      setEditAddress(data.customer.defaultAddress || "");
    } catch {
      notifyRef.current("err", "Lỗi kết nối khi tải hồ sơ khách hàng.");
      setDetailOpen(false);
    } finally {
      setDetailLoading(false);
    }
  };

  const handleSaveCustomer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!detailData?.customer) return;
    setSavingEdit(true);
    try {
      const res = await fetch(
        `/api/admin/customers/${encodeURIComponent(detailData.customer.id)}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({
            name: editName.trim(),
            phone: editPhone.trim(),
            email: editEmail.trim(),
            defaultAddress: editAddress.trim(),
            newPassword: editPassword.trim(),
          }),
        }
      );
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        notifyRef.current("err", data?.error || "Không thể cập nhật khách hàng.");
        return;
      }
      notifyRef.current("ok", "Đã cập nhật thông tin khách hàng!");
      setEditPassword("");
      await loadCustomers();
      setDetailOpen(false);
    } catch {
      notifyRef.current("err", "Lỗi kết nối khi lưu thông tin khách hàng.");
    } finally {
      setSavingEdit(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget || !deleteTarget.isRegistered) return;
    setDeleting(true);
    try {
      const res = await fetch(
        `/api/admin/customers/${encodeURIComponent(deleteTarget.id)}`,
        {
          method: "DELETE",
          credentials: "include",
        }
      );
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        notifyRef.current("err", data?.error || "Không thể xóa tài khoản.");
        return;
      }
      notifyRef.current("ok", `Đã xóa tài khoản khách hàng ${deleteTarget.name}.`);
      setDeleteTarget(null);
      setSelectedCustomerIds((prev) =>
        prev.filter((id) => id !== deleteTarget.id)
      );
      await loadCustomers();
    } catch {
      notifyRef.current("err", "Lỗi kết nối khi xóa tài khoản.");
    } finally {
      setDeleting(false);
    }
  };

  const handleConfirmBulkDelete = async () => {
    if (selectedCustomerIds.length === 0) return;
    setDeleting(true);
    try {
      const res = await fetch("/api/admin/customers/bulk-delete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ ids: selectedCustomerIds }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        notifyRef.current(
          "err",
          data?.error || "Không thể xóa hàng loạt tài khoản."
        );
        return;
      }
      notifyRef.current(
        "ok",
        `Đã xóa ${data?.deletedCount ?? selectedCustomerIds.length} tài khoản khách hàng.`
      );
      setSelectedCustomerIds([]);
      setBulkDeleteOpen(false);
      await loadCustomers();
    } catch {
      notifyRef.current("err", "Lỗi kết nối khi xóa hàng loạt tài khoản.");
    } finally {
      setDeleting(false);
    }
  };

  const [tablePage, setTablePage] = useState(1);
  const [tablePageSize, setTablePageSize] = useState(15);

  const columns: ColumnsType<CustomerRow> = [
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
      title: "Khách hàng",
      key: "customer",
      width: 240,
      render: (_, r) => (
        <div className="flex items-center gap-2.5 min-w-0">
          {r.avatarUrl ? (
            <img
              src={r.avatarUrl}
              alt={r.name}
              className="h-9 w-9 shrink-0 rounded-full object-cover border border-cyan-400/50"
            />
          ) : (
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-cyan-400/40 bg-cyan-500/15 font-hud text-xs font-extrabold text-[var(--cyan)]">
              {(r.name || "K").trim().charAt(0).toUpperCase()}
            </span>
          )}
          <div className="min-w-0">
            <div className="font-hud text-xs font-bold text-[var(--text)] truncate">
              {r.name}
            </div>
            <div className="mt-0.5 flex flex-wrap items-center gap-1">
              {r.isRegistered ? (
                <Tag color="cyan" className="!m-0 text-[10px]">
                  Tài khoản
                </Tag>
              ) : (
                <Tag color="default" className="!m-0 text-[10px]">
                  Khách mua chưa ĐK
                </Tag>
              )}
              {r.hasGoogle && (
                <Tag color="blue" className="!m-0 text-[10px]">
                  Google
                </Tag>
              )}
            </div>
          </div>
        </div>
      ),
    },
    {
      title: "Liên hệ & Địa chỉ",
      key: "contact",
      width: 250,
      render: (_, r) => (
        <div className="space-y-1 text-xs">
          {r.phone && (
            <div className="flex items-center gap-1.5 font-mono font-semibold text-[var(--amber)]">
              <Phone className="h-3 w-3 shrink-0" />
              <span>{r.phone}</span>
            </div>
          )}
          {r.email && (
            <div className="flex items-center gap-1.5 text-[var(--text)] truncate max-w-[230px]">
              <Mail className="h-3 w-3 shrink-0 text-[var(--cyan)]" />
              <span className="truncate">{r.email}</span>
            </div>
          )}
          {r.defaultAddress && (
            <div className="flex items-center gap-1.5 text-[11px] text-[var(--muted)] truncate max-w-[230px]">
              <MapPin className="h-3 w-3 shrink-0" />
              <span className="truncate">{r.defaultAddress}</span>
            </div>
          )}
        </div>
      ),
    },
    {
      title: "Tương tác",
      key: "activity",
      width: 170,
      sorter: (a, b) => a.ordersCount - b.ordersCount,
      render: (_, r) => (
        <div className="space-y-1 text-[11px]">
          <div className="flex items-center gap-1.5 text-[var(--text)]">
            <ShoppingBag className="h-3 w-3 text-[var(--teal)]" />
            <span>
              <strong>{r.ordersCount}</strong> đơn hàng
            </span>
          </div>
          {r.isRegistered && (
            <div className="flex items-center gap-3 text-[var(--muted)]">
              <span className="inline-flex items-center gap-1">
                <CalendarClock className="h-3 w-3" />
                {r.appointmentsCount} hẹn
              </span>
              <span className="inline-flex items-center gap-1">
                <ShoppingCart className="h-3 w-3" />
                {r.cartItemsCount} giỏ
              </span>
            </div>
          )}
        </div>
      ),
    },
    {
      title: "Tổng chi tiêu",
      dataIndex: "totalSpent",
      key: "totalSpent",
      width: 150,
      sorter: (a, b) => a.totalSpent - b.totalSpent,
      render: (val: number) => (
        <span className="font-hud text-xs font-extrabold text-[var(--amber)] whitespace-nowrap">
          {formatVnd(val)}
        </span>
      ),
    },
    {
      title: "Ngày ghi nhận",
      dataIndex: "createdAt",
      key: "createdAt",
      width: 150,
      sorter: (a, b) =>
        new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(),
      render: (val: string) => (
        <span className="text-xs text-[var(--muted)] whitespace-nowrap">
          {formatDateTimeVi(val)}
        </span>
      ),
    },
    {
      title: "Thao tác",
      key: "actions",
      width: 145,
      align: "right",
      render: (_, r) =>
        r.isRegistered ? (
          <div className="flex items-center justify-end gap-1.5 whitespace-nowrap">
            <button
              type="button"
              onClick={() => openDetailModal(r)}
              className="inline-flex h-7 shrink-0 items-center gap-1 rounded-lg border border-cyan-400/45 bg-cyan-500/10 px-2.5 font-hud text-[11px] font-bold text-[var(--cyan)] hover:bg-cyan-500/20 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Eye className="h-3 w-3 shrink-0" />
              Hồ sơ
            </button>
            <button
              type="button"
              onClick={() => setDeleteTarget(r)}
              aria-label={`Xóa ${r.name}`}
              className="inline-flex items-center justify-center rounded-lg border border-red-500/40 bg-red-500/10 p-1.5 text-red-400 hover:bg-red-500/20 transition-colors cursor-pointer"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        ) : (
          <span className="text-[11px] text-[var(--muted)] italic">
            Từ đơn hàng
          </span>
        ),
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-hud text-lg font-bold text-[var(--text)] flex items-center gap-2">
            <Users className="h-5 w-5 text-[var(--cyan)]" />
            Quản Lý Khách Hàng &amp; Hồ Sơ Mua Sắm
          </h2>
          <p className="text-xs text-[var(--muted)] mt-0.5">
            Quản lý tài khoản thành viên, khách đặt hàng, tổng chi tiêu, lịch hẹn xem máy và thông tin liên hệ.
          </p>
        </div>

        <button
          type="button"
          onClick={loadCustomers}
          disabled={loading}
          className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-400/45 bg-cyan-500/12 px-3 py-1.5 font-hud text-xs font-bold text-[var(--cyan)] hover:bg-cyan-500/20 disabled:opacity-60 transition-colors cursor-pointer"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
          {loading ? "Đang tải..." : "Tải lại"}
        </button>
      </div>

      {/* 4 KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="hud-frame hud-chamfer p-4">
          <div className="font-hud text-xs text-[var(--muted)] flex items-center gap-1.5">
            <UserCheck className="h-3.5 w-3.5 text-[var(--cyan)]" /> Tài khoản thành viên
          </div>
          <div className="mt-1 font-hud text-2xl font-bold text-[var(--cyan)]">
            {summary.registeredCount}
          </div>
        </div>
        <div className="hud-frame hud-chamfer p-4">
          <div className="font-hud text-xs text-[var(--muted)] flex items-center gap-1.5">
            <ShoppingBag className="h-3.5 w-3.5 text-emerald-400" /> Khách đã mua hàng
          </div>
          <div className="mt-1 font-hud text-2xl font-bold text-emerald-400">
            {summary.buyersCount}{" "}
            <span className="text-xs font-normal text-[var(--muted)]">
              ({summary.guestBuyersCount} vãng lai)
            </span>
          </div>
        </div>
        <div className="hud-frame hud-chamfer p-4">
          <div className="font-hud text-xs text-[var(--muted)] flex items-center gap-1.5">
            <UserPlus className="h-3.5 w-3.5 text-purple-400" /> Mới (30 ngày qua)
          </div>
          <div className="mt-1 font-hud text-2xl font-bold text-purple-400">
            {summary.newLast30Days}
          </div>
        </div>
        <div className="hud-frame hud-chamfer p-4">
          <div className="font-hud text-xs text-[var(--muted)] flex items-center gap-1.5">
            <Wallet className="h-3.5 w-3.5 text-[var(--amber)]" /> Tổng chi tiêu
          </div>
          <div className="mt-1 font-hud text-xl sm:text-2xl font-bold text-[var(--amber)] truncate">
            {formatVnd(summary.totalSpent)}
          </div>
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
            placeholder="Tìm theo tên, số điện thoại, email hoặc địa chỉ..."
          />
        </div>
        <div className="sm:col-span-4">
          <Select
            value={segmentFilter}
            onChange={(val) => setSegmentFilter(val)}
            className="!w-full"
            options={[
              { value: "ALL", label: "Phân loại: Tất cả khách hàng" },
              { value: "REGISTERED", label: "Đã đăng ký tài khoản" },
              { value: "GUEST_BUYER", label: "Khách mua chưa đăng ký" },
              { value: "HAS_ORDERS", label: "Đã phát sinh đơn hàng" },
              { value: "GOOGLE", label: "Đăng nhập bằng Google" },
            ]}
          />
        </div>
      </div>

      {/* Bulk Selection Bar */}
      <BulkSelectionBar
        selectedCount={selectedCustomerIds.length}
        itemLabel="tài khoản khách hàng"
        onClear={() => setSelectedCustomerIds([])}
        onBulkDelete={() => setBulkDeleteOpen(true)}
        deleting={deleting}
      />

      {/* Table */}
      <div className="hud-frame rounded-xl overflow-hidden p-2 sm:p-3">
        <Table<CustomerRow>
          rowKey="id"
          size="middle"
          loading={loading}
          columns={columns}
          dataSource={filteredRows}
          rowSelection={{
            selectedRowKeys: selectedCustomerIds,
            onChange: (keys) => setSelectedCustomerIds(keys.map(String)),
            getCheckboxProps: (record) => ({
              disabled: !record.isRegistered,
            }),
          }}
          scroll={{ x: 960 }}
          pagination={{
            current: tablePage,
            pageSize: tablePageSize,
            showSizeChanger: true,
            pageSizeOptions: ["15", "30", "50", "100"],
            showTotal: (total, range) =>
              `Hiển thị ${range[0]}–${range[1]} trong ${total} khách hàng`,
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
              combinedRows.length === 0
                ? "Chưa có dữ liệu khách hàng."
                : "Không tìm thấy khách hàng khớp bộ lọc.",
          }}
        />
      </div>

      {/* 360° Customer Detail & Edit Modal */}
      <Modal
        open={detailOpen}
        onCancel={() => setDetailOpen(false)}
        footer={null}
        width={820}
        title={
          <span className="font-hud text-sm font-bold text-[var(--text)] flex items-center gap-2">
            <Edit3 className="h-4 w-4 text-[var(--cyan)]" />
            Hồ Sơ Khách Hàng 360°
          </span>
        }
      >
        {detailLoading || !detailData ? (
          <div className="py-10 text-center text-xs text-[var(--muted)]">
            Đang tải chi tiết khách hàng...
          </div>
        ) : (
          <div className="space-y-5 pt-2">
            {/* Edit Form */}
            <form
              onSubmit={handleSaveCustomer}
              className="rounded-xl border border-[var(--border)] bg-[var(--surface-2)] p-4 space-y-3"
            >
              <div className="font-hud text-xs font-bold uppercase tracking-wider text-[var(--amber)]">
                Thông tin tài khoản
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-[var(--muted)] mb-1">
                    Họ và tên *
                  </label>
                  <Input
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    required
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-[var(--muted)] mb-1">
                    Số điện thoại
                  </label>
                  <Input
                    value={editPhone}
                    onChange={(e) => setEditPhone(e.target.value)}
                    placeholder="09xxxxxxxx"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-[var(--muted)] mb-1">
                    Email *
                  </label>
                  <Input
                    type="email"
                    value={editEmail}
                    onChange={(e) => setEditEmail(e.target.value)}
                    required
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-[var(--muted)] mb-1">
                    Đặt lại mật khẩu mới (để trống nếu giữ nguyên)
                  </label>
                  <Input.Password
                    value={editPassword}
                    onChange={(e) => setEditPassword(e.target.value)}
                    placeholder="Tối thiểu 6 ký tự..."
                  />
                </div>
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-[var(--muted)] mb-1">
                  Địa chỉ mặc định
                </label>
                <Input
                  value={editAddress}
                  onChange={(e) => setEditAddress(e.target.value)}
                  placeholder="Số nhà, đường, phường/xã, quận/huyện..."
                />
              </div>
              <div className="flex justify-end pt-1">
                <button
                  type="submit"
                  disabled={savingEdit}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--amber)] px-4 py-1.5 font-hud text-xs font-bold text-slate-950 hover:brightness-110 disabled:opacity-60 cursor-pointer"
                >
                  <Save className="h-3.5 w-3.5" />
                  {savingEdit ? "Đang lưu..." : "Lưu thay đổi"}
                </button>
              </div>
            </form>

            {/* Activity Sub-Tabs */}
            <div>
              <div className="flex flex-wrap gap-1.5 mb-3">
                {[
                  {
                    key: "orders" as const,
                    label: `Đơn hàng (${detailData.customer.orders.length})`,
                  },
                  {
                    key: "appointments" as const,
                    label: `Lịch hẹn (${detailData.customer.appointments.length})`,
                  },
                  {
                    key: "cart" as const,
                    label: `Giỏ hàng (${detailData.customer.cartItems.length})`,
                  },
                  {
                    key: "visits" as const,
                    label: `Truy cập gần đây (${detailData.recentVisits.length})`,
                  },
                ].map((t) => (
                  <button
                    key={t.key}
                    type="button"
                    onClick={() => setDetailTab(t.key)}
                    className={`rounded-full px-3 py-1 font-hud text-xs font-bold transition-colors cursor-pointer ${
                      detailTab === t.key
                        ? "bg-cyan-500/20 text-[var(--cyan)] border border-cyan-400/50"
                        : "bg-[var(--surface-2)] text-[var(--muted)] border border-[var(--border)] hover:text-[var(--text)]"
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              {detailTab === "orders" && (
                <div className="max-h-64 overflow-y-auto space-y-2 pr-1">
                  {detailData.customer.orders.length === 0 ? (
                    <p className="text-xs text-[var(--muted)] py-4 text-center">
                      Chưa có đơn hàng nào.
                    </p>
                  ) : (
                    detailData.customer.orders.map((o) => (
                      <div
                        key={o.id}
                        className="rounded-xl border border-[var(--border)] bg-[var(--surface-2)] p-3 text-xs space-y-1"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-hud font-bold text-[var(--cyan)]">
                            {o.orderCode}
                          </span>
                          <span className="font-hud font-extrabold text-[var(--amber)]">
                            {formatVnd(o.totalAmount)} • {o.status}
                          </span>
                        </div>
                        <div className="text-[11px] text-[var(--muted)]">
                          {formatDateTimeVi(o.createdAt)} • {o.paymentMethod} (
                          {o.paymentStatus})
                        </div>
                        <div className="text-[11px] text-[var(--text)]">
                          {o.items
                            .map((i) => `${i.titleSnapshot} (x${i.quantity})`)
                            .join(", ")}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}

              {detailTab === "appointments" && (
                <div className="max-h-64 overflow-y-auto space-y-2 pr-1">
                  {detailData.customer.appointments.length === 0 ? (
                    <p className="text-xs text-[var(--muted)] py-4 text-center">
                      Chưa có lịch hẹn nào.
                    </p>
                  ) : (
                    detailData.customer.appointments.map((a) => (
                      <div
                        key={a.id}
                        className="rounded-xl border border-[var(--border)] bg-[var(--surface-2)] p-3 text-xs flex items-center justify-between gap-2"
                      >
                        <div>
                          <div className="font-bold text-[var(--text)]">
                            {a.scheduledDate} • {a.timeSlot}
                          </div>
                          {a.laptopTitle && (
                            <div className="text-[11px] text-[var(--muted)]">
                              Máy: {a.laptopTitle}
                            </div>
                          )}
                        </div>
                        <Tag color="cyan" className="!m-0">
                          {a.status}
                        </Tag>
                      </div>
                    ))
                  )}
                </div>
              )}

              {detailTab === "cart" && (
                <div className="max-h-64 overflow-y-auto space-y-2 pr-1">
                  {detailData.customer.cartItems.length === 0 ? (
                    <p className="text-xs text-[var(--muted)] py-4 text-center">
                      Giỏ hàng đang trống.
                    </p>
                  ) : (
                    detailData.customer.cartItems.map((c) => (
                      <div
                        key={c.id}
                        className="rounded-xl border border-[var(--border)] bg-[var(--surface-2)] p-3 text-xs flex items-center justify-between gap-2"
                      >
                        <span className="font-semibold text-[var(--text)] truncate">
                          {c.laptop.title} (x{c.quantity})
                        </span>
                        <span className="font-hud font-bold text-[var(--amber)] shrink-0">
                          {formatVnd(c.laptop.price)}
                        </span>
                      </div>
                    ))
                  )}
                </div>
              )}

              {detailTab === "visits" && (
                <div className="max-h-64 overflow-y-auto space-y-2 pr-1">
                  {detailData.recentVisits.length === 0 ? (
                    <p className="text-xs text-[var(--muted)] py-4 text-center">
                      Chưa ghi nhận lượt truy cập gắn tài khoản này.
                    </p>
                  ) : (
                    detailData.recentVisits.map((v) => (
                      <div
                        key={v.id}
                        className="rounded-xl border border-[var(--border)] bg-[var(--surface-2)] p-2.5 text-xs flex items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <div className="font-mono text-[var(--cyan)] truncate flex items-center gap-1">
                            <Activity className="h-3 w-3 shrink-0" />
                            {v.path}
                          </div>
                          <div className="text-[11px] text-[var(--muted)]">
                            {v.ipAddress} • {v.location} • {v.deviceLabel}
                          </div>
                        </div>
                        <span className="text-[10.5px] text-[var(--muted)] shrink-0">
                          {formatDateTimeVi(v.createdAt)}
                        </span>
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>
          </div>
        )}
      </Modal>

      <DeleteConfirmModal
        open={Boolean(deleteTarget)}
        title={`Xóa tài khoản "${deleteTarget?.name || ""}"?`}
        description="Tài khoản khách hàng sẽ bị xóa khỏi hệ thống. Lịch sử đơn hàng và lịch hẹn trước đó vẫn được giữ lại để đối soát."
        loading={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
      />

      <DeleteConfirmModal
        open={bulkDeleteOpen}
        title={`Xóa ${selectedCustomerIds.length} tài khoản khách hàng đã chọn?`}
        description="Các tài khoản thành viên đã chọn sẽ bị xóa khỏi hệ thống. Lịch sử đơn hàng và lịch hẹn trước đó vẫn được giữ lại để đối soát."
        loading={deleting}
        onCancel={() => setBulkDeleteOpen(false)}
        onConfirm={handleConfirmBulkDelete}
      />
    </div>
  );
}

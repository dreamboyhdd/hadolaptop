"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { Input, Modal, Select, Table, Tag, Tooltip } from "antd";
import type { ColumnsType } from "antd/es/table";
import {
  CheckCircle2,
  ExternalLink,
  Eye,
  Laptop,
  Phone,
  RefreshCw,
  Search,
  Send,
  ShoppingBag,
  Trash2,
  TrendingUp,
  Truck,
} from "lucide-react";
import { BulkSelectionBar } from "./BulkSelectionBar";
import { DeleteConfirmModal } from "./DeleteConfirmModal";
import { formatDateTimeVi, formatVnd } from "@/lib/format";
import { getDeliveryMethodLabel, getPaymentStatusMeta } from "@/lib/payment";

export interface AdminOrderRow {
  id: string;
  orderCode: string;
  customerName: string;
  customerPhone: string;
  deliveryMethod: string;
  shippingAddress: string;
  paymentMethod: string;
  paymentStatus?: string;
  depositAmount?: number;
  note: string;
  couponCode?: string | null;
  discountAmount?: number;
  totalAmount: number;
  status: string;
  sheetsStatus: string;
  sheetsError: string | null;
  notifyStatus: string;
  notifyError: string | null;
  createdAt: Date | string;
  items: Array<{
    id: string;
    titleSnapshot: string;
    priceSnapshot: number;
    quantity: number;
    upgradeSummary?: string;
    unitExtraPrice?: number;
    laptop?: {
      slug: string;
      coverImageUrl: string | null;
      title: string;
    } | null;
  }>;
}

export function AdminOrdersPanel({
  orders,
  reloading,
  onReload,
  onOrderAction,
  onOrdersDeleted,
  notify,
}: {
  orders: AdminOrderRow[];
  reloading: boolean;
  onReload: () => Promise<void> | void;
  onOrderAction: (
    orderId: string,
    payload: {
      status?: string;
      paymentStatus?: string;
      action?: "retry_sheets" | "retry_notify";
    }
  ) => Promise<void>;
  onOrdersDeleted: (deletedIds: string[]) => void;
  notify: (type: "ok" | "err", msg: string) => void;
}) {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [paymentFilter, setPaymentFilter] = useState("ALL");
  const [methodFilter, setMethodFilter] = useState("ALL");

  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [detailOrder, setDetailOrder] = useState<AdminOrderRow | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<AdminOrderRow | null>(null);
  const [bulkDeleteOpen, setBulkDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const summary = useMemo(() => {
    const newCount = orders.filter((o) => o.status === "NEW").length;
    const activeCount = orders.filter(
      (o) => o.status === "CONFIRMED" || o.status === "SHIPPING"
    ).length;
    const revenue = orders
      .filter((o) => o.status !== "CANCELLED")
      .reduce((s, o) => s + o.totalAmount, 0);
    return { total: orders.length, newCount, activeCount, revenue };
  }, [orders]);

  const filteredOrders = useMemo(() => {
    const q = search.trim().toLowerCase();
    return orders.filter((o) => {
      if (statusFilter !== "ALL" && o.status !== statusFilter) return false;
      if (
        paymentFilter !== "ALL" &&
        (o.paymentStatus || "UNPAID") !== paymentFilter
      ) {
        return false;
      }
      if (methodFilter !== "ALL" && o.paymentMethod !== methodFilter) {
        return false;
      }
      if (q) {
        const hay = [
          o.orderCode,
          o.customerName,
          o.customerPhone,
          o.shippingAddress,
          o.note,
          o.items.map((it) => it.titleSnapshot).join(" "),
        ]
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [orders, search, statusFilter, paymentFilter, methodFilter]);

  const hasFilter =
    Boolean(search.trim()) ||
    statusFilter !== "ALL" ||
    paymentFilter !== "ALL" ||
    methodFilter !== "ALL";

  const resetFilters = () => {
    setSearch("");
    setStatusFilter("ALL");
    setPaymentFilter("ALL");
    setMethodFilter("ALL");
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await fetch(
        `/api/orders/${encodeURIComponent(deleteTarget.id)}`,
        { method: "DELETE", credentials: "include" }
      );
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        notify("err", data?.error || "Không thể xóa đơn hàng.");
        return;
      }
      notify("ok", `Đã xóa đơn hàng #${deleteTarget.orderCode}.`);
      onOrdersDeleted([deleteTarget.id]);
      setSelectedIds((prev) => prev.filter((id) => id !== deleteTarget.id));
      if (detailOrder?.id === deleteTarget.id) setDetailOrder(null);
      setDeleteTarget(null);
    } catch {
      notify("err", "Lỗi kết nối khi xóa đơn hàng.");
    } finally {
      setDeleting(false);
    }
  };

  const handleConfirmBulkDelete = async () => {
    if (selectedIds.length === 0) return;
    setDeleting(true);
    try {
      const res = await fetch("/api/admin/orders/bulk-delete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ ids: selectedIds }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        notify("err", data?.error || "Không thể xóa hàng loạt đơn hàng.");
        return;
      }
      notify(
        "ok",
        `Đã xóa ${data?.deletedCount ?? selectedIds.length} đơn hàng đã chọn.`
      );
      onOrdersDeleted(selectedIds);
      setSelectedIds([]);
      setBulkDeleteOpen(false);
    } catch {
      notify("err", "Lỗi kết nối khi xóa hàng loạt đơn hàng.");
    } finally {
      setDeleting(false);
    }
  };

  const activeDetailOrder = detailOrder
    ? orders.find((o) => o.id === detailOrder.id) || detailOrder
    : null;

  const [tablePage, setTablePage] = useState(1);
  const [tablePageSize, setTablePageSize] = useState(15);

  const columns: ColumnsType<AdminOrderRow> = [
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
      title: "Mã đơn & Thời gian",
      key: "orderCode",
      width: 175,
      sorter: (a, b) =>
        new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(),
      render: (_, o) => (
        <div className="space-y-1">
          <div className="font-hud text-xs font-extrabold text-[var(--amber)]">
            #{o.orderCode}
          </div>
          <div className="text-[11px] text-[var(--muted)] whitespace-nowrap">
            {formatDateTimeVi(o.createdAt)}
          </div>
          <Tag
            color={o.paymentMethod === "BANK_TRANSFER" ? "cyan" : "default"}
            className="!m-0 text-[10px]"
          >
            {o.paymentMethod === "BANK_TRANSFER" ? "VietQR CK" : "COD"}
          </Tag>
        </div>
      ),
    },
    {
      title: "Khách hàng & Giao nhận",
      key: "customer",
      width: 240,
      render: (_, o) => (
        <div className="space-y-1 text-xs">
          <div className="font-bold text-[var(--text)]">{o.customerName}</div>
          <div>
            <a
              href={`tel:${o.customerPhone}`}
              className="inline-flex items-center gap-1 font-hud text-[11px] font-bold text-[var(--teal)] hover:underline"
            >
              <Phone className="h-3 w-3" />
              {o.customerPhone}
            </a>
          </div>
          <div className="text-[11px] text-[var(--muted)] line-clamp-2">
            {o.deliveryMethod === "SHOP_PICKUP"
              ? "Nhận tại shop"
              : `${getDeliveryMethodLabel(o.deliveryMethod)}: ${o.shippingAddress}`}
          </div>
          {o.note && (
            <div className="text-[11px] text-[var(--cyan)] line-clamp-1">
              Ghi chú: {o.note}
            </div>
          )}
        </div>
      ),
    },
    {
      title: "Sản phẩm & Tổng tiền",
      key: "items",
      sorter: (a, b) => a.totalAmount - b.totalAmount,
      render: (_, o) => (
        <div className="space-y-1.5 text-xs">
          {o.items.slice(0, 2).map((it) => {
            const inner = (
              <div className="flex items-center gap-2 min-w-0 group">
                {it.laptop?.coverImageUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={it.laptop.coverImageUrl}
                    alt={it.titleSnapshot}
                    loading="lazy"
                    className="h-8 w-11 shrink-0 rounded border border-[var(--border)] object-cover bg-black/30"
                  />
                ) : (
                  <span className="flex h-8 w-11 shrink-0 items-center justify-center rounded border border-[var(--border)] bg-[var(--surface-2)] text-[var(--muted)]">
                    <Laptop className="h-3.5 w-3.5" />
                  </span>
                )}
                <Tooltip title={`${it.titleSnapshot} (x${it.quantity})`}>
                  <span className="text-[var(--text)] group-hover:text-[var(--cyan)] transition-colors truncate flex-1 min-w-0">
                    {it.titleSnapshot} (x{it.quantity})
                  </span>
                </Tooltip>
                {it.laptop?.slug && (
                  <ExternalLink className="h-3 w-3 shrink-0 text-[var(--cyan)] opacity-70 group-hover:opacity-100" />
                )}
              </div>
            );
            return it.laptop?.slug ? (
              <Link
                key={it.id}
                href={`/laptop/${it.laptop.slug}`}
                target="_blank"
                className="block"
              >
                {inner}
              </Link>
            ) : (
              <div key={it.id}>{inner}</div>
            );
          })}
          {o.items.length > 2 && (
            <div className="text-[10.5px] text-[var(--muted)]">
              + {o.items.length - 2} sản phẩm khác...
            </div>
          )}
          <div className="font-hud text-xs font-extrabold text-[var(--amber)] pt-0.5">
            {formatVnd(o.totalAmount)}
          </div>
          {o.couponCode && (o.discountAmount ?? 0) > 0 && (
            <div className="text-[10.5px] text-emerald-400">
              Mã {o.couponCode}: -{formatVnd(o.discountAmount || 0)}
            </div>
          )}
        </div>
      ),
    },
    {
      title: "Thanh toán",
      key: "payment",
      width: 215,
      render: (_, o) => {
        const meta = getPaymentStatusMeta(o.paymentStatus);
        return (
          <div className="space-y-1.5">
            <span
              className={`inline-block rounded-full border px-2 py-0.5 font-hud text-[10px] font-bold ${meta.badgeClass}`}
            >
              {meta.label}
            </span>
            <Select
              size="small"
              value={o.paymentStatus || "UNPAID"}
              onChange={(val) => onOrderAction(o.id, { paymentStatus: val })}
              className="!w-full"
              options={[
                { value: "UNPAID", label: "Chờ thanh toán" },
                { value: "CUSTOMER_REPORTED", label: "Khách báo đã CK" },
                { value: "PAYMENT_ISSUE", label: "Chưa nhận tiền / Lỗi" },
                { value: "DEPOSIT_PAID", label: "Đã nhận cọc COD" },
                { value: "PAID", label: "Đã thanh toán đủ" },
              ]}
            />
          </div>
        );
      },
    },
    {
      title: "Tiến độ đơn",
      key: "status",
      width: 155,
      render: (_, o) => (
        <Select
          size="small"
          value={o.status}
          onChange={(val) => onOrderAction(o.id, { status: val })}
          className="!w-full"
          options={[
            { value: "NEW", label: "Mới đặt" },
            { value: "CONFIRMED", label: "Đã xác nhận" },
            { value: "SHIPPING", label: "Đang giao" },
            { value: "COMPLETED", label: "Hoàn thành" },
            { value: "CANCELLED", label: "Đã hủy" },
          ]}
        />
      ),
    },
    {
      title: "Thao tác",
      key: "actions",
      width: 150,
      align: "right",
      render: (_, o) => (
        <div className="flex items-center justify-end gap-1.5 whitespace-nowrap">
          <button
            type="button"
            onClick={() => setDetailOrder(o)}
            className="inline-flex h-7 shrink-0 items-center gap-1 rounded-lg border border-cyan-400/45 bg-cyan-500/10 px-2.5 font-hud text-[11px] font-bold text-[var(--cyan)] hover:bg-cyan-500/20 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Eye className="h-3 w-3 shrink-0" />
            Chi tiết
          </button>
          <button
            type="button"
            onClick={() => setDeleteTarget(o)}
            aria-label={`Xóa đơn #${o.orderCode}`}
            className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-red-500/40 bg-red-500/10 text-red-400 hover:bg-red-500/20 transition-colors cursor-pointer"
          >
            <Trash2 className="h-3.5 w-3.5 shrink-0" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-3">
          <h2 className="font-hud text-lg font-bold text-[var(--text)] flex items-center gap-2">
            <ShoppingBag className="h-5 w-5 text-[var(--amber)]" />
            Đơn hàng khách đặt ({orders.length})
          </h2>
          {hasFilter && (
            <span className="text-xs text-[var(--muted)]">
              Đang khớp:{" "}
              <strong className="text-[var(--amber)]">
                {filteredOrders.length}
              </strong>{" "}
              đơn hàng
            </span>
          )}
        </div>
        <button
          type="button"
          onClick={onReload}
          disabled={reloading}
          className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-400/45 bg-cyan-500/12 px-3 py-1.5 font-hud text-xs font-bold text-[var(--cyan)] hover:bg-cyan-500/20 disabled:opacity-60 transition-colors cursor-pointer"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${reloading ? "animate-spin" : ""}`} />
          {reloading ? "Đang tải..." : "Tải lại"}
        </button>
      </div>

      {/* 4 KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="hud-frame hud-chamfer p-3.5">
          <div className="font-hud text-xs text-[var(--muted)] flex items-center gap-1.5">
            <ShoppingBag className="h-3.5 w-3.5 text-[var(--cyan)]" /> Tổng đơn hàng
          </div>
          <div className="mt-1 font-hud text-2xl font-bold text-[var(--cyan)]">
            {summary.total}
          </div>
        </div>
        <div className="hud-frame hud-chamfer p-3.5">
          <div className="font-hud text-xs text-[var(--muted)] flex items-center gap-1.5">
            <CheckCircle2 className="h-3.5 w-3.5 text-[var(--amber)]" /> Đơn mới chờ xử lý
          </div>
          <div className="mt-1 font-hud text-2xl font-bold text-[var(--amber)]">
            {summary.newCount}
          </div>
        </div>
        <div className="hud-frame hud-chamfer p-3.5">
          <div className="font-hud text-xs text-[var(--muted)] flex items-center gap-1.5">
            <Truck className="h-3.5 w-3.5 text-purple-400" /> Đang xác nhận / giao
          </div>
          <div className="mt-1 font-hud text-2xl font-bold text-purple-400">
            {summary.activeCount}
          </div>
        </div>
        <div className="hud-frame hud-chamfer p-3.5">
          <div className="font-hud text-xs text-[var(--muted)] flex items-center gap-1.5">
            <TrendingUp className="h-3.5 w-3.5 text-[var(--teal)]" /> Doanh thu hợp lệ
          </div>
          <div className="mt-1 font-hud text-xl sm:text-2xl font-bold text-[var(--teal)] truncate">
            {formatVnd(summary.revenue)}
          </div>
        </div>
      </div>

      {/* Filter Toolbar */}
      <div className="hud-frame rounded-xl p-3.5 space-y-2.5">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-2.5">
          <div className="lg:col-span-4">
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              prefix={<Search className="h-3.5 w-3.5 text-[var(--muted)]" />}
              placeholder="Tìm mã đơn, tên khách, SĐT, tên máy..."
              allowClear
            />
          </div>
          <div className="lg:col-span-3">
            <Select
              value={statusFilter}
              onChange={(val) => setStatusFilter(val)}
              className="!w-full"
              options={[
                { value: "ALL", label: "Tiến độ: Tất cả" },
                { value: "NEW", label: "Mới đặt" },
                { value: "CONFIRMED", label: "Đã xác nhận" },
                { value: "SHIPPING", label: "Đang giao" },
                { value: "COMPLETED", label: "Hoàn thành" },
                { value: "CANCELLED", label: "Đã hủy" },
              ]}
            />
          </div>
          <div className="lg:col-span-3">
            <Select
              value={paymentFilter}
              onChange={(val) => setPaymentFilter(val)}
              className="!w-full"
              options={[
                { value: "ALL", label: "Thanh toán: Tất cả" },
                { value: "UNPAID", label: "Chờ thanh toán" },
                { value: "CUSTOMER_REPORTED", label: "Khách báo đã CK" },
                { value: "PAYMENT_ISSUE", label: "Chưa nhận được tiền / Lỗi CK" },
                { value: "DEPOSIT_PAID", label: "Đã nhận cọc COD" },
                { value: "PAID", label: "Đã thanh toán đủ" },
              ]}
            />
          </div>
          <div className="lg:col-span-2">
            <Select
              value={methodFilter}
              onChange={(val) => setMethodFilter(val)}
              className="!w-full"
              options={[
                { value: "ALL", label: "Mọi PT" },
                { value: "COD", label: "COD" },
                { value: "BANK_TRANSFER", label: "VietQR CK" },
              ]}
            />
          </div>
        </div>

        {hasFilter && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border)]/60 pt-2 text-xs">
            <span className="text-[var(--muted)]">
              Tìm thấy{" "}
              <strong className="text-[var(--amber)]">
                {filteredOrders.length}
              </strong>{" "}
              đơn hàng phù hợp
            </span>
            <button
              type="button"
              onClick={resetFilters}
              className="rounded-lg border border-[var(--red)]/40 bg-[var(--red)]/10 px-2.5 py-1 font-hud text-[11px] text-[var(--red)] hover:bg-[var(--red)]/20 cursor-pointer"
            >
              Xóa bộ lọc
            </button>
          </div>
        )}
      </div>

      {/* Bulk Selection Bar */}
      <BulkSelectionBar
        selectedCount={selectedIds.length}
        itemLabel="đơn hàng"
        onClear={() => setSelectedIds([])}
        onBulkDelete={() => setBulkDeleteOpen(true)}
        deleting={deleting}
      />

      {/* AntD Table */}
      <div className="hud-frame rounded-xl overflow-hidden p-2 sm:p-3">
        <Table<AdminOrderRow>
          rowKey="id"
          size="middle"
          tableLayout="fixed"
          loading={reloading}
          columns={columns}
          dataSource={filteredOrders}
          rowSelection={{
            columnWidth: 28,
            selectedRowKeys: selectedIds,
            onChange: (keys) => setSelectedIds(keys.map(String)),
          }}
          scroll={{ x: 1080 }}
          pagination={{
            current: tablePage,
            pageSize: tablePageSize,
            showSizeChanger: true,
            pageSizeOptions: ["15", "30", "50", "100"],
            showTotal: (total, range) =>
              `Hiển thị ${range[0]}–${range[1]} trong ${total} đơn hàng`,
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
              orders.length === 0
                ? "Chưa có đơn hàng nào."
                : "Không có đơn hàng nào khớp bộ lọc.",
          }}
        />
      </div>

      {/* Order Detail Modal */}
      <Modal
        open={Boolean(activeDetailOrder)}
        onCancel={() => setDetailOrder(null)}
        footer={null}
        width={760}
        title={
          activeDetailOrder ? (
            <span className="font-hud text-sm font-bold text-[var(--text)]">
              Chi tiết đơn hàng{" "}
              <span className="text-[var(--amber)]">
                #{activeDetailOrder.orderCode}
              </span>
            </span>
          ) : null
        }
      >
        {activeDetailOrder && (
          <div className="space-y-4 pt-2 text-xs">
            {/* Customer & Delivery */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] p-3.5">
              <div className="space-y-1">
                <div className="font-hud text-[11px] font-bold uppercase text-[var(--cyan)]">
                  Thông tin khách hàng
                </div>
                <div className="font-bold text-sm text-[var(--text)]">
                  {activeDetailOrder.customerName}
                </div>
                <div>
                  <a
                    href={`tel:${activeDetailOrder.customerPhone}`}
                    className="inline-flex items-center gap-1 font-hud font-bold text-[var(--teal)] underline"
                  >
                    <Phone className="h-3 w-3" /> {activeDetailOrder.customerPhone}
                  </a>
                </div>
                <div className="text-[var(--muted)]">
                  {activeDetailOrder.deliveryMethod === "SHOP_PICKUP"
                    ? "Nhận tại shop"
                    : `${getDeliveryMethodLabel(activeDetailOrder.deliveryMethod)}: ${activeDetailOrder.shippingAddress}`}
                </div>
                {activeDetailOrder.note && (
                  <div className="text-[var(--cyan)]">
                    Ghi chú: {activeDetailOrder.note}
                  </div>
                )}
              </div>

              <div className="space-y-1.5">
                <div className="font-hud text-[11px] font-bold uppercase text-[var(--amber)]">
                  Thanh toán &amp; Tổng tiền
                </div>
                <div>
                  Phương thức:{" "}
                  <strong className="text-[var(--text)]">
                    {activeDetailOrder.paymentMethod === "BANK_TRANSFER"
                      ? "Chuyển khoản VietQR"
                      : "COD"}
                  </strong>
                </div>
                {activeDetailOrder.paymentMethod === "COD" &&
                  (activeDetailOrder.depositAmount ?? 0) > 0 && (
                    <div className="text-[var(--amber)]">
                      Yêu cầu cọc giao hàng:{" "}
                      {formatVnd(activeDetailOrder.depositAmount || 0)}
                    </div>
                  )}
                {activeDetailOrder.couponCode &&
                  (activeDetailOrder.discountAmount ?? 0) > 0 && (
                    <div className="text-emerald-400">
                      Mã giảm {activeDetailOrder.couponCode}: -
                      {formatVnd(activeDetailOrder.discountAmount || 0)}
                    </div>
                  )}
                <div className="font-hud text-base font-extrabold text-[var(--amber)]">
                  Tổng: {formatVnd(activeDetailOrder.totalAmount)}
                </div>
              </div>
            </div>

            {/* Items */}
            <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-2)] p-3.5 space-y-2">
              <div className="font-hud text-[11px] font-bold uppercase text-[var(--cyan)]">
                Sản phẩm trong đơn ({activeDetailOrder.items.length})
              </div>
              {activeDetailOrder.items.map((it) => (
                <div
                  key={it.id}
                  className="border-b border-[var(--border)] last:border-0 pb-2 last:pb-0"
                >
                  <div className="flex items-center justify-between gap-2 font-semibold text-[var(--text)]">
                    <span>
                      • {it.titleSnapshot} (x{it.quantity})
                    </span>
                    <span className="text-[var(--amber)] shrink-0">
                      {formatVnd(it.priceSnapshot)}
                    </span>
                  </div>
                  {it.upgradeSummary && (
                    <div className="pl-3 text-[11px] text-[var(--cyan)] mt-0.5">
                      + Nâng cấp: {it.upgradeSummary}
                      {it.unitExtraPrice
                        ? ` (+${formatVnd(it.unitExtraPrice)}/máy)`
                        : ""}
                    </div>
                  )}
                </div>
              ))}
            </div>

            {/* Quick Payment Confirm Actions */}
            {activeDetailOrder.status !== "CANCELLED" &&
              (activeDetailOrder.paymentStatus === "UNPAID" ||
                activeDetailOrder.paymentStatus === "CUSTOMER_REPORTED" ||
                activeDetailOrder.paymentStatus === "PAYMENT_ISSUE" ||
                !activeDetailOrder.paymentStatus) && (
                <div className="flex flex-wrap gap-2">
                  {(activeDetailOrder.paymentMethod === "COD" ||
                    (activeDetailOrder.depositAmount ?? 0) > 0) && (
                    <button
                      type="button"
                      onClick={() =>
                        onOrderAction(activeDetailOrder.id, {
                          paymentStatus: "DEPOSIT_PAID",
                          status:
                            activeDetailOrder.status === "NEW"
                              ? "CONFIRMED"
                              : activeDetailOrder.status,
                        })
                      }
                      className="rounded-lg border border-emerald-400/50 bg-emerald-500/15 px-3 py-1.5 font-hud text-[11px] font-bold text-emerald-300 hover:bg-emerald-500/25 cursor-pointer"
                    >
                      ✓ Xác nhận đã nhận cọc
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() =>
                      onOrderAction(activeDetailOrder.id, {
                        paymentStatus: "PAID",
                        status:
                          activeDetailOrder.status === "NEW"
                            ? "CONFIRMED"
                            : activeDetailOrder.status,
                      })
                    }
                    className="rounded-lg border border-cyan-400/50 bg-cyan-500/15 px-3 py-1.5 font-hud text-[11px] font-bold text-[var(--cyan)] hover:bg-cyan-500/25 cursor-pointer"
                  >
                    ✓ Xác nhận đã thanh toán đủ
                  </button>
                  {activeDetailOrder.paymentStatus === "CUSTOMER_REPORTED" && (
                    <button
                      type="button"
                      onClick={() =>
                        onOrderAction(activeDetailOrder.id, {
                          paymentStatus: "PAYMENT_ISSUE",
                        })
                      }
                      className="rounded-lg border border-red-400/50 bg-red-500/15 px-3 py-1.5 font-hud text-[11px] font-bold text-red-300 hover:bg-red-500/25 cursor-pointer"
                    >
                      ⚠ Chưa nhận được tiền / Lỗi CK
                    </button>
                  )}
                </div>
              )}

            {/* Integrations retry */}
            <div className="flex flex-wrap items-center gap-3 border-t border-[var(--border)] pt-3 text-[11px]">
              <span className="text-[var(--muted)]">
                Google Sheets:{" "}
                <strong
                  className={
                    activeDetailOrder.sheetsStatus === "SENT"
                      ? "text-[var(--teal)]"
                      : "text-[var(--amber)]"
                  }
                >
                  {activeDetailOrder.sheetsStatus}
                </strong>
              </span>
              <button
                type="button"
                onClick={() =>
                  onOrderAction(activeDetailOrder.id, { action: "retry_sheets" })
                }
                className="inline-flex items-center gap-1 rounded border border-[var(--border)] px-2 py-1 text-[var(--cyan)] hover:border-cyan-400 cursor-pointer"
              >
                <RefreshCw className="h-3 w-3" /> Đồng bộ Sheets
              </button>

              <span className="text-[var(--muted)] ml-2">
                Báo điện thoại:{" "}
                <strong
                  className={
                    activeDetailOrder.notifyStatus === "SENT"
                      ? "text-[var(--teal)]"
                      : "text-[var(--amber)]"
                  }
                >
                  {activeDetailOrder.notifyStatus}
                </strong>
              </span>
              <button
                type="button"
                onClick={() =>
                  onOrderAction(activeDetailOrder.id, { action: "retry_notify" })
                }
                className="inline-flex items-center gap-1 rounded border border-[var(--border)] px-2 py-1 text-[var(--cyan)] hover:border-cyan-400 cursor-pointer"
              >
                <Send className="h-3 w-3" /> Gửi lại TB
              </button>
            </div>
          </div>
        )}
      </Modal>

      <DeleteConfirmModal
        open={Boolean(deleteTarget)}
        title={`Xóa đơn hàng #${deleteTarget?.orderCode || ""}?`}
        description="Đơn hàng và các sản phẩm trong đơn này sẽ bị xóa vĩnh viễn khỏi hệ thống."
        loading={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
      />

      <DeleteConfirmModal
        open={bulkDeleteOpen}
        title={`Xóa ${selectedIds.length} đơn hàng đã chọn?`}
        description="Các đơn hàng đã chọn sẽ bị xóa vĩnh viễn khỏi hệ thống."
        loading={deleting}
        onCancel={() => setBulkDeleteOpen(false)}
        onConfirm={handleConfirmBulkDelete}
      />
    </div>
  );
}

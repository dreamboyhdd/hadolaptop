"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { Input, Modal, Select, Table, Tag, Tooltip } from "antd";
import type { ColumnsType } from "antd/es/table";
import {
  CheckCircle2,
  Download,
  ExternalLink,
  Eye,
  Laptop,
  Phone,
  Plus,
  Printer,
  RefreshCw,
  Save,
  Search,
  Send,
  ShieldCheck,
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
    laptopId?: string | null;
    titleSnapshot: string;
    priceSnapshot: number;
    quantity: number;
    upgradeSummary?: string;
    unitExtraPrice?: number;
    serialNumber?: string;
    warrantyMonths?: number;
    warrantyExpiresAt?: Date | string | null;
    warrantyNotes?: string;
    laptop?: {
      slug: string;
      coverImageUrl: string | null;
      title: string;
    } | null;
  }>;
}

export interface PosLaptopOption {
  id: string;
  title: string;
  price: number;
  costPrice?: number;
  serialNumber?: string;
  status: string;
}

export function AdminOrdersPanel({
  orders,
  laptops = [],
  storeName = "Hado Laptop Gaming",
  storePhone = "0817762211",
  storeAddress = "30/7 Nguyễn Hiến Lê, Phường 13, Tân Bình",
  canViewProfit = true,
  canDeleteCritical = true,
  reloading,
  onReload,
  onOrderAction,
  onOrdersDeleted,
  notify,
}: {
  orders: AdminOrderRow[];
  laptops?: PosLaptopOption[];
  storeName?: string;
  storePhone?: string;
  storeAddress?: string;
  canViewProfit?: boolean;
  canDeleteCritical?: boolean;
  reloading: boolean;
  onReload: () => Promise<void> | void;
  onOrderAction: (
    orderId: string,
    payload: {
      status?: string;
      paymentStatus?: string;
      action?: "retry_sheets" | "retry_notify";
      itemWarranty?: {
        itemId: string;
        serialNumber?: string;
        warrantyMonths?: number;
        warrantyNotes?: string;
      };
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
  const [posOpen, setPosOpen] = useState(false);
  const [posSubmitting, setPosSubmitting] = useState(false);
  const [posForm, setPosForm] = useState({
    laptopId: "",
    customerName: "",
    customerPhone: "",
    serialNumber: "",
    warrantyMonths: 12,
    upgradeSummary: "",
    unitExtraPrice: 0,
    discountAmount: 0,
    paymentMethod: "CASH" as "CASH" | "BANK_TRANSFER" | "COD",
    note: "",
  });
  const [warrantyEdits, setWarrantyEdits] = useState<
    Record<string, { serialNumber: string; warrantyMonths: number; warrantyNotes: string }>
  >({});
  const [savingWarrantyId, setSavingWarrantyId] = useState<string | null>(null);
  const [bulkDeleteOpen, setBulkDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const summary = useMemo(() => {
    const newCount = orders.filter((o) => o.status === "NEW").length;
    const activeCount = orders.filter(
      (o) => o.status === "CONFIRMED" || o.status === "SHIPPING"
    ).length;
    const validOrders = orders.filter((o) => o.status !== "CANCELLED");
    const revenue = validOrders.reduce((s, o) => s + o.totalAmount, 0);
    const costMap = new Map<string, number>();
    for (const l of laptops) {
      if (l.costPrice && l.costPrice > 0) costMap.set(l.id, l.costPrice);
    }
    let totalCost = 0;
    let costedItems = 0;
    for (const o of validOrders) {
      for (const it of o.items) {
        const c = it.laptopId ? costMap.get(it.laptopId) : undefined;
        if (c && c > 0) {
          totalCost += c * it.quantity;
          costedItems += it.quantity;
        }
      }
    }
    const estimatedProfit = costedItems > 0 ? revenue - totalCost : null;
    return { total: orders.length, newCount, activeCount, revenue, estimatedProfit };
  }, [orders, laptops]);

  const handleExportCsv = () => {
    const escapeCsv = (val: unknown) => {
      const s = String(val ?? "").replace(/"/g, '""');
      return `"${s}"`;
    };
    const header = [
      "Mã đơn",
      "Ngày tạo",
      "Khách hàng",
      "SĐT",
      "Sản phẩm",
      "Serial",
      "Phương thức TT",
      "Trạng thái TT",
      "Tiến độ",
      "Giảm giá",
      "Tổng tiền",
    ];
    const rows = filteredOrders.map((o) => [
      o.orderCode,
      formatDateTimeVi(o.createdAt),
      o.customerName,
      o.customerPhone,
      o.items.map((i) => `${i.titleSnapshot} (x${i.quantity})`).join(" | "),
      o.items.map((i) => i.serialNumber || "").filter(Boolean).join(" | "),
      o.paymentMethod,
      o.paymentStatus || "UNPAID",
      o.status,
      o.discountAmount || 0,
      o.totalAmount,
    ]);
    const csvContent =
      "\uFEFF" +
      [header, ...rows].map((row) => row.map(escapeCsv).join(",")).join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `don-hang-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    notify("ok", `Đã xuất ${filteredOrders.length} đơn hàng ra CSV!`);
  };

  const handleCreatePosOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!posForm.laptopId || !posForm.customerName.trim() || !posForm.customerPhone.trim()) {
      notify("err", "Vui lòng chọn máy và nhập tên, SĐT khách hàng.");
      return;
    }
    setPosSubmitting(true);
    try {
      const res = await fetch("/api/admin/orders/pos", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(posForm),
      });
      const data = await res.json();
      if (!res.ok) {
        notify("err", data.error || "Không thể tạo đơn tại quầy");
      } else {
        notify("ok", `Đã tạo đơn tại quầy #${data.order.orderCode}!`);
        setPosOpen(false);
        setPosForm({
          laptopId: "",
          customerName: "",
          customerPhone: "",
          serialNumber: "",
          warrantyMonths: 12,
          upgradeSummary: "",
          unitExtraPrice: 0,
          discountAmount: 0,
          paymentMethod: "CASH",
          note: "",
        });
        await onReload();
      }
    } catch {
      notify("err", "Lỗi kết nối máy chủ");
    } finally {
      setPosSubmitting(false);
    }
  };

  const handlePrintInvoice = (order: AdminOrderRow) => {
    const win = window.open("", "_blank", "width=820,height=900");
    if (!win) {
      notify("err", "Trình duyệt chặn popup in phiếu. Hãy cho phép popup.");
      return;
    }
    const itemsHtml = order.items
      .map(
        (it, idx) => `
      <tr>
        <td>${idx + 1}</td>
        <td>
          <strong>${it.titleSnapshot}</strong>
          ${it.upgradeSummary ? `<br/><small>+ Nâng cấp: ${it.upgradeSummary}</small>` : ""}
          ${it.serialNumber ? `<br/><small>Serial: <b>${it.serialNumber}</b></small>` : ""}
        </td>
        <td style="text-align:center">${it.warrantyMonths || 12} tháng</td>
        <td style="text-align:center">${it.quantity}</td>
        <td style="text-align:right">${formatVnd(it.priceSnapshot + (it.unitExtraPrice || 0))}</td>
      </tr>`
      )
      .join("");

    win.document.write(`<!doctype html>
<html lang="vi">
<head>
  <meta charset="utf-8" />
  <title>Phiếu Bán Hàng & Bảo Hành #${order.orderCode}</title>
  <style>
    body { font-family: Arial, sans-serif; color: #111; max-width: 740px; margin: 24px auto; font-size: 13px; line-height: 1.5; }
    .head { display: flex; justify-content: space-between; border-bottom: 2px solid #111; padding-bottom: 12px; margin-bottom: 16px; }
    h1 { font-size: 18px; margin: 0 0 4px; text-transform: uppercase; }
    table { width: 100%; border-collapse: collapse; margin: 14px 0; }
    th, td { border: 1px solid #ccc; padding: 8px; text-align: left; vertical-align: top; }
    th { background: #f3f4f6; }
    .total { text-align: right; font-size: 16px; font-weight: bold; margin-top: 8px; }
    .notes { margin-top: 16px; padding: 10px; background: #f9fafb; border: 1px solid #e5e7eb; font-size: 12px; }
    .sign { display: flex; justify-content: space-between; margin-top: 36px; text-align: center; }
    @media print { button { display: none; } }
  </style>
</head>
<body>
  <div class="head">
    <div>
      <h1>${storeName}</h1>
      <div>Địa chỉ: ${storeAddress}</div>
      <div>Hotline: ${storePhone}</div>
    </div>
    <div style="text-align:right">
      <strong>PHIẾU BÁN HÀNG &amp; BẢO HÀNH</strong><br/>
      Mã đơn: <b>#${order.orderCode}</b><br/>
      Ngày: ${formatDateTimeVi(order.createdAt)}
    </div>
  </div>
  <div>
    <strong>Khách hàng:</strong> ${order.customerName} — <strong>SĐT:</strong> ${order.customerPhone}<br/>
    <strong>Hình thức:</strong> ${getDeliveryMethodLabel(order.deliveryMethod)} ${order.shippingAddress ? `(${order.shippingAddress})` : ""}
  </div>
  <table>
    <thead>
      <tr>
        <th style="width:36px">#</th>
        <th>Tên máy / Serial / Nâng cấp</th>
        <th style="width:85px;text-align:center">Bảo hành</th>
        <th style="width:45px;text-align:center">SL</th>
        <th style="width:120px;text-align:right">Thành tiền</th>
      </tr>
    </thead>
    <tbody>${itemsHtml}</tbody>
  </table>
  ${(order.discountAmount ?? 0) > 0 ? `<div style="text-align:right">Giảm giá: -${formatVnd(order.discountAmount || 0)}</div>` : ""}
  <div class="total">TỔNG THANH TOÁN: ${formatVnd(order.totalAmount)}</div>
  <div class="notes">
    <strong>Quy định bảo hành điện tử:</strong><br/>
    • Bao test đổi trả / hoàn tiền 100% trong 7 ngày đầu nếu có lỗi phần cứng nhà sản xuất.<br/>
    • Tra cứu bảo hành online theo Số Serial hoặc SĐT tại website mục <b>Tra cứu bảo hành</b>.<br/>
    • Bảo hành không áp dụng với máy rơi vỡ, vào nước, cháy nổ hoặc rách tem bảo hành.
  </div>
  <div class="sign">
    <div><strong>Khách hàng</strong><br/><small>(Ký, ghi rõ họ tên)</small></div>
    <div><strong>Đại diện ${storeName}</strong><br/><small>(Ký, xác nhận)</small></div>
  </div>
  <script>window.onload = function() { window.print(); };</script>
</body>
</html>`);
    win.document.close();
  };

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
          {canDeleteCritical && (
            <button
              type="button"
              onClick={() => setDeleteTarget(o)}
              aria-label={`Xóa đơn #${o.orderCode}`}
              className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-red-500/40 bg-red-500/10 text-red-400 hover:bg-red-500/20 transition-colors cursor-pointer"
            >
              <Trash2 className="h-3.5 w-3.5 shrink-0" />
            </button>
          )}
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
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setPosOpen(true)}
            className="hud-btn-gold hud-chamfer-sm inline-flex items-center gap-1.5 px-3 py-1.5 font-hud text-xs font-bold uppercase cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            Tạo đơn tại quầy (POS)
          </button>
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-400/45 bg-emerald-500/12 px-3 py-1.5 font-hud text-xs font-bold text-emerald-300 hover:bg-emerald-500/20 transition-colors cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" />
            Xuất CSV
          </button>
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
          {canViewProfit && summary.estimatedProfit !== null && (
            <div className="mt-0.5 text-[11px] font-semibold text-emerald-300">
              Lãi ước tính: {formatVnd(summary.estimatedProfit)}
            </div>
          )}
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

            {/* Items + Serial & Warranty Editor */}
            <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-2)] p-3.5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="font-hud text-[11px] font-bold uppercase text-[var(--cyan)]">
                  Sản phẩm &amp; Bảo hành điện tử ({activeDetailOrder.items.length})
                </div>
                <button
                  type="button"
                  onClick={() => handlePrintInvoice(activeDetailOrder)}
                  className="inline-flex items-center gap-1 rounded-lg border border-amber-400/50 bg-amber-500/15 px-2.5 py-1 font-hud text-[11px] font-bold text-[var(--amber)] hover:bg-amber-500/25 cursor-pointer"
                >
                  <Printer className="h-3 w-3" /> In phiếu bán hàng &amp; BH
                </button>
              </div>
              {activeDetailOrder.items.map((it) => {
                const editState = warrantyEdits[it.id] || {
                  serialNumber: it.serialNumber || "",
                  warrantyMonths: it.warrantyMonths || 12,
                  warrantyNotes: it.warrantyNotes || "",
                };
                return (
                  <div
                    key={it.id}
                    className="border-b border-[var(--border)] last:border-0 pb-3 last:pb-0 space-y-2"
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
                      <div className="pl-3 text-[11px] text-[var(--cyan)]">
                        + Nâng cấp: {it.upgradeSummary}
                        {it.unitExtraPrice
                          ? ` (+${formatVnd(it.unitExtraPrice)}/máy)`
                          : ""}
                      </div>
                    )}
                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 pt-1 items-center">
                      <div className="sm:col-span-4">
                        <Input
                          size="small"
                          prefix={<ShieldCheck className="h-3 w-3 text-[var(--cyan)]" />}
                          placeholder="Số Serial / Service Tag"
                          value={editState.serialNumber}
                          onChange={(e) =>
                            setWarrantyEdits((prev) => ({
                              ...prev,
                              [it.id]: { ...editState, serialNumber: e.target.value },
                            }))
                          }
                        />
                      </div>
                      <div className="sm:col-span-3">
                        <Select
                          size="small"
                          className="!w-full"
                          value={editState.warrantyMonths}
                          onChange={(val) =>
                            setWarrantyEdits((prev) => ({
                              ...prev,
                              [it.id]: { ...editState, warrantyMonths: val },
                            }))
                          }
                          options={[
                            { value: 1, label: "BH 1 tháng" },
                            { value: 3, label: "BH 3 tháng" },
                            { value: 6, label: "BH 6 tháng" },
                            { value: 12, label: "BH 12 tháng" },
                            { value: 24, label: "BH 24 tháng" },
                          ]}
                        />
                      </div>
                      <div className="sm:col-span-3">
                        <Input
                          size="small"
                          placeholder="Ghi chú BH / vệ sinh"
                          value={editState.warrantyNotes}
                          onChange={(e) =>
                            setWarrantyEdits((prev) => ({
                              ...prev,
                              [it.id]: { ...editState, warrantyNotes: e.target.value },
                            }))
                          }
                        />
                      </div>
                      <div className="sm:col-span-2 flex justify-end">
                        <button
                          type="button"
                          disabled={savingWarrantyId === it.id}
                          onClick={async () => {
                            setSavingWarrantyId(it.id);
                            try {
                              await onOrderAction(activeDetailOrder.id, {
                                itemWarranty: {
                                  itemId: it.id,
                                  serialNumber: editState.serialNumber,
                                  warrantyMonths: editState.warrantyMonths,
                                  warrantyNotes: editState.warrantyNotes,
                                },
                              });
                            } finally {
                              setSavingWarrantyId(null);
                            }
                          }}
                          className="inline-flex items-center gap-1 rounded bg-cyan-500/20 border border-cyan-400/50 px-2 py-1 text-[11px] font-bold text-[var(--cyan)] hover:bg-cyan-500/30 cursor-pointer"
                        >
                          <Save className="h-3 w-3" />
                          {savingWarrantyId === it.id ? "..." : "Lưu"}
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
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

      <Modal
        open={posOpen}
        onCancel={() => setPosOpen(false)}
        footer={null}
        width={620}
        title={
          <span className="font-hud text-sm font-bold text-[var(--amber)]">
            Tạo đơn bán hàng tại quầy (POS)
          </span>
        }
      >
        <form onSubmit={handleCreatePosOrder} className="space-y-3 pt-2 text-xs">
          <div className="space-y-1">
            <label className="font-bold text-[var(--text)]">Chọn Laptop *</label>
            <Select
              showSearch
              optionFilterProp="label"
              className="!w-full"
              placeholder="Chọn mẫu máy bán tại quầy..."
              value={posForm.laptopId || undefined}
              onChange={(val) => {
                const found = laptops.find((l) => l.id === val);
                setPosForm((prev) => ({
                  ...prev,
                  laptopId: val,
                  serialNumber: found?.serialNumber || prev.serialNumber,
                }));
              }}
              options={laptops
                .filter((l) => l.status !== "HIDDEN")
                .map((l) => ({
                  value: l.id,
                  label: `[${l.status === "AVAILABLE" ? "Sẵn kho" : l.status}] ${l.title} — ${formatVnd(l.price)}`,
                }))}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="font-bold text-[var(--text)]">Tên khách hàng *</label>
              <Input
                value={posForm.customerName}
                onChange={(e) => setPosForm((p) => ({ ...p, customerName: e.target.value }))}
                placeholder="Nguyễn Văn A"
              />
            </div>
            <div className="space-y-1">
              <label className="font-bold text-[var(--text)]">Số điện thoại *</label>
              <Input
                value={posForm.customerPhone}
                onChange={(e) => setPosForm((p) => ({ ...p, customerPhone: e.target.value }))}
                placeholder="090xxxxxxx"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="space-y-1">
              <label className="font-bold text-[var(--text)]">Serial / Service Tag</label>
              <Input
                value={posForm.serialNumber}
                onChange={(e) => setPosForm((p) => ({ ...p, serialNumber: e.target.value }))}
                placeholder="VD: 5CG123456"
              />
            </div>
            <div className="space-y-1">
              <label className="font-bold text-[var(--text)]">Bảo hành</label>
              <Select
                className="!w-full"
                value={posForm.warrantyMonths}
                onChange={(val) => setPosForm((p) => ({ ...p, warrantyMonths: val }))}
                options={[
                  { value: 1, label: "1 tháng" },
                  { value: 3, label: "3 tháng" },
                  { value: 6, label: "6 tháng" },
                  { value: 12, label: "12 tháng" },
                  { value: 24, label: "24 tháng" },
                ]}
              />
            </div>
            <div className="space-y-1">
              <label className="font-bold text-[var(--text)]">Thanh toán</label>
              <Select
                className="!w-full"
                value={posForm.paymentMethod}
                onChange={(val) => setPosForm((p) => ({ ...p, paymentMethod: val }))}
                options={[
                  { value: "CASH", label: "Tiền mặt" },
                  { value: "BANK_TRANSFER", label: "Chuyển khoản" },
                  { value: "COD", label: "COD / Thu hộ" },
                ]}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="space-y-1 sm:col-span-2">
              <label className="font-bold text-[var(--text)]">Gói nâng cấp kèm (nếu có)</label>
              <Input
                value={posForm.upgradeSummary}
                onChange={(e) => setPosForm((p) => ({ ...p, upgradeSummary: e.target.value }))}
                placeholder="VD: Lên RAM 16GB + SSD 512GB"
              />
            </div>
            <div className="space-y-1">
              <label className="font-bold text-[var(--text)]">Tiền nâng cấp (đ)</label>
              <Input
                type="number"
                value={posForm.unitExtraPrice}
                onChange={(e) =>
                  setPosForm((p) => ({ ...p, unitExtraPrice: Number(e.target.value) || 0 }))
                }
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="font-bold text-[var(--text)]">Giảm giá trực tiếp (đ)</label>
              <Input
                type="number"
                value={posForm.discountAmount}
                onChange={(e) =>
                  setPosForm((p) => ({ ...p, discountAmount: Number(e.target.value) || 0 }))
                }
              />
            </div>
            <div className="space-y-1">
              <label className="font-bold text-[var(--text)]">Ghi chú</label>
              <Input
                value={posForm.note}
                onChange={(e) => setPosForm((p) => ({ ...p, note: e.target.value }))}
                placeholder="Khách test tại shop..."
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setPosOpen(false)}
              className="rounded-lg border border-[var(--border)] px-4 py-2 font-hud text-xs font-bold text-[var(--muted)]"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={posSubmitting}
              className="hud-btn-gold hud-chamfer-sm px-5 py-2 font-hud text-xs font-bold uppercase disabled:opacity-60"
            >
              {posSubmitting ? "Đang tạo..." : "Xác nhận tạo đơn & Xuất bảo hành"}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

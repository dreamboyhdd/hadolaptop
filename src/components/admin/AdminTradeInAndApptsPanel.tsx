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
  FileText,
  Mail,
  Phone,
  Plus,
  RefreshCw,
  Repeat,
  Search,
  Send,
  Trash2,
  Wrench,
  X,
} from "lucide-react";
import { BulkSelectionBar } from "./BulkSelectionBar";
import { DeleteConfirmModal } from "./DeleteConfirmModal";
import { formatDateTimeVi, formatVnd, parseJsonSafe } from "@/lib/format";
import { CHARGER_TYPE_LABELS } from "@/lib/trade-in-estimate";
import {
  DEFAULT_EMAIL_TEMPLATES,
  EMAIL_TEMPLATE_PLACEHOLDERS,
  renderEmailTemplateText,
  type EmailTemplateData,
} from "@/lib/email-templates";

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
  customerEmail?: string;
  notifyChannel?: string;
  alertType: string;
  note: string;
  status: string;
  createdAt: string;
}

interface Props {
  notify: (type: "ok" | "err", text: string) => void;
  section?: "all" | "tradein" | "appointments" | "stockalerts";
}

function EmailWebsitePreview({
  alertType,
  productTitle,
  customerName,
  message,
  quotedPriceText,
  coverImageUrl = "/defaults/og-image.png",
  showSampleSpecs = false,
}: {
  alertType: string;
  productTitle: string;
  customerName: string;
  message: string;
  quotedPriceText?: string;
  coverImageUrl?: string;
  showSampleSpecs?: boolean;
}) {
  const badgeMap: Record<string, string> = {
    PRICE_DROP: "BÁO GIÁ ƯU ĐÃI / GIẢM GIÁ",
    BACK_IN_STOCK: "THÔNG BÁO MÁY ĐÃ VỀ KHO",
    NEW_LAPTOP: "THÔNG TIN MÁY MỚI VỀ KHO",
    FLASH_SALE: "FLASH SALE / GIẢM GIÁ MỚI",
  };
  const badge = badgeMap[alertType] || "THÔNG BÁO TỪ HADO LAPTOP";

  return (
    <div
      className="rounded-2xl p-3 sm:p-4 overflow-hidden text-xs"
      style={{
        backgroundColor: "#050b14",
        backgroundImage: "linear-gradient(180deg, #050b14 0%, #0a1628 100%)",
      }}
    >
      <div className="rounded-2xl border border-[#223b5e] bg-[#0b1524] text-[#eef3fb] overflow-hidden shadow-2xl">
      {/* Top Website Header */}
      <div
        className="flex items-center justify-between gap-2 px-4 py-3 border-b border-[#1e3352]"
        style={{
          backgroundColor: "#0e1c30",
          backgroundImage: "linear-gradient(90deg, #0e1c30 0%, #142a4a 50%, #0e1c30 100%)",
        }}
      >
        <div>
          <div className="font-bold text-sm text-[#f2b134]">Hado Laptop Gaming</div>
          <div className="text-[10px] text-[#9cb0cb]">Máy Chất, Giá Mềm, Chiến Game Êm</div>
        </div>
        <div className="flex items-center gap-2.5 text-[10.5px]">
          <span className="text-[#38bdf8] font-bold">Kho máy</span>
          <span className="text-[#cbd5e1]">So sánh</span>
          <span className="text-[#cbd5e1]">Thu cũ</span>
        </div>
      </div>

      {/* Main Body */}
      <div className="p-4 space-y-3">
        <div className="inline-block rounded-full border border-[#285185] bg-[#173154] px-2.5 py-0.5 text-[10px] font-bold tracking-wider text-[#38bdf8]">
          {badge}
        </div>
        <div className="text-base font-extrabold text-[#f2b134] leading-snug">
          {productTitle || "Thông tin báo giá laptop"}
        </div>
        {coverImageUrl && (
          <div className="rounded-xl overflow-hidden border border-[#1e3352] bg-[#09111e]">
            <img
              src={coverImageUrl}
              alt={productTitle || "Sản phẩm"}
              className="w-full max-h-44 object-cover block"
            />
          </div>
        )}
        <div>
          Xin chào <strong>{customerName || "Quý khách"}</strong>,
        </div>
        <div className="whitespace-pre-line leading-relaxed text-[#dbe6f5]">{message}</div>

        {quotedPriceText && (
          <div
            className="rounded-xl border border-[#264975] p-3"
            style={{
              backgroundColor: "#11233c",
              backgroundImage: "linear-gradient(135deg, #11233c 0%, #173257 100%)",
            }}
          >
            <div className="text-[10px] uppercase tracking-wider text-[#9cb0cb] font-bold">
              Giá báo ưu đãi dành riêng cho bạn
            </div>
            <div className="mt-1 flex items-baseline gap-2">
              <span className="text-lg font-extrabold text-[#f2b134]">{quotedPriceText}</span>
              {showSampleSpecs && (
                <span className="text-xs text-[#8aa0bd] line-through">30.000.000đ</span>
              )}
            </div>
          </div>
        )}

        {showSampleSpecs && (
          <div className="rounded-lg border border-[#1e3352] bg-[#0e1c30] divide-y divide-[#192d4a] text-[11px]">
            <div className="flex justify-between px-3 py-1.5">
              <span className="text-[#9cb0cb]">Vi xử lý (CPU)</span>
              <span className="font-bold">Core 5-210H</span>
            </div>
            <div className="flex justify-between px-3 py-1.5">
              <span className="text-[#9cb0cb]">RAM / SSD</span>
              <span className="font-bold">16GB / 512GB NVMe</span>
            </div>
            <div className="flex justify-between px-3 py-1.5">
              <span className="text-[#9cb0cb]">Card đồ họa</span>
              <span className="font-bold">RTX 3050</span>
            </div>
          </div>
        )}

        {/* Action Buttons */}
        <div className="space-y-2 pt-1">
          <div className="rounded-lg bg-[#f2b134] py-2 text-center font-extrabold text-[#09111e]">
            Xem Chi Tiết Máy &amp; Đặt Giữ Máy Ngay
          </div>
          <div className="grid grid-cols-3 gap-1.5 text-[11px] font-bold text-center">
            <div className="rounded-md border border-[#2563eb] bg-[#132640] py-1.5 text-[#38bdf8]">
              Chat Zalo Shop
            </div>
            <div className="rounded-md border border-[#1e3352] bg-[#132640] py-1.5 text-[#eef3fb]">
              Đặt Lịch Test
            </div>
            <div className="rounded-md border border-[#1e3352] bg-[#132640] py-1.5 text-[#eef3fb]">
              So Sánh Máy
            </div>
          </div>
        </div>
      </div>

      {/* Trust Strip */}
      <div className="grid grid-cols-4 gap-1 px-3 py-2 bg-[#0e1c30] border-y border-[#1e3352] text-[10px] text-[#cbd5e1] text-center">
        <span>✓ Test 15 bước</span>
        <span>✓ Bao test 7 ngày</span>
        <span>✓ BH 1–12T</span>
        <span>✓ Freeship 20km</span>
      </div>

      {/* Footer */}
      <div className="px-4 py-3 bg-[#070e19] text-[10.5px] text-[#9cb0cb] leading-relaxed">
        <strong className="text-[#eef3fb]">Hado Laptop Gaming</strong> • 30/7 Nguyễn Hiến Lê, P.13, Tân Bình • Hotline:{" "}
        <span className="text-[#f2b134] font-bold">0817762211</span>
      </div>
      </div>
    </div>
  );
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

export function AdminTradeInAndApptsPanel({ notify, section = "all" }: Props) {
  const [subTab, setSubTab] = useState<"tradein" | "appointments">(
    section === "appointments" ? "appointments" : "tradein"
  );
  const showAll = section === "all";
  const showTradeIn = showAll ? subTab === "tradein" : section === "tradein";
  const showAppointments = showAll ? subTab === "appointments" : section === "appointments";
  const showStockAlerts = showAll || section === "stockalerts";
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
  const [alertTypeFilter, setAlertTypeFilter] = useState<string>("ALL");
  const [broadcastOpen, setBroadcastOpen] = useState(false);
  const [bcType, setBcType] = useState<string>("NEW_LAPTOP");
  const [bcTemplateKey, setBcTemplateKey] = useState<string>("NEW_LAPTOP");
  const [bcProductTitle, setBcProductTitle] = useState<string>("");
  const [bcPrice, setBcPrice] = useState<string>("");
  const [bcSubject, setBcSubject] = useState<string>("");
  const [bcBody, setBcBody] = useState<string>("");
  const [bcOnlyOpen, setBcOnlyOpen] = useState<boolean>(true);
  const [sendingBroadcast, setSendingBroadcast] = useState<boolean>(false);

  const filteredStockAlerts = useMemo(() => {
    if (alertTypeFilter === "ALL") return stockAlerts;
    return stockAlerts.filter((a) => a.alertType === alertTypeFilter);
  }, [stockAlerts, alertTypeFilter]);

  const openBroadcastModal = () => {
    const tpl =
      emailTemplates.find((t) => t.key === "NEW_LAPTOP") ||
      emailTemplates[0] ||
      DEFAULT_EMAIL_TEMPLATES[0];
    setBcType("NEW_LAPTOP");
    setBcTemplateKey(tpl.key);
    setBcProductTitle("");
    setBcPrice("");
    setBcSubject(tpl.subject);
    setBcBody(tpl.body);
    setBcOnlyOpen(true);
    setBroadcastOpen(true);
  };

  const handleSendBroadcast = async () => {
    if (!bcSubject.trim() || !bcBody.trim()) {
      notify("err", "Vui lòng nhập tiêu đề và nội dung email");
      return;
    }
    const numericPrice = bcPrice.replace(/[^\d]/g, "");
    setSendingBroadcast(true);
    try {
      const res = await fetch("/api/admin/stock-alerts/broadcast", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          alertType: bcType,
          onlyOpen: bcOnlyOpen,
          subject: bcSubject.trim(),
          bodyTemplate: bcBody.trim(),
          productTitle: bcProductTitle.trim(),
          quotedPrice: numericPrice ? Number(numericPrice) : null,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        notify("err", data.error || "Không thể gửi email hàng loạt");
      } else {
        const ids: string[] = Array.isArray(data.notifiedIds) ? data.notifiedIds : [];
        if (ids.length > 0) {
          setStockAlerts((prev) =>
            prev.map((x) => (ids.includes(x.id) ? { ...x, status: "NOTIFIED" } : x))
          );
        }
        setBroadcastOpen(false);
        notify("ok", `Đã gửi email tới ${data.sentCount || 0} khách hàng!`);
      }
    } catch {
      notify("err", "Lỗi kết nối khi gửi email hàng loạt");
    } finally {
      setSendingBroadcast(false);
    }
  };
  const [emailTemplates, setEmailTemplates] = useState<EmailTemplateData[]>(DEFAULT_EMAIL_TEMPLATES);
  const [quoteAlert, setQuoteAlert] = useState<StockAlertRow | null>(null);
  const [selectedTemplateKey, setSelectedTemplateKey] = useState<string>("PRICE_DROP");
  const [quoteEmail, setQuoteEmail] = useState("");
  const [quoteSubject, setQuoteSubject] = useState("");
  const [quotePrice, setQuotePrice] = useState("");
  const [quoteMessage, setQuoteMessage] = useState("");
  const [quoteMarkNotified, setQuoteMarkNotified] = useState(true);
  const [quotePreviewHtml, setQuotePreviewHtml] = useState(false);
  const [sendingQuoteEmail, setSendingQuoteEmail] = useState(false);

  const [tplModalOpen, setTplModalOpen] = useState(false);
  const [editingTpl, setEditingTpl] = useState<EmailTemplateData | null>(null);
  const [tplName, setTplName] = useState("");
  const [tplSubject, setTplSubject] = useState("");
  const [tplBody, setTplBody] = useState("");
  const [tplPreviewHtml, setTplPreviewHtml] = useState(false);
  const [savingTpl, setSavingTpl] = useState(false);

  const applyTemplateToQuote = (
    tpl: EmailTemplateData,
    alertRow: StockAlertRow,
    priceRaw: string
  ) => {
    const numericPrice = priceRaw.replace(/[^\d]/g, "");
    const formattedPrice = numericPrice ? formatVnd(Number(numericPrice)) : "Liên hệ";
    const vars = {
      customerName: alertRow.customerName || "bạn",
      productTitle: alertRow.laptopTitle || "Laptop Gaming",
      quotedPrice: formattedPrice,
      storeName: "Hado Laptop Gaming",
      phone: "0817762211",
    };
    setSelectedTemplateKey(tpl.key);
    setQuoteSubject(renderEmailTemplateText(tpl.subject, vars));
    setQuoteMessage(renderEmailTemplateText(tpl.body, vars));
  };

  const openQuoteEmailModal = (row: StockAlertRow) => {
    const targetKey = row.alertType === "PRICE_DROP" ? "PRICE_DROP" : "BACK_IN_STOCK";
    const tpl =
      emailTemplates.find((t) => t.key === targetKey) ||
      emailTemplates[0] ||
      DEFAULT_EMAIL_TEMPLATES[0];
    setQuoteAlert(row);
    setQuoteEmail(row.customerEmail || "");
    setQuotePrice("");
    setQuotePreviewHtml(false);
    setQuoteMarkNotified(true);
    applyTemplateToQuote(tpl, row, "");
  };

  const openTemplateManager = (tpl?: EmailTemplateData) => {
    const target = tpl || emailTemplates[0] || DEFAULT_EMAIL_TEMPLATES[0];
    setEditingTpl(target);
    setTplName(target.name);
    setTplSubject(target.subject);
    setTplBody(target.body);
    setTplPreviewHtml(false);
    setTplModalOpen(true);
  };

  const handleCreateNewTemplateMode = () => {
    setEditingTpl({
      key: "",
      name: "",
      subject: "[Hado Laptop] Thông báo ưu đãi: {{productTitle}}",
      body: "Xin chào {{customerName}},\n\nShop gửi bạn thông tin ưu đãi cho mẫu {{productTitle}}.\nGiá ưu đãi: {{quotedPrice}}.\nLiên hệ Zalo {{phone}} để được giữ máy nhé!",
      isDefault: false,
    });
    setTplName("");
    setTplSubject("[Hado Laptop] Thông báo ưu đãi: {{productTitle}}");
    setTplBody(
      "Xin chào {{customerName}},\n\nShop gửi bạn thông tin ưu đãi cho mẫu {{productTitle}}.\nGiá ưu đãi: {{quotedPrice}}.\nLiên hệ Zalo {{phone}} để được giữ máy nhé!"
    );
  };

  const handleSaveTemplate = async () => {
    if (!tplName.trim() || !tplSubject.trim() || !tplBody.trim()) {
      notify("err", "Vui lòng nhập đủ tên, tiêu đề và nội dung template");
      return;
    }
    setSavingTpl(true);
    try {
      const isUpdate = Boolean(editingTpl?.id);
      const res = await fetch("/api/admin/email-templates", {
        method: isUpdate ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          isUpdate
            ? {
                id: editingTpl?.id,
                name: tplName.trim(),
                subject: tplSubject.trim(),
                body: tplBody.trim(),
              }
            : {
                name: tplName.trim(),
                subject: tplSubject.trim(),
                body: tplBody.trim(),
              }
        ),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        notify("err", data.error || "Không thể lưu template");
      } else if (data.template) {
        setEmailTemplates((prev) => {
          const exists = prev.some((x) => x.id === data.template.id);
          return exists
            ? prev.map((x) => (x.id === data.template.id ? data.template : x))
            : [...prev, data.template];
        });
        setEditingTpl(data.template);
        notify("ok", isUpdate ? "Đã cập nhật template email" : "Đã tạo template email mới");
      }
    } catch {
      notify("err", "Lỗi kết nối khi lưu template");
    } finally {
      setSavingTpl(false);
    }
  };

  const handleDeleteTemplate = async (tpl: EmailTemplateData) => {
    if (!tpl.id || tpl.isDefault) return;
    try {
      const res = await fetch(`/api/admin/email-templates?id=${encodeURIComponent(tpl.id)}`, {
        method: "DELETE",
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        notify("err", data.error || "Không thể xóa template");
      } else {
        const nextList = emailTemplates.filter((x) => x.id !== tpl.id);
        setEmailTemplates(nextList);
        if (editingTpl?.id === tpl.id && nextList[0]) {
          openTemplateManager(nextList[0]);
        }
        notify("ok", "Đã xóa template");
      }
    } catch {
      notify("err", "Lỗi kết nối khi xóa template");
    }
  };

  const handleSendQuoteEmail = async () => {
    if (!quoteAlert) return;
    if (!quoteEmail.trim()) {
      notify("err", "Vui lòng nhập Email khách hàng");
      return;
    }
    const numericPrice = quotePrice.replace(/[^\d]/g, "");
    const parsedPrice = numericPrice ? Number(numericPrice) : null;
    setSendingQuoteEmail(true);
    try {
      const res = await fetch("/api/admin/stock-alerts/send-email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: quoteAlert.id,
          toEmail: quoteEmail.trim(),
          subject: quoteSubject.trim(),
          quotedPrice: parsedPrice,
          customMessage: quoteMessage.trim(),
          markNotified: quoteMarkNotified,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        notify("err", data.error || "Không thể gửi email báo giá");
      } else {
        setStockAlerts((prev) =>
          prev.map((x) =>
            x.id === quoteAlert.id
              ? {
                  ...x,
                  customerEmail: quoteEmail.trim(),
                  status: quoteMarkNotified ? "NOTIFIED" : x.status,
                }
              : x
          )
        );
        setQuoteAlert(null);
        notify("ok", `Đã gửi email báo giá tới ${quoteEmail.trim()}`);
      }
    } catch {
      notify("err", "Lỗi kết nối khi gửi email");
    } finally {
      setSendingQuoteEmail(false);
    }
  };

  const notifyRef = useRef(notify);
  useEffect(() => {
    notifyRef.current = notify;
  }, [notify]);

  const fetchAll = useCallback(async () => {
    setLoading(true);
    try {
      const [tRes, aRes, sRes, tplRes] = await Promise.all([
        fetch("/api/trade-in", { cache: "no-store", credentials: "include" }),
        fetch("/api/appointments", { cache: "no-store", credentials: "include" }),
        fetch("/api/stock-alerts", { cache: "no-store", credentials: "include" }),
        fetch("/api/admin/email-templates", { cache: "no-store", credentials: "include" }),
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
      if (tplRes.ok) {
        const d = await tplRes.json();
        if (Array.isArray(d.templates) && d.templates.length > 0) {
          setEmailTemplates(d.templates);
        }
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
        {showAll ? (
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
        ) : (
          <div className="font-hud text-sm sm:text-base font-bold text-[var(--amber)] flex items-center gap-2">
            {section === "tradein" && (
              <>
                <Repeat className="h-4 w-4 text-[var(--amber)]" />
                Thu cũ đổi mới ({tradeIns.length})
              </>
            )}
            {section === "appointments" && (
              <>
                <CalendarClock className="h-4 w-4 text-[var(--cyan)]" />
                Lịch hẹn xem máy &amp; sửa chữa ({appointments.length})
              </>
            )}
            {section === "stockalerts" && (
              <>
                <BellRing className="h-4 w-4 text-[var(--cyan)]" />
                Báo giảm giá, hàng về &amp; Email ({stockAlerts.length})
              </>
            )}
          </div>
        )}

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

      {showTradeIn && (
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

      {showAppointments && (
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

      {showStockAlerts && (
      <section className="hud-frame hud-chamfer p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-hud text-sm sm:text-base font-bold text-[var(--amber)] flex items-center gap-2">
            <BellRing className="h-4 w-4 text-[var(--cyan)]" />
            Lịch sử đăng ký nhận thông báo ({filteredStockAlerts.length})
          </h3>
          <div className="flex flex-wrap items-center gap-2">
            <Select
              size="small"
              value={alertTypeFilter}
              onChange={setAlertTypeFilter}
              className="!w-44"
              options={[
                { value: "ALL", label: "Loại: Tất cả" },
                { value: "PRICE_DROP", label: "Báo giảm giá" },
                { value: "BACK_IN_STOCK", label: "Báo hàng về" },
                { value: "NEW_LAPTOP", label: "Máy mới về kho" },
                { value: "FLASH_SALE", label: "Flash Sale" },
              ]}
            />
            <button
              type="button"
              onClick={openBroadcastModal}
              className="inline-flex items-center gap-1.5 rounded-lg border border-amber-500/45 bg-amber-500/15 px-3 py-1.5 text-xs font-semibold text-[var(--amber)] hover:bg-amber-500/25 cursor-pointer whitespace-nowrap"
            >
              <Send className="h-3.5 w-3.5" />
              Gửi Email hàng loạt
            </button>
            <button
              type="button"
              onClick={() => openTemplateManager()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-500/40 bg-cyan-500/10 px-3 py-1.5 text-xs font-semibold text-cyan-300 hover:bg-cyan-500/20 cursor-pointer whitespace-nowrap"
            >
              <FileText className="h-3.5 w-3.5" />
              Quản lý Template Email ({emailTemplates.length})
            </button>
          </div>
        </div>
        <Table<StockAlertRow>
          rowKey="id"
          loading={loading}
          dataSource={filteredStockAlerts}
          pagination={{ pageSize: 10 }}
          scroll={{ x: 880 }}
          columns={[
            {
              title: "Khách hàng",
              key: "customer",
              render: (_, r) => (
                <div className="text-xs space-y-0.5">
                  <div className="font-bold text-[var(--text)]">
                    {r.customerName || "Khách"}
                  </div>
                  {r.customerPhone && (
                    <a
                      href={`tel:${r.customerPhone}`}
                      className="text-[var(--cyan)] font-semibold hover:underline block"
                    >
                      {r.customerPhone}
                    </a>
                  )}
                  {r.customerEmail && (
                    <div className="text-[11px] text-[var(--muted)] truncate max-w-[200px]">
                      {r.customerEmail}
                    </div>
                  )}
                  <Tag
                    color={
                      r.notifyChannel === "BOTH"
                        ? "purple"
                        : r.notifyChannel === "PHONE"
                          ? "cyan"
                          : "green"
                    }
                    className="!text-[10px] !mt-1"
                  >
                    {r.notifyChannel === "BOTH"
                      ? "Email + SĐT"
                      : r.notifyChannel === "PHONE"
                        ? "Qua SĐT/Zalo"
                        : "Qua Email"}
                  </Tag>
                </div>
              ),
            },
            {
              title: "Loại",
              dataIndex: "alertType",
              width: 145,
              render: (val: string) => {
                const map: Record<string, { color: string; label: string }> = {
                  PRICE_DROP: { color: "gold", label: "Báo giảm giá" },
                  BACK_IN_STOCK: { color: "cyan", label: "Báo hàng về" },
                  NEW_LAPTOP: { color: "green", label: "Máy mới về" },
                  FLASH_SALE: { color: "red", label: "Flash Sale" },
                };
                const item = map[val] || { color: "default", label: val };
                return <Tag color={item.color}>{item.label}</Tag>;
              },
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
              title: "Thao tác",
              key: "del",
              width: 165,
              align: "right",
              render: (_, r) => (
                <div className="inline-flex flex-nowrap items-center justify-end gap-1.5 whitespace-nowrap">
                  <button
                    type="button"
                    onClick={() => openQuoteEmailModal(r)}
                    className="inline-flex h-7 shrink-0 items-center gap-1 whitespace-nowrap rounded-lg border border-cyan-500/40 bg-cyan-500/10 px-2.5 text-[11px] font-semibold text-cyan-300 hover:bg-cyan-500/20 cursor-pointer"
                  >
                    <Mail className="h-3.5 w-3.5 shrink-0" />
                    <span>Gửi Email</span>
                  </button>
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
                    className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-red-500/40 bg-red-500/10 text-red-400 hover:bg-red-500/20 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ),
            },
          ]}
        />
      </section>
      )}

      <Modal
        open={Boolean(quoteAlert)}
        onCancel={() => setQuoteAlert(null)}
        title={
          <span className="font-hud text-sm font-bold text-[var(--amber)] flex items-center gap-2">
            <Mail className="h-4 w-4 text-[var(--cyan)]" />
            Gửi Email báo giá cho khách
          </span>
        }
        width={620}
        footer={
          <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
            <a
              href={`mailto:${encodeURIComponent(quoteEmail.trim())}?subject=${encodeURIComponent(
                quoteSubject
              )}&body=${encodeURIComponent(
                `${quoteMessage}${quotePrice.trim() ? `\n\nGiá báo ưu đãi: ${quotePrice.trim()}` : ""}`
              )}`}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] px-3 py-1.5 text-xs font-semibold text-[var(--muted)] hover:text-[var(--text)]"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              Mở app Email (mailto)
            </a>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setQuoteAlert(null)}
                className="rounded-lg border border-[var(--border)] px-3.5 py-1.5 text-xs font-semibold text-[var(--muted)] hover:text-[var(--text)] cursor-pointer"
              >
                Hủy
              </button>
              <button
                type="button"
                disabled={sendingQuoteEmail}
                onClick={handleSendQuoteEmail}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--amber)] px-4 py-1.5 text-xs font-bold text-[#09111e] hover:brightness-110 disabled:opacity-60 cursor-pointer"
              >
                <Send className="h-3.5 w-3.5" />
                {sendingQuoteEmail ? "Đang gửi..." : "Gửi Email báo giá"}
              </button>
            </div>
          </div>
        }
      >
        {quoteAlert && (
          <div className="space-y-3 pt-2 text-xs">
            <div className="rounded-lg border border-[var(--border)] bg-[var(--surface-2)] p-2.5 text-[var(--muted)]">
              <div>
                Khách: <strong className="text-[var(--text)]">{quoteAlert.customerName || "Khách"}</strong> —{" "}
                <span className="text-[var(--cyan)]">{quoteAlert.customerPhone}</span>
              </div>
              <div className="mt-0.5">
                Sản phẩm: <strong className="text-[var(--text)]">{quoteAlert.laptopTitle || "—"}</strong>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-[var(--text)] mb-1">
                  Chọn Template mẫu
                </label>
                <Select
                  className="!w-full"
                  value={selectedTemplateKey}
                  onChange={(key) => {
                    const tpl = emailTemplates.find((t) => t.key === key);
                    if (tpl && quoteAlert) applyTemplateToQuote(tpl, quoteAlert, quotePrice);
                  }}
                  options={emailTemplates.map((t) => ({
                    value: t.key,
                    label: t.name,
                  }))}
                />
              </div>
              <div className="flex items-end justify-between gap-2">
                <button
                  type="button"
                  onClick={() => setQuotePreviewHtml((v) => !v)}
                  className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-cyan-500/40 bg-cyan-500/10 px-3 text-xs font-semibold text-cyan-300 hover:bg-cyan-500/20 cursor-pointer whitespace-nowrap"
                >
                  <Eye className="h-3.5 w-3.5" />
                  {quotePreviewHtml ? "Quay lại chỉnh sửa" : "Xem trước HTML"}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const tpl = emailTemplates.find((t) => t.key === selectedTemplateKey);
                    openTemplateManager(tpl);
                  }}
                  className="inline-flex h-8 items-center gap-1 rounded-lg border border-[var(--border)] px-2.5 text-xs font-semibold text-[var(--muted)] hover:text-[var(--text)] cursor-pointer whitespace-nowrap"
                >
                  <FileText className="h-3.5 w-3.5" />
                  Sửa template
                </button>
              </div>
            </div>

            {quotePreviewHtml ? (
              <EmailWebsitePreview
                alertType={quoteAlert.alertType}
                productTitle={quoteAlert.laptopTitle || "Thông tin báo giá laptop"}
                customerName={quoteAlert.customerName || "Quý khách"}
                message={quoteMessage}
                quotedPriceText={
                  quotePrice.replace(/[^\d]/g, "")
                    ? formatVnd(Number(quotePrice.replace(/[^\d]/g, "")))
                    : undefined
                }
              />
            ) : (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-[var(--text)] mb-1">
                      Email người nhận <span className="text-rose-400">*</span>
                    </label>
                    <Input
                      type="email"
                      value={quoteEmail}
                      onChange={(e) => setQuoteEmail(e.target.value)}
                      placeholder="khachhang@gmail.com"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-[var(--text)] mb-1">
                      Giá báo ưu đãi (VNĐ, tùy chọn)
                    </label>
                    <Input
                      value={quotePrice}
                      onChange={(e) => setQuotePrice(e.target.value)}
                      placeholder="VD: 13500000"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-semibold text-[var(--text)] mb-1">
                    Tiêu đề Email <span className="text-rose-400">*</span>
                  </label>
                  <Input
                    value={quoteSubject}
                    onChange={(e) => setQuoteSubject(e.target.value)}
                  />
                </div>

                <div>
                  <label className="block font-semibold text-[var(--text)] mb-1">
                    Nội dung báo giá <span className="text-rose-400">*</span>
                  </label>
                  <Input.TextArea
                    rows={6}
                    value={quoteMessage}
                    onChange={(e) => setQuoteMessage(e.target.value)}
                  />
                </div>
              </>
            )}

            <label className="inline-flex items-center gap-2 cursor-pointer select-none text-[var(--muted)]">
              <input
                type="checkbox"
                checked={quoteMarkNotified}
                onChange={(e) => setQuoteMarkNotified(e.target.checked)}
                className="accent-[var(--amber)]"
              />
              Tự động chuyển trạng thái sang <strong className="text-[var(--text)]">Đã báo khách</strong> sau khi gửi
            </label>
          </div>
        )}
      </Modal>

      <Modal
        open={tplModalOpen}
        onCancel={() => setTplModalOpen(false)}
        title={
          <span className="font-hud text-sm font-bold text-[var(--amber)] flex items-center gap-2">
            <FileText className="h-4 w-4 text-[var(--cyan)]" />
            Quản lý Template Email báo giá
          </span>
        }
        width={760}
        footer={
          <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
            <div>
              {editingTpl?.id && !editingTpl.isDefault && (
                <button
                  type="button"
                  onClick={() => handleDeleteTemplate(editingTpl)}
                  className="inline-flex items-center gap-1 rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-1.5 text-xs font-semibold text-red-400 hover:bg-red-500/20 cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Xóa template này
                </button>
              )}
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setTplModalOpen(false)}
                className="rounded-lg border border-[var(--border)] px-3.5 py-1.5 text-xs font-semibold text-[var(--muted)] hover:text-[var(--text)] cursor-pointer"
              >
                Đóng
              </button>
              <button
                type="button"
                disabled={savingTpl}
                onClick={handleSaveTemplate}
                className="rounded-lg bg-[var(--amber)] px-4 py-1.5 text-xs font-bold text-[#09111e] hover:brightness-110 disabled:opacity-60 cursor-pointer"
              >
                {savingTpl
                  ? "Đang lưu..."
                  : editingTpl?.id
                    ? "Lưu thay đổi"
                    : "Tạo template mới"}
              </button>
            </div>
          </div>
        }
      >
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 pt-2 text-xs">
          <div className="md:col-span-4 space-y-2 border-b md:border-b-0 md:border-r border-[var(--border)] pb-3 md:pb-0 md:pr-3">
            <button
              type="button"
              onClick={handleCreateNewTemplateMode}
              className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg border border-cyan-500/40 bg-cyan-500/10 px-3 py-2 text-xs font-semibold text-cyan-300 hover:bg-cyan-500/20 cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              Thêm template mới
            </button>

            <div className="space-y-1.5 max-h-[280px] overflow-y-auto">
              {emailTemplates.map((t) => {
                const active = editingTpl?.id
                  ? editingTpl.id === t.id
                  : editingTpl?.key === t.key && t.key !== "";
                return (
                  <button
                    key={t.id || t.key}
                    type="button"
                    onClick={() => openTemplateManager(t)}
                    className={`w-full text-left rounded-lg border px-3 py-2 cursor-pointer transition ${
                      active
                        ? "border-[var(--amber)] bg-[var(--surface-2)] text-[var(--text)]"
                        : "border-[var(--border)] bg-transparent text-[var(--muted)] hover:text-[var(--text)]"
                    }`}
                  >
                    <div className="font-semibold truncate">{t.name}</div>
                    {t.isDefault && (
                      <span className="text-[10px] text-[var(--cyan)]">Mặc định</span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="md:col-span-8 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-1 border-b border-[var(--border)]">
              <span className="text-[11px] font-semibold text-[var(--muted)]">
                {tplPreviewHtml ? "Xem trước giao diện Email khách nhận" : "Chỉnh sửa nội dung Template"}
              </span>
              <button
                type="button"
                onClick={() => setTplPreviewHtml((v) => !v)}
                className="inline-flex h-7 items-center gap-1.5 rounded-lg border border-cyan-500/40 bg-cyan-500/10 px-2.5 text-[11px] font-semibold text-cyan-300 hover:bg-cyan-500/20 cursor-pointer whitespace-nowrap"
              >
                <Eye className="h-3.5 w-3.5" />
                {tplPreviewHtml ? "Quay lại chỉnh sửa" : "Xem trước HTML"}
              </button>
            </div>

            {tplPreviewHtml ? (
              (() => {
                const sampleVars = {
                  customerName: "Anh Minh",
                  productTitle: "Laptop ASUS TUF Gaming F16 FX607VJ CORE 5-210H RAM 16GB SSD 512GB RTX 3050",
                  quotedPrice: "27.900.000đ",
                  storeName: "Hado Laptop Gaming",
                  phone: "0817762211",
                };
                const previewSubj = renderEmailTemplateText(tplSubject, sampleVars);
                const previewMsg = renderEmailTemplateText(tplBody, sampleVars);
                const isPriceDrop = editingTpl?.key !== "BACK_IN_STOCK";
                return (
                  <div className="space-y-2.5">
                    <div className="rounded-lg border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2 text-[11px] text-[var(--muted)]">
                      <span className="font-semibold text-[var(--text)]">Tiêu đề: </span>
                      {previewSubj}
                    </div>
                    <EmailWebsitePreview
                      alertType={editingTpl?.key || "PRICE_DROP"}
                      productTitle={sampleVars.productTitle}
                      customerName={sampleVars.customerName}
                      message={previewMsg}
                      quotedPriceText={sampleVars.quotedPrice}
                      showSampleSpecs
                    />
                  </div>
                );
              })()
            ) : (
              <>
                <div>
                  <label className="block font-semibold text-[var(--text)] mb-1">
                    Tên template <span className="text-rose-400">*</span>
                  </label>
                  <Input
                    value={tplName}
                    onChange={(e) => setTplName(e.target.value)}
                    placeholder="VD: Báo giá khách VIP"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-[var(--text)] mb-1">
                    Tiêu đề Email mẫu <span className="text-rose-400">*</span>
                  </label>
                  <Input
                    value={tplSubject}
                    onChange={(e) => setTplSubject(e.target.value)}
                  />
                </div>

                <div>
                  <div className="flex flex-wrap items-center justify-between gap-1 mb-1">
                    <label className="font-semibold text-[var(--text)]">
                      Nội dung mẫu <span className="text-rose-400">*</span>
                    </label>
                    <span className="text-[11px] text-[var(--muted)]">Bấm biến để chèn:</span>
                  </div>
                  <div className="flex flex-wrap gap-1.5 mb-2">
                    {EMAIL_TEMPLATE_PLACEHOLDERS.map((p) => (
                      <button
                        key={p.token}
                        type="button"
                        onClick={() => setTplBody((prev) => `${prev}${prev.endsWith(" ") || prev.endsWith("\n") || !prev ? "" : " "}${p.token}`)}
                        className="rounded-md border border-[var(--border)] bg-[var(--surface-2)] px-2 py-0.5 text-[11px] text-[var(--cyan)] hover:border-[var(--cyan)] cursor-pointer"
                      >
                        + {p.label} ({p.token})
                      </button>
                    ))}
                  </div>
                  <Input.TextArea
                    rows={7}
                    value={tplBody}
                    onChange={(e) => setTplBody(e.target.value)}
                  />
                </div>
              </>
            )}
          </div>
        </div>
      </Modal>

      <Modal
        open={broadcastOpen}
        onCancel={() => setBroadcastOpen(false)}
        title={
          <span className="font-hud text-sm font-bold text-[var(--amber)] flex items-center gap-2">
            <Send className="h-4 w-4 text-[var(--cyan)]" />
            Gửi Email thông báo hàng loạt (Máy mới / Giảm giá / Flash Sale)
          </span>
        }
        width={640}
        footer={
          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setBroadcastOpen(false)}
              className="rounded-lg border border-[var(--border)] px-3.5 py-1.5 text-xs font-semibold text-[var(--muted)] hover:text-[var(--text)] cursor-pointer"
            >
              Hủy
            </button>
            <button
              type="button"
              disabled={sendingBroadcast}
              onClick={handleSendBroadcast}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--amber)] px-4 py-1.5 text-xs font-bold text-[#09111e] hover:brightness-110 disabled:opacity-60 cursor-pointer"
            >
              <Send className="h-3.5 w-3.5" />
              {sendingBroadcast ? "Đang gửi hàng loạt..." : "Gửi Email hàng loạt"}
            </button>
          </div>
        }
      >
        <div className="space-y-3 pt-2 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-[var(--text)] mb-1">
                Nhóm khách hàng nhận tin
              </label>
              <Select
                className="!w-full"
                value={bcType}
                onChange={setBcType}
                options={[
                  { value: "NEW_LAPTOP", label: "Đăng ký: Máy mới về kho" },
                  { value: "FLASH_SALE", label: "Đăng ký: Flash Sale" },
                  { value: "PRICE_DROP", label: "Đăng ký: Giảm giá mới" },
                  { value: "BACK_IN_STOCK", label: "Đăng ký: Báo hàng về" },
                  { value: "ALL", label: "Tất cả khách có Email" },
                ]}
              />
            </div>
            <div>
              <label className="block font-semibold text-[var(--text)] mb-1">
                Chọn Template mẫu
              </label>
              <Select
                className="!w-full"
                value={bcTemplateKey}
                onChange={(key) => {
                  const tpl = emailTemplates.find((t) => t.key === key);
                  if (tpl) {
                    setBcTemplateKey(tpl.key);
                    setBcSubject(tpl.subject);
                    setBcBody(tpl.body);
                  }
                }}
                options={emailTemplates.map((t) => ({ value: t.key, label: t.name }))}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-[var(--text)] mb-1">
                Tên sản phẩm / Chương trình nổi bật
              </label>
              <Input
                value={bcProductTitle}
                onChange={(e) => setBcProductTitle(e.target.value)}
                placeholder="VD: ASUS TUF Gaming F16 RTX 3050"
              />
            </div>
            <div>
              <label className="block font-semibold text-[var(--text)] mb-1">
                Giá ưu đãi (VNĐ, tùy chọn)
              </label>
              <Input
                value={bcPrice}
                onChange={(e) => setBcPrice(e.target.value)}
                placeholder="VD: 19900000"
              />
            </div>
          </div>

          <div>
            <label className="block font-semibold text-[var(--text)] mb-1">
              Tiêu đề Email <span className="text-rose-400">*</span>
            </label>
            <Input value={bcSubject} onChange={(e) => setBcSubject(e.target.value)} />
          </div>

          <div>
            <label className="block font-semibold text-[var(--text)] mb-1">
              Nội dung mẫu <span className="text-rose-400">*</span>
            </label>
            <Input.TextArea rows={6} value={bcBody} onChange={(e) => setBcBody(e.target.value)} />
          </div>

          <label className="inline-flex items-center gap-2 cursor-pointer select-none text-[var(--muted)]">
            <input
              type="checkbox"
              checked={bcOnlyOpen}
              onChange={(e) => setBcOnlyOpen(e.target.checked)}
              className="accent-[var(--amber)]"
            />
            Chỉ gửi cho các đăng ký đang ở trạng thái <strong className="text-[var(--text)]">Chờ báo khách</strong>
          </label>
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

      <Modal
        open={Boolean(quoteAlert)}
        onCancel={() => setQuoteAlert(null)}
        title={
          <span className="font-hud text-sm font-bold text-[var(--amber)] flex items-center gap-2">
            <Mail className="h-4 w-4 text-[var(--cyan)]" />
            Gửi Email báo giá cho khách
          </span>
        }
        width={620}
        footer={
          <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
            <a
              href={`mailto:${encodeURIComponent(quoteEmail.trim())}?subject=${encodeURIComponent(
                quoteSubject
              )}&body=${encodeURIComponent(
                `${quoteMessage}${quotePrice.trim() ? `\n\nGiá báo ưu đãi: ${quotePrice.trim()}` : ""}`
              )}`}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] px-3 py-1.5 text-xs font-semibold text-[var(--muted)] hover:text-[var(--text)]"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              Mở app Email (mailto)
            </a>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setQuoteAlert(null)}
                className="rounded-lg border border-[var(--border)] px-3.5 py-1.5 text-xs font-semibold text-[var(--muted)] hover:text-[var(--text)] cursor-pointer"
              >
                Hủy
              </button>
              <button
                type="button"
                disabled={sendingQuoteEmail}
                onClick={handleSendQuoteEmail}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--amber)] px-4 py-1.5 text-xs font-bold text-[#09111e] hover:brightness-110 disabled:opacity-60 cursor-pointer"
              >
                <Send className="h-3.5 w-3.5" />
                {sendingQuoteEmail ? "Đang gửi..." : "Gửi Email báo giá"}
              </button>
            </div>
          </div>
        }
      >
        {quoteAlert && (
          <div className="space-y-3 pt-2 text-xs">
            <div className="rounded-lg border border-[var(--border)] bg-[var(--surface-2)] p-2.5 text-[var(--muted)]">
              <div>
                Khách: <strong className="text-[var(--text)]">{quoteAlert.customerName || "Khách"}</strong> —{" "}
                <span className="text-[var(--cyan)]">{quoteAlert.customerPhone}</span>
              </div>
              <div className="mt-0.5">
                Sản phẩm: <strong className="text-[var(--text)]">{quoteAlert.laptopTitle || "—"}</strong>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-[var(--text)] mb-1">
                  Chọn Template mẫu
                </label>
                <Select
                  className="!w-full"
                  value={selectedTemplateKey}
                  onChange={(key) => {
                    const tpl = emailTemplates.find((t) => t.key === key);
                    if (tpl && quoteAlert) applyTemplateToQuote(tpl, quoteAlert, quotePrice);
                  }}
                  options={emailTemplates.map((t) => ({
                    value: t.key,
                    label: t.name,
                  }))}
                />
              </div>
              <div className="flex items-end justify-between gap-2">
                <button
                  type="button"
                  onClick={() => setQuotePreviewHtml((v) => !v)}
                  className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-cyan-500/40 bg-cyan-500/10 px-3 text-xs font-semibold text-cyan-300 hover:bg-cyan-500/20 cursor-pointer whitespace-nowrap"
                >
                  <Eye className="h-3.5 w-3.5" />
                  {quotePreviewHtml ? "Quay lại chỉnh sửa" : "Xem trước HTML"}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const tpl = emailTemplates.find((t) => t.key === selectedTemplateKey);
                    openTemplateManager(tpl);
                  }}
                  className="inline-flex h-8 items-center gap-1 rounded-lg border border-[var(--border)] px-2.5 text-xs font-semibold text-[var(--muted)] hover:text-[var(--text)] cursor-pointer whitespace-nowrap"
                >
                  <FileText className="h-3.5 w-3.5" />
                  Sửa template
                </button>
              </div>
            </div>

            {quotePreviewHtml ? (
              <EmailWebsitePreview
                alertType={quoteAlert.alertType}
                productTitle={quoteAlert.laptopTitle || "Thông tin báo giá laptop"}
                customerName={quoteAlert.customerName || "Quý khách"}
                message={quoteMessage}
                quotedPriceText={
                  quotePrice.replace(/[^\d]/g, "")
                    ? formatVnd(Number(quotePrice.replace(/[^\d]/g, "")))
                    : undefined
                }
              />
            ) : (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-[var(--text)] mb-1">
                      Email người nhận <span className="text-rose-400">*</span>
                    </label>
                    <Input
                      type="email"
                      value={quoteEmail}
                      onChange={(e) => setQuoteEmail(e.target.value)}
                      placeholder="khachhang@gmail.com"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-[var(--text)] mb-1">
                      Giá báo ưu đãi (VNĐ, tùy chọn)
                    </label>
                    <Input
                      value={quotePrice}
                      onChange={(e) => setQuotePrice(e.target.value)}
                      placeholder="VD: 13500000"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-semibold text-[var(--text)] mb-1">
                    Tiêu đề Email <span className="text-rose-400">*</span>
                  </label>
                  <Input
                    value={quoteSubject}
                    onChange={(e) => setQuoteSubject(e.target.value)}
                  />
                </div>

                <div>
                  <label className="block font-semibold text-[var(--text)] mb-1">
                    Nội dung báo giá <span className="text-rose-400">*</span>
                  </label>
                  <Input.TextArea
                    rows={6}
                    value={quoteMessage}
                    onChange={(e) => setQuoteMessage(e.target.value)}
                  />
                </div>
              </>
            )}

            <label className="inline-flex items-center gap-2 cursor-pointer select-none text-[var(--muted)]">
              <input
                type="checkbox"
                checked={quoteMarkNotified}
                onChange={(e) => setQuoteMarkNotified(e.target.checked)}
                className="accent-[var(--amber)]"
              />
              Tự động chuyển trạng thái sang <strong className="text-[var(--text)]">Đã báo khách</strong> sau khi gửi
            </label>
          </div>
        )}
      </Modal>

      <Modal
        open={tplModalOpen}
        onCancel={() => setTplModalOpen(false)}
        title={
          <span className="font-hud text-sm font-bold text-[var(--amber)] flex items-center gap-2">
            <FileText className="h-4 w-4 text-[var(--cyan)]" />
            Quản lý Template Email báo giá
          </span>
        }
        width={760}
        footer={
          <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
            <div>
              {editingTpl?.id && !editingTpl.isDefault && (
                <button
                  type="button"
                  onClick={() => handleDeleteTemplate(editingTpl)}
                  className="inline-flex items-center gap-1 rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-1.5 text-xs font-semibold text-red-400 hover:bg-red-500/20 cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Xóa template này
                </button>
              )}
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setTplModalOpen(false)}
                className="rounded-lg border border-[var(--border)] px-3.5 py-1.5 text-xs font-semibold text-[var(--muted)] hover:text-[var(--text)] cursor-pointer"
              >
                Đóng
              </button>
              <button
                type="button"
                disabled={savingTpl}
                onClick={handleSaveTemplate}
                className="rounded-lg bg-[var(--amber)] px-4 py-1.5 text-xs font-bold text-[#09111e] hover:brightness-110 disabled:opacity-60 cursor-pointer"
              >
                {savingTpl
                  ? "Đang lưu..."
                  : editingTpl?.id
                    ? "Lưu thay đổi"
                    : "Tạo template mới"}
              </button>
            </div>
          </div>
        }
      >
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 pt-2 text-xs">
          <div className="md:col-span-4 space-y-2 border-b md:border-b-0 md:border-r border-[var(--border)] pb-3 md:pb-0 md:pr-3">
            <button
              type="button"
              onClick={handleCreateNewTemplateMode}
              className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg border border-cyan-500/40 bg-cyan-500/10 px-3 py-2 text-xs font-semibold text-cyan-300 hover:bg-cyan-500/20 cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              Thêm template mới
            </button>

            <div className="space-y-1.5 max-h-[280px] overflow-y-auto">
              {emailTemplates.map((t) => {
                const active = editingTpl?.id
                  ? editingTpl.id === t.id
                  : editingTpl?.key === t.key && t.key !== "";
                return (
                  <button
                    key={t.id || t.key}
                    type="button"
                    onClick={() => openTemplateManager(t)}
                    className={`w-full text-left rounded-lg border px-3 py-2 cursor-pointer transition ${
                      active
                        ? "border-[var(--amber)] bg-[var(--surface-2)] text-[var(--text)]"
                        : "border-[var(--border)] bg-transparent text-[var(--muted)] hover:text-[var(--text)]"
                    }`}
                  >
                    <div className="font-semibold truncate">{t.name}</div>
                    {t.isDefault && (
                      <span className="text-[10px] text-[var(--cyan)]">Mặc định</span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="md:col-span-8 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-1 border-b border-[var(--border)]">
              <span className="text-[11px] font-semibold text-[var(--muted)]">
                {tplPreviewHtml ? "Xem trước giao diện Email khách nhận" : "Chỉnh sửa nội dung Template"}
              </span>
              <button
                type="button"
                onClick={() => setTplPreviewHtml((v) => !v)}
                className="inline-flex h-7 items-center gap-1.5 rounded-lg border border-cyan-500/40 bg-cyan-500/10 px-2.5 text-[11px] font-semibold text-cyan-300 hover:bg-cyan-500/20 cursor-pointer whitespace-nowrap"
              >
                <Eye className="h-3.5 w-3.5" />
                {tplPreviewHtml ? "Quay lại chỉnh sửa" : "Xem trước HTML"}
              </button>
            </div>

            {tplPreviewHtml ? (
              (() => {
                const sampleVars = {
                  customerName: "Anh Minh",
                  productTitle: "Laptop ASUS TUF Gaming F16 FX607VJ CORE 5-210H RAM 16GB SSD 512GB RTX 3050",
                  quotedPrice: "27.900.000đ",
                  storeName: "Hado Laptop Gaming",
                  phone: "0817762211",
                };
                const previewSubj = renderEmailTemplateText(tplSubject, sampleVars);
                const previewMsg = renderEmailTemplateText(tplBody, sampleVars);
                const isPriceDrop = editingTpl?.key !== "BACK_IN_STOCK";
                return (
                  <div className="space-y-2.5">
                    <div className="rounded-lg border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2 text-[11px] text-[var(--muted)]">
                      <span className="font-semibold text-[var(--text)]">Tiêu đề: </span>
                      {previewSubj}
                    </div>
                    <EmailWebsitePreview
                      alertType={editingTpl?.key || "PRICE_DROP"}
                      productTitle={sampleVars.productTitle}
                      customerName={sampleVars.customerName}
                      message={previewMsg}
                      quotedPriceText={sampleVars.quotedPrice}
                      showSampleSpecs
                    />
                  </div>
                );
              })()
            ) : (
              <>
                <div>
                  <label className="block font-semibold text-[var(--text)] mb-1">
                    Tên template <span className="text-rose-400">*</span>
                  </label>
                  <Input
                    value={tplName}
                    onChange={(e) => setTplName(e.target.value)}
                    placeholder="VD: Báo giá khách VIP"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-[var(--text)] mb-1">
                    Tiêu đề Email mẫu <span className="text-rose-400">*</span>
                  </label>
                  <Input
                    value={tplSubject}
                    onChange={(e) => setTplSubject(e.target.value)}
                  />
                </div>

                <div>
                  <div className="flex flex-wrap items-center justify-between gap-1 mb-1">
                    <label className="font-semibold text-[var(--text)]">
                      Nội dung mẫu <span className="text-rose-400">*</span>
                    </label>
                    <span className="text-[11px] text-[var(--muted)]">Bấm biến để chèn:</span>
                  </div>
                  <div className="flex flex-wrap gap-1.5 mb-2">
                    {EMAIL_TEMPLATE_PLACEHOLDERS.map((p) => (
                      <button
                        key={p.token}
                        type="button"
                        onClick={() => setTplBody((prev) => `${prev}${prev.endsWith(" ") || prev.endsWith("\n") || !prev ? "" : " "}${p.token}`)}
                        className="rounded-md border border-[var(--border)] bg-[var(--surface-2)] px-2 py-0.5 text-[11px] text-[var(--cyan)] hover:border-[var(--cyan)] cursor-pointer"
                      >
                        + {p.label} ({p.token})
                      </button>
                    ))}
                  </div>
                  <Input.TextArea
                    rows={7}
                    value={tplBody}
                    onChange={(e) => setTplBody(e.target.value)}
                  />
                </div>
              </>
            )}
          </div>
        </div>
      </Modal>

      <Modal
        open={broadcastOpen}
        onCancel={() => setBroadcastOpen(false)}
        title={
          <span className="font-hud text-sm font-bold text-[var(--amber)] flex items-center gap-2">
            <Send className="h-4 w-4 text-[var(--cyan)]" />
            Gửi Email thông báo hàng loạt (Máy mới / Giảm giá / Flash Sale)
          </span>
        }
        width={640}
        footer={
          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setBroadcastOpen(false)}
              className="rounded-lg border border-[var(--border)] px-3.5 py-1.5 text-xs font-semibold text-[var(--muted)] hover:text-[var(--text)] cursor-pointer"
            >
              Hủy
            </button>
            <button
              type="button"
              disabled={sendingBroadcast}
              onClick={handleSendBroadcast}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--amber)] px-4 py-1.5 text-xs font-bold text-[#09111e] hover:brightness-110 disabled:opacity-60 cursor-pointer"
            >
              <Send className="h-3.5 w-3.5" />
              {sendingBroadcast ? "Đang gửi hàng loạt..." : "Gửi Email hàng loạt"}
            </button>
          </div>
        }
      >
        <div className="space-y-3 pt-2 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-[var(--text)] mb-1">
                Nhóm khách hàng nhận tin
              </label>
              <Select
                className="!w-full"
                value={bcType}
                onChange={setBcType}
                options={[
                  { value: "NEW_LAPTOP", label: "Đăng ký: Máy mới về kho" },
                  { value: "FLASH_SALE", label: "Đăng ký: Flash Sale" },
                  { value: "PRICE_DROP", label: "Đăng ký: Giảm giá mới" },
                  { value: "BACK_IN_STOCK", label: "Đăng ký: Báo hàng về" },
                  { value: "ALL", label: "Tất cả khách có Email" },
                ]}
              />
            </div>
            <div>
              <label className="block font-semibold text-[var(--text)] mb-1">
                Chọn Template mẫu
              </label>
              <Select
                className="!w-full"
                value={bcTemplateKey}
                onChange={(key) => {
                  const tpl = emailTemplates.find((t) => t.key === key);
                  if (tpl) {
                    setBcTemplateKey(tpl.key);
                    setBcSubject(tpl.subject);
                    setBcBody(tpl.body);
                  }
                }}
                options={emailTemplates.map((t) => ({ value: t.key, label: t.name }))}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-[var(--text)] mb-1">
                Tên sản phẩm / Chương trình nổi bật
              </label>
              <Input
                value={bcProductTitle}
                onChange={(e) => setBcProductTitle(e.target.value)}
                placeholder="VD: ASUS TUF Gaming F16 RTX 3050"
              />
            </div>
            <div>
              <label className="block font-semibold text-[var(--text)] mb-1">
                Giá ưu đãi (VNĐ, tùy chọn)
              </label>
              <Input
                value={bcPrice}
                onChange={(e) => setBcPrice(e.target.value)}
                placeholder="VD: 19900000"
              />
            </div>
          </div>

          <div>
            <label className="block font-semibold text-[var(--text)] mb-1">
              Tiêu đề Email <span className="text-rose-400">*</span>
            </label>
            <Input value={bcSubject} onChange={(e) => setBcSubject(e.target.value)} />
          </div>

          <div>
            <label className="block font-semibold text-[var(--text)] mb-1">
              Nội dung mẫu <span className="text-rose-400">*</span>
            </label>
            <Input.TextArea rows={6} value={bcBody} onChange={(e) => setBcBody(e.target.value)} />
          </div>

          <label className="inline-flex items-center gap-2 cursor-pointer select-none text-[var(--muted)]">
            <input
              type="checkbox"
              checked={bcOnlyOpen}
              onChange={(e) => setBcOnlyOpen(e.target.checked)}
              className="accent-[var(--amber)]"
            />
            Chỉ gửi cho các đăng ký đang ở trạng thái <strong className="text-[var(--text)]">Chờ báo khách</strong>
          </label>
        </div>
      </Modal>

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

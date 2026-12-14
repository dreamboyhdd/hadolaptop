"use client";

import React, { useEffect, useMemo, useState } from "react";
import { Input, Modal, Select, Tag } from "antd";
import {
  Activity,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Edit3,
  FileText,
  Flame,
  FolderTree,
  Globe,
  Images,
  Laptop,
  MessageCircle,
  Newspaper,
  Plus,
  Repeat,
  RotateCcw,
  Search,
  Settings,
  ShieldCheck,
  ShoppingBag,
  Star,
  Trash2,
  Users,
} from "lucide-react";
import { DeleteConfirmModal } from "./DeleteConfirmModal";
import { parseJsonSafe } from "@/lib/format";

export interface DocWorkflowGroup {
  heading: string;
  steps: string[];
}

export interface StoredDocSection {
  id: string;
  tabKey?: string;
  title: string;
  badge: string;
  badgeColor: string;
  iconKey?: string;
  summary: string;
  workflows: DocWorkflowGroup[];
  isCustom?: boolean;
}

const ICON_MAP: Record<string, React.ComponentType<{ className?: string }>> = {
  analytics: Activity,
  customers: Users,
  globe: Globe,
  orders: ShoppingBag,
  laptop: Laptop,
  blog: Newspaper,
  reviews: Star,
  tradein: Repeat,
  marketing: Flame,
  media: Images,
  testprocess: ShieldCheck,
  categories: FolderTree,
  chat: MessageCircle,
  settings: Settings,
  book: BookOpen,
  doc: FileText,
};

const TAB_OPTIONS = [
  { value: "", label: "Không gắn phím tắt tab" },
  { value: "overview", label: "Tổng quan" },
  { value: "analytics", label: "Thống kê truy cập" },
  { value: "orders", label: "Đơn hàng" },
  { value: "customers", label: "Khách hàng" },
  { value: "chat", label: "Live Chat" },
  { value: "tradein", label: "Thu cũ & Lịch hẹn" },
  { value: "laptops", label: "Bài viết Laptop" },
  { value: "categories", label: "Quản lý Danh mục" },
  { value: "marketing", label: "Flash Sale & Voucher" },
  { value: "blog", label: "Blog & SEO" },
  { value: "reviews", label: "Đánh giá khách" },
  { value: "media", label: "Giao diện & Banner" },
  { value: "cdn", label: "Thư viện CDN" },
  { value: "branding", label: "Thương hiệu & SEO" },
  { value: "testprocess", label: "Test 15 bước" },
  { value: "settings", label: "Tích hợp & Thanh toán" },
];

const BADGE_COLOR_OPTIONS = [
  { value: "cyan", label: "Xanh Cyan" },
  { value: "gold", label: "Vàng Gold" },
  { value: "green", label: "Xanh lá" },
  { value: "purple", label: "Tím AI" },
  { value: "blue", label: "Xanh dương" },
  { value: "volcano", label: "Đỏ cam" },
  { value: "orange", label: "Cam" },
  { value: "geekblue", label: "Xanh đậm" },
  { value: "default", label: "Xám mặc định" },
];

const DEFAULT_DOC_SECTIONS: StoredDocSection[] = [
  {
    id: "branding",
    tabKey: "branding",
    iconKey: "globe",
    title: "1. Quản lý Thương hiệu & SEO Toàn Hệ Thống (White-Label)",
    badge: "Thương hiệu",
    badgeColor: "cyan",
    summary:
      "Thay đổi đồng nhất toàn bộ Tên thương hiệu, Khu vực, Địa chỉ, SĐT/Zalo, Logo, Favicon, Ảnh OG chia sẻ MXH và Tên miền SEO trên cả trang khách lẫn trang Admin — sẵn sàng đóng gói bàn giao.",
    workflows: [
      {
        heading: "A. Đồng bộ Thương hiệu & Liên hệ toàn trang",
        steps: [
          "Nhập Tên thương hiệu, Khẩu hiệu (Tagline), Khu vực ngắn (shortArea), Tỉnh/Thành (regionName), Hotline, Link Zalo, Địa chỉ và Link Google Map.",
          "Khi bấm 'Lưu Thương Hiệu & SEO', toàn bộ Header, Footer, Chat AI, Trang chi tiết máy, Test 15 bước, Sitemap/Robots và JSON-LD Schema đều tự động cập nhật theo thương hiệu mới.",
        ],
      },
      {
        heading: "B. Bộ Ảnh Nhận Diện & Tên miền SEO / OG Thumbnail",
        steps: [
          "Upload trực tiếp Logo thương hiệu, Favicon trình duyệt và Ảnh OG mặc định (1200×630px khi chia sẻ link qua Zalo/Facebook).",
          "Điền Tên miền chính thức (Site URL) để toàn bộ thẻ Canonical, OpenGraph và Sitemap xuất đúng domain thật thay vì localhost.",
        ],
      },
    ],
  },
  {
    id: "orders",
    tabKey: "orders",
    iconKey: "orders",
    title: "2. Quy trình Xử lý Đơn hàng & Đối soát VietQR",
    badge: "Cốt lõi",
    badgeColor: "gold",
    summary:
      "Quản lý toàn bộ đơn đặt mua dạng bảng Table (kèm 4 chỉ số KPI, lọc nâng cao, checkbox xóa nhiều), đổi nhanh trạng thái thanh toán/tiến độ và mở Modal chi tiết đối soát VietQR & Google Sheets.",
    workflows: [
      {
        heading: "A. 3 Hình thức nhận & giao hàng",
        steps: [
          "Nhận hàng tại shop (SHOP_PICKUP): Không bắt buộc đặt cọc. Khách có thể tick tùy chọn đặt cọc trước để Shop ưu tiên giữ máy.",
          "Giao miễn phí nội thành ≤20km (FREE_CITY_20KM): Giao miễn phí 0đ trong bán kính 20km. Không bắt buộc đặt cọc.",
          "Giao tận nơi / COD toàn quốc (DELIVERY): Yêu cầu đặt cọc theo cấu hình số tiền cọc COD của shop (mặc định 300.000đ - 500.000đ), phần còn lại thanh toán khi kiểm tra nhận máy.",
        ],
      },
      {
        heading: "B. Thao tác nhanh trên bảng & Đối soát thanh toán",
        steps: [
          "Đổi nhanh Tiến độ đơn hoặc Trạng thái thanh toán trực tiếp trên từng dòng của bảng, hoặc tick checkbox để xóa nhiều đơn hàng test/đã hủy.",
          "Bấm 'Chi tiết' để xem danh sách máy, gói nâng cấp, ghi chú, đồng bộ lại Google Sheets / gửi lại thông báo điện thoại, hoặc bấm '✓ Xác nhận đã nhận cọc' / '✓ Xác nhận đã thanh toán đủ' / '⚠ Lỗi CK'.",
        ],
      },
    ],
  },
  {
    id: "laptops",
    tabKey: "laptops",
    iconKey: "laptop",
    title: "3. Quản lý Bài viết Laptop, Nâng cấp & Bộ FAQ",
    badge: "Sản phẩm",
    badgeColor: "cyan",
    summary:
      "Đăng, chỉnh sửa, ẩn/hiện sản phẩm laptop kèm thông số chi tiết, tùy chọn nâng cấp RAM/SSD, thư viện ảnh (bấm phóng to xem ảnh lớn) và bộ câu hỏi FAQ.",
    workflows: [
      {
        heading: "A. Đăng & Chỉnh sửa sản phẩm",
        steps: [
          "Dán thông tin máy vào mục 1 rồi bấm 'Tạo toàn bộ trường bằng AI' để tự điền nhanh Tiêu đề, Thông số, Tóm tắt và SEO.",
          "Upload ảnh bìa, nhiều ảnh gallery chi tiết (bấm vào ảnh thu nhỏ bất kỳ để mở modal xem ảnh lớn) và Rich Text mô tả chi tiết.",
          "Mặc định danh sách sắp xếp 'Còn hàng lên đầu' và hỗ trợ lọc nhanh 'Nổi bật Carousel'.",
        ],
      },
      {
        heading: "B. Tùy chọn nâng cấp & Quản lý bộ câu hỏi FAQ",
        steps: [
          "Thêm gói nâng cấp (+RAM 8GB, +SSD 512GB...) với ô nhập tiền định dạng VNĐ rõ ràng (chỉ tính khi bạn thêm gói).",
          "Trong mục FAQ, bấm 'Quản lý bộ câu hỏi' để thêm, sửa, xoá bộ câu hỏi mẫu dùng chung cho các máy.",
        ],
      },
    ],
  },
  {
    id: "blog",
    tabKey: "blog",
    iconKey: "blog",
    title: "4. Blog & SEO: AI Viết Bài Dài & Chống Lặp Ảnh",
    badge: "SEO & AI",
    badgeColor: "purple",
    summary:
      "Quản lý bài viết dạng Table chọn nhiều xoá nhiều, soạn Rich Editor Base64, và AI viết bài chuyên sâu dài 1.100–1.600 từ kèm bảng so sánh & cấp phát ảnh không trùng lặp.",
    workflows: [
      {
        heading: "A. Viết Blog bằng AI & Tạo hàng loạt (5 bài/máy)",
        steps: [
          "AI tự phân tích kiến trúc CPU, GPU, RAM/SSD, tìm top 5 nguồn Google/Web và viết bài dài 1.100–1.600 từ có bảng so sánh HTML & nhận định chuyên gia.",
          "Cơ chế chống lặp ảnh tự quét các bài đã có để cấp phát 1 ảnh bìa riêng + tối đa 3 ảnh minh họa xen kẽ chưa từng dùng, giúp mỗi bài viết luôn sinh động khác biệt.",
          "Bấm vào trạng thái 'Đã xuất bản / Bản nháp' ngay trên bảng để đổi nhanh, hoặc tick chọn nhiều bài để xoá hàng loạt.",
        ],
      },
    ],
  },
  {
    id: "reviews",
    tabKey: "reviews",
    iconKey: "reviews",
    title: "5. Đánh giá Khách hàng & AI Seed Review",
    badge: "Uy tín",
    badgeColor: "green",
    summary:
      "Quản lý đánh giá sản phẩm theo bảng AntD, lọc giữa đánh giá người dùng thật và AI Seed, bấm vào ảnh review để phóng to và tạo đánh giá tự nhiên.",
    workflows: [
      {
        heading: "A. Tự động tạo 3 đánh giá AI cho máy chưa có review",
        steps: [
          "Bấm 'AI Fake Đánh Giá' để tự động thêm 3 đánh giá với tên người Việt tự nhiên, sát cấu hình cho các máy chưa có review.",
          "Cho phép chỉnh sửa nội dung, số sao, ngày đánh giá, bật/tắt hiển thị hoặc tick chọn nhiều để xoá hàng loạt.",
        ],
      },
    ],
  },
  {
    id: "tradein",
    tabKey: "tradein",
    iconKey: "tradein",
    title: "6. Thu cũ Đổi mới Chi Tiết & Lịch hẹn xem máy",
    badge: "Dịch vụ",
    badgeColor: "blue",
    summary:
      "Tiếp nhận hồ sơ định giá laptop cũ đầy đủ phần cứng (GPU, cụm Màn hình, Pin, cụm Sạc chính hãng/lô, Fullbox), chỉ hiện máy Còn hàng để lên đời, và quản lý lịch hẹn.",
    workflows: [
      {
        heading: "A. Quy trình thẩm định Thu cũ & Lịch hẹn",
        steps: [
          "Khách nhập đủ cấu hình: CPU, RAM, SSD, Card màn hình (GPU), cụm Màn hình (Kích thước, Độ phân giải, Hz, Mô tả), Pin, cụm Sạc (Sạc chính hãng / Sạc lô / Không sạc + Mô tả) và checkbox Fullbox.",
          "Mục chọn máy muốn đổi lên chỉ hiển thị các mẫu laptop đang Còn hàng (AVAILABLE); bấm vào ảnh máy cũ để phóng to thẩm định và nhập báo giá chính thức.",
        ],
      },
    ],
  },
  {
    id: "marketing",
    tabKey: "marketing",
    iconKey: "marketing",
    title: "7. Flash Sale Tự Động 12 Tiếng (0h & 12h) & Mã Giảm Giá",
    badge: "Khuyến mãi",
    badgeColor: "volcano",
    summary:
      "Tự động chạy job Flash Sale 2 phiên/ngày (00:00–12:00 & 12:00–24:00) lấy tối đa 5 máy còn hàng, cộng +500.000đ giá niêm yết rồi giảm về đúng giá bán gốc; hết phiên tự trả về giá bình thường.",
    workflows: [
      {
        heading: "A. Job Auto Flash Sale 2 lần/ngày (00:00 & 12:00)",
        steps: [
          "Mỗi phiên 12 tiếng, hệ thống lấy tối đa 5 máy Còn hàng, sao lưu giá gốc, nâng giá niêm yết +500.000đ và đặt Giá Flash Sale đúng bằng giá bán gốc ban đầu.",
          "Khi hết 12 tiếng (hoặc tắt sale / đánh dấu Đã bán), hệ thống tự khôi phục đúng giá bán bình thường; có thể bấm 'Xoay vòng 5 máy ngay' bất kỳ lúc nào.",
        ],
      },
    ],
  },
  {
    id: "media_cdn",
    tabKey: "media",
    iconKey: "media",
    title: "8. Giao diện & Banner + Thư viện CDN (Chống trùng tên)",
    badge: "Giao diện",
    badgeColor: "geekblue",
    summary:
      "Quản lý Hero/Promo Banner, cấu hình kệ lọc nhanh trang chủ và kho ảnh CDN với cơ chế sinh tên file duy nhất theo ngày giờ + UUID.",
    workflows: [
      {
        heading: "A. Banner Trang chủ & Kho ảnh CDN không trùng tên",
        steps: [
          "Mọi ảnh upload lên Local/R2/Cloudinary đều tự động gắn thêm mã thời gian (YYYYMMDD-HHmmss) + 6 ký tự UUID vào tên file để tránh ghi đè/trùng tên.",
          "Bấm vào ảnh bất kỳ trong Banner, Thư viện CDN hoặc Laptop để mở modal xem ảnh lớn; hỗ trợ chọn nhiều để xoá nhiều ảnh cũ.",
        ],
      },
    ],
  },
  {
    id: "testprocess",
    tabKey: "testprocess",
    iconKey: "testprocess",
    title: "9. Quản lý Quy trình Test 15 Bước",
    badge: "Kỹ thuật",
    badgeColor: "cyan",
    summary:
      "Tùy chỉnh tiêu đề, mô tả, cam kết bảo hành và danh sách 15 bước kiểm định phần cứng hiển thị công khai tại trang /quy-trinh-test.",
    workflows: [
      {
        heading: "A. Chỉnh sửa hoặc khôi phục mẫu 15 bước chuẩn",
        steps: [
          "Thêm, sửa, sắp xếp thứ tự các hạng mục kiểm tra máy (Ngoại hình, Màn hình, Pin, SSD, Tản nhiệt, Mainboard...).",
          "Tự động đồng bộ thương hiệu và hotline hiện tại của shop.",
        ],
      },
    ],
  },
  {
    id: "categories",
    tabKey: "categories",
    iconKey: "categories",
    title: "10. Quản lý Danh mục Sản phẩm",
    badge: "Cấu trúc",
    badgeColor: "default",
    summary:
      "Quản lý nhóm laptop dạng Table (tìm kiếm, sắp xếp theo thứ tự/số máy, checkbox xóa nhiều danh mục trống) hiển thị trên thanh lọc và kệ trang chủ.",
    workflows: [
      {
        heading: "A. Sắp xếp, Lọc & Xóa danh mục",
        steps: [
          "Thêm/sửa tên danh mục, đường dẫn slug, nhãn badge nổi bật và số thứ tự hiển thị (sortOrder).",
          "Hệ thống tự khóa checkbox với các danh mục đang có máy; chỉ cho phép chọn xóa hàng loạt các danh mục trống (0 máy).",
        ],
      },
    ],
  },
  {
    id: "chat",
    tabKey: "chat",
    iconKey: "chat",
    title: "11. Live Chat Tư vấn Khách hàng",
    badge: "CSKH",
    badgeColor: "cyan",
    summary:
      "Nhận và phản hồi tin nhắn trực tuyến từ khách đang xem máy trên website với bộ đếm tin chưa đọc ở menu và mẫu trả lời nhanh theo địa chỉ shop.",
    workflows: [
      {
        heading: "A. Phản hồi nhanh",
        steps: [
          "Theo dõi số badge tin chưa đọc trên menu Live Chat.",
          "Chọn hội thoại của khách để xem máy khách đang quan tâm và dùng nút câu trả lời nhanh hoặc gửi ảnh trực tiếp.",
        ],
      },
    ],
  },
  {
    id: "settings",
    tabKey: "settings",
    iconKey: "settings",
    title: "12. Tích hợp & Thanh toán (VietQR, Google Sheets, Telegram/ntfy, CDN)",
    badge: "Tích hợp",
    badgeColor: "orange",
    summary:
      "Cấu hình tài khoản ngân hàng sinh mã VietQR động, tiền cọc COD mặc định, đồng bộ đơn hàng Google Sheets, cảnh báo Telegram/ntfy và nguồn lưu trữ ảnh CDN.",
    workflows: [
      {
        heading: "A. Cấu hình Thanh toán & Thông báo",
        steps: [
          "Nhập Mã ngân hàng (MB, VCB, TCB...), Số tài khoản và Tên chủ TK để hệ thống tự sinh mã VietQR chính xác số tiền + nội dung đơn.",
          "Thiết lập Số tiền cọc COD mặc định (300.000đ - 500.000đ) và Google Apps Script Webhook / Telegram Bot / ntfy.",
        ],
      },
      {
        heading: "B. Tùy chỉnh Thanh Menu Admin",
        steps: [
          "Sidebar mặc định đã được sắp xếp theo nhóm tần suất sử dụng (Điều hành -> Bán hàng & CSKH -> Kho hàng & Nội dung -> Giao diện -> Cấu hình).",
          "Bấm 'Cài đặt Sidebar' ở cuối thanh menu trái để ẩn/hiện từng mục, đổi tên hiển thị hoặc sắp xếp lại thứ tự theo thói quen vận hành.",
        ],
      },
    ],
  },
  {
    id: "customers",
    tabKey: "customers",
    iconKey: "customers",
    title: "13. Quản lý Khách hàng & Hồ sơ 360°",
    badge: "CRM",
    badgeColor: "cyan",
    summary:
      "Theo dõi toàn bộ tài khoản thành viên lẫn khách đặt đơn vãng lai (nhóm theo SĐT), xem hồ sơ 360° và hỗ trợ chỉnh sửa/đặt lại mật khẩu hoặc xóa nhiều.",
    workflows: [
      {
        heading: "A. Tra cứu & Xem Hồ sơ Khách hàng 360°",
        steps: [
          "Lọc theo nhóm: Đã đăng ký tài khoản, Khách mua chưa đăng ký, Đã phát sinh đơn hàng, Đăng nhập Google.",
          "Bấm 'Hồ sơ' để xem toàn bộ lịch sử đơn hàng, lịch hẹn xem máy, giỏ hàng hiện tại, 15 lượt truy cập gần nhất và sửa thông tin / đặt lại mật khẩu cho khách.",
          "Tick chọn nhiều tài khoản thành viên để xóa hàng loạt (lịch sử đơn hàng và lịch hẹn cũ vẫn được giữ nguyên để đối soát).",
        ],
      },
    ],
  },
  {
    id: "analytics",
    tabKey: "analytics",
    iconKey: "analytics",
    title: "14. Thống kê Truy cập, IP/Địa điểm & Chuông Thông báo Admin",
    badge: "Realtime",
    badgeColor: "green",
    summary:
      "Theo dõi lượt truy cập thực tế (khách online 5 phút, hôm nay, tổng lượt), IP/khu vực/thiết bị qua /api/store-traffic và nhận cảnh báo hoạt động mới ở góc phải Header Admin.",
    workflows: [
      {
        heading: "A. Trung tâm Thông báo & Thống kê IP",
        steps: [
          "Bấm vào biểu tượng Chuông ở góc phải trên cùng Admin để xem nhanh Đơn mới, Khách đang online, Chat chờ và Thu cũ/Lịch hẹn mới; bấm vào từng dòng để nhảy thẳng tới tab xử lý.",
          "Trong tab Thống kê truy cập, xem Top trang được quan tâm, Top khu vực truy cập, lọc theo Khách đã đăng nhập / Khách vãng lai và dọn log cũ > 30 ngày định kỳ.",
        ],
      },
    ],
  },
];

interface DraftWorkflowGroup {
  heading: string;
  stepsText: string;
}

export function AdminOperationsDocsPanel({
  initialOperationsDocsJson,
  notify,
  onSaved,
  onNavigateTab,
}: {
  initialOperationsDocsJson?: string;
  notify?: (type: "ok" | "err", text: string) => void;
  onSaved?: (operationsDocsJson: string) => void;
  onNavigateTab: (tabKey: string) => void;
}) {
  const initialSections = useMemo(() => {
    const parsed = parseJsonSafe<StoredDocSection[]>(
      initialOperationsDocsJson || "",
      []
    );
    if (Array.isArray(parsed) && parsed.length > 0) {
      // Giữ lại các mục tùy chỉnh & hợp nhất các mục hệ thống mới nếu thiếu
      const existingIds = new Set(parsed.map((s) => s.id));
      const missingDefaults = DEFAULT_DOC_SECTIONS.filter(
        (d) => !existingIds.has(d.id)
      );
      return [...parsed, ...missingDefaults];
    }
    return DEFAULT_DOC_SECTIONS;
  }, [initialOperationsDocsJson]);

  const [sections, setSections] = useState<StoredDocSection[]>(initialSections);
  const [query, setQuery] = useState("");
  const [saving, setSaving] = useState(false);

  // Modal Create/Edit Workflow Doc Section
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [fTitle, setFTitle] = useState("");
  const [fBadge, setFBadge] = useState("Nội bộ");
  const [fBadgeColor, setFBadgeColor] = useState("cyan");
  const [fTabKey, setFTabKey] = useState("");
  const [fSummary, setFSummary] = useState("");
  const [fWorkflows, setFWorkflows] = useState<DraftWorkflowGroup[]>([
    { heading: "A. Các bước thực hiện", stepsText: "" },
  ]);

  const [deleteTarget, setDeleteTarget] = useState<StoredDocSection | null>(null);

  useEffect(() => {
    setSections(initialSections);
  }, [initialSections]);

  const persistSections = async (
    nextSections: StoredDocSection[],
    successMsg: string
  ) => {
    setSaving(true);
    try {
      const jsonStr = JSON.stringify(nextSections);
      const res = await fetch("/api/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ operationsDocsJson: jsonStr }),
      });
      if (!res.ok) {
        notify?.("err", "Không thể lưu tài liệu vận hành vào hệ thống.");
        return false;
      }
      setSections(nextSections);
      onSaved?.(jsonStr);
      notify?.("ok", successMsg);
      return true;
    } catch {
      notify?.("err", "Lỗi kết nối khi lưu tài liệu vận hành.");
      return false;
    } finally {
      setSaving(false);
    }
  };

  const openCreateModal = () => {
    setEditingId(null);
    setFTitle("");
    setFBadge("Quy trình riêng");
    setFBadgeColor("cyan");
    setFTabKey("");
    setFSummary("");
    setFWorkflows([{ heading: "A. Quy trình thực hiện", stepsText: "" }]);
    setModalOpen(true);
  };

  const openEditModal = (sec: StoredDocSection) => {
    setEditingId(sec.id);
    setFTitle(sec.title);
    setFBadge(sec.badge);
    setFBadgeColor(sec.badgeColor || "cyan");
    setFTabKey(sec.tabKey || "");
    setFSummary(sec.summary);
    setFWorkflows(
      sec.workflows.length > 0
        ? sec.workflows.map((w) => ({
            heading: w.heading,
            stepsText: w.steps.join("\n"),
          }))
        : [{ heading: "A. Quy trình thực hiện", stepsText: "" }]
    );
    setModalOpen(true);
  };

  const handleSaveModal = async () => {
    if (fTitle.trim().length < 3) {
      notify?.("err", "Vui lòng nhập tiêu đề quy trình (tối thiểu 3 ký tự).");
      return;
    }
    if (fSummary.trim().length < 5) {
      notify?.("err", "Vui lòng nhập mô tả ngắn cho quy trình.");
      return;
    }

    const cleanedWorkflows: DocWorkflowGroup[] = fWorkflows
      .map((w) => ({
        heading: w.heading.trim() || "Các bước thực hiện",
        steps: w.stepsText
          .split(/\r?\n/)
          .map((s) => s.trim())
          .filter(Boolean),
      }))
      .filter((w) => w.steps.length > 0);

    if (cleanedWorkflows.length === 0) {
      notify?.("err", "Vui lòng nhập ít nhất 1 bước trong quy trình.");
      return;
    }

    let nextSections: StoredDocSection[];
    if (editingId) {
      nextSections = sections.map((sec) =>
        sec.id === editingId
          ? {
              ...sec,
              title: fTitle.trim(),
              badge: fBadge.trim() || "Nội bộ",
              badgeColor: fBadgeColor,
              tabKey: fTabKey || undefined,
              summary: fSummary.trim(),
              workflows: cleanedWorkflows,
            }
          : sec
      );
    } else {
      const newSec: StoredDocSection = {
        id: `custom-${Date.now()}`,
        title: fTitle.trim(),
        badge: fBadge.trim() || "Quy trình riêng",
        badgeColor: fBadgeColor,
        tabKey: fTabKey || undefined,
        iconKey: fTabKey || "doc",
        summary: fSummary.trim(),
        workflows: cleanedWorkflows,
        isCustom: true,
      };
      nextSections = [newSec, ...sections];
    }

    const ok = await persistSections(
      nextSections,
      editingId
        ? "Đã cập nhật quy trình tài liệu vận hành!"
        : "Đã thêm quy trình tài liệu vận hành mới!"
    );
    if (ok) {
      setModalOpen(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    const nextSections = sections.filter((s) => s.id !== deleteTarget.id);
    const ok = await persistSections(
      nextSections,
      `Đã xóa quy trình "${deleteTarget.title}".`
    );
    if (ok) setDeleteTarget(null);
  };

  const handleResetDefaults = async () => {
    const customOnly = sections.filter((s) => s.isCustom);
    const merged = [...customOnly, ...DEFAULT_DOC_SECTIONS];
    await persistSections(
      merged,
      "Đã cập nhật bộ tài liệu hệ thống mới nhất (vẫn giữ các quy trình riêng của bạn)!"
    );
  };

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return sections;
    return sections.filter((sec) => {
      const hay = [
        sec.title,
        sec.badge,
        sec.summary,
        ...sec.workflows.flatMap((w) => [w.heading, ...w.steps]),
      ]
        .join(" ")
        .toLowerCase();
      return hay.includes(q);
    });
  }, [sections, query]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <h2 className="font-hud text-lg font-bold text-[var(--text)] flex items-center gap-2">
            <BookOpen className="h-5 w-5 text-[var(--cyan)]" />
            Tài Liệu Nghiệp Vụ &amp; Quy Trình Vận Hành ({sections.length})
          </h2>
          <p className="mt-1 text-xs sm:text-sm text-[var(--muted)]">
            Tổng hợp quy trình chuẩn của hệ thống và cho phép cửa hàng tự tạo thêm, chỉnh sửa quy trình SOP riêng.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Input
            allowClear
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            prefix={<Search className="h-3.5 w-3.5 text-[var(--muted)]" />}
            placeholder="Tìm nhanh nghiệp vụ (VietQR, AI, Thu cũ...)"
            className="w-full sm:w-64"
          />
          <button
            type="button"
            disabled={saving}
            onClick={handleResetDefaults}
            title="Đồng bộ lại các mục hướng dẫn chuẩn mới nhất của hệ thống"
            className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-400/40 bg-cyan-500/10 px-3 py-2 font-hud text-xs font-semibold text-[var(--cyan)] hover:bg-cyan-500/20 disabled:opacity-50"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Đồng bộ mẫu chuẩn
          </button>
          <button
            type="button"
            onClick={openCreateModal}
            className="hud-btn-gold hud-chamfer-sm inline-flex items-center gap-1.5 px-3.5 py-2 font-hud text-xs font-bold uppercase"
          >
            <Plus className="h-4 w-4" /> Thêm quy trình mới
          </button>
        </div>
      </div>

      {/* Quick Jump Checklist Banner */}
      <div className="hud-frame p-4 border-cyan-400/35 bg-cyan-500/8 space-y-2.5">
        <div className="font-hud text-xs font-bold uppercase text-[var(--cyan)] flex items-center gap-1.5">
          <CheckCircle2 className="h-4 w-4" />
          Quy tắc vàng khi vận hành hàng ngày
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 text-xs text-[var(--text)]">
          <div className="rounded-lg border border-[var(--border)] bg-[var(--surface)]/70 p-2.5">
            <strong className="text-[var(--amber)]">1. Đối soát trước, xác nhận sau:</strong>{" "}
            Luôn kiểm tra app ngân hàng trước khi bấm xác nhận cọc/đủ. Nếu chưa nhận tiền, chọn{" "}
            <span className="text-red-300 font-semibold">⚠ Chưa nhận được tiền / Lỗi CK</span>.
          </div>
          <div className="rounded-lg border border-[var(--border)] bg-[var(--surface)]/70 p-2.5">
            <strong className="text-[var(--cyan)]">2. Tự động Flash Sale 0h &amp; 12h:</strong>{" "}
            Job tự động nâng +500k &amp; giảm về giá gốc tối đa 5 máy còn hàng mỗi 12 tiếng, hết giờ tự trả về giá bình thường.
          </div>
          <div className="rounded-lg border border-[var(--border)] bg-[var(--surface)]/70 p-2.5">
            <strong className="text-emerald-300">3. Tự động hoá AI khi nhập máy mới:</strong>{" "}
            Sau khi đăng máy mới, vào <strong>Đánh giá</strong> bấm AI tạo 3 review và vào <strong>Blog &amp; SEO</strong> bấm Tạo bài viết AI (5 bài/máy).
          </div>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="hud-frame p-8 text-center text-sm text-[var(--muted)]">
          Không tìm thấy mục tài liệu nào khớp từ khoá &ldquo;{query}&rdquo;.
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {filtered.map((sec) => {
            const Icon = ICON_MAP[sec.iconKey || sec.id] || FileText;
            return (
              <section
                key={sec.id}
                className="hud-frame p-4 sm:p-5 space-y-3.5 flex flex-col justify-between"
              >
                <div className="space-y-3">
                  <div className="flex flex-wrap items-start justify-between gap-2 border-b border-[var(--border)]/70 pb-2.5">
                    <div className="space-y-1 min-w-0 flex-1">
                      <h3 className="font-hud text-sm sm:text-base font-bold text-[var(--text)] flex items-center gap-2">
                        <Icon className="h-4 w-4 text-[var(--amber)] shrink-0" />
                        <span className="break-words">{sec.title}</span>
                      </h3>
                      <p className="text-xs text-[var(--muted)] leading-relaxed">
                        {sec.summary}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {sec.isCustom && (
                        <Tag color="gold" className="!m-0 font-hud text-[10px]">
                          Tự thêm
                        </Tag>
                      )}
                      <Tag color={sec.badgeColor} className="!m-0 font-hud text-[10px]">
                        {sec.badge}
                      </Tag>
                    </div>
                  </div>

                  <div className="space-y-3">
                    {sec.workflows.map((wf, idx) => (
                      <div key={idx} className="space-y-1.5">
                        <div className="font-hud text-xs font-bold text-[var(--cyan)]">
                          {wf.heading}
                        </div>
                        <ul className="space-y-1.5 pl-4 list-disc marker:text-[var(--amber)] text-xs text-[var(--text)]/90 leading-relaxed">
                          {wf.steps.map((s, si) => (
                            <li key={si}>{s}</li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="pt-2.5 border-t border-[var(--border)]/60 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    {sec.tabKey && (
                      <button
                        type="button"
                        onClick={() => onNavigateTab(sec.tabKey!)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-400/40 bg-cyan-500/10 px-3 py-1.5 font-hud text-[11px] font-bold text-[var(--cyan)] hover:bg-cyan-500/20 transition-colors"
                      >
                        Mở mục tương ứng <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => openEditModal(sec)}
                      className="inline-flex items-center gap-1 rounded-lg border border-amber-400/45 bg-amber-500/10 px-2.5 py-1.5 font-hud text-[11px] font-semibold text-[var(--amber)] hover:bg-amber-500/20"
                    >
                      <Edit3 className="h-3 w-3" /> Sửa
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(sec)}
                      aria-label={`Xóa quy trình ${sec.title}`}
                      className="inline-flex items-center gap-1 rounded-lg border border-red-500/40 bg-red-500/10 px-2 py-1.5 font-hud text-[11px] text-red-400 hover:bg-red-500/20"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </section>
            );
          })}
        </div>
      )}

      {/* Modal Thêm / Sửa Quy trình Tài liệu vận hành */}
      <Modal
        open={modalOpen}
        onCancel={() => setModalOpen(false)}
        onOk={handleSaveModal}
        confirmLoading={saving}
        width={760}
        okText={editingId ? "Lưu thay đổi" : "Thêm quy trình"}
        cancelText="Hủy"
        title={
          <span className="font-hud text-sm font-bold text-[var(--amber)]">
            {editingId
              ? "Chỉnh Sửa Quy Trình Tài Liệu Vận Hành"
              : "Tạo Quy Trình Tài Liệu Vận Hành Mới"}
          </span>
        }
      >
        <div className="space-y-4 py-2">
          <div>
            <label className="mb-1 block font-hud text-xs text-[var(--muted)]">
              Tiêu đề quy trình *
            </label>
            <Input
              value={fTitle}
              onChange={(e) => setFTitle(e.target.value)}
              placeholder="vd: 13. Quy trình Giao nhận & Đóng gói Ship Tỉnh"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="mb-1 block font-hud text-xs text-[var(--muted)]">
                Nhãn Badge
              </label>
              <Input
                value={fBadge}
                onChange={(e) => setFBadge(e.target.value)}
                placeholder="vd: Kho vận, Bảo hành..."
              />
            </div>
            <div>
              <label className="mb-1 block font-hud text-xs text-[var(--muted)]">
                Màu Badge
              </label>
              <Select
                value={fBadgeColor}
                onChange={(val) => setFBadgeColor(val)}
                className="!w-full"
                options={BADGE_COLOR_OPTIONS}
              />
            </div>
            <div>
              <label className="mb-1 block font-hud text-xs text-[var(--muted)]">
                Liên kết nhanh Tab Admin
              </label>
              <Select
                value={fTabKey}
                onChange={(val) => setFTabKey(val)}
                className="!w-full"
                options={TAB_OPTIONS}
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block font-hud text-xs text-[var(--muted)]">
              Mô tả ngắn *
            </label>
            <Input.TextArea
              rows={2}
              value={fSummary}
              onChange={(e) => setFSummary(e.target.value)}
              placeholder="Tóm tắt mục đích và phạm vi áp dụng của quy trình này..."
            />
          </div>

          <div className="space-y-3 border-t border-[var(--border)] pt-3">
            <div className="flex items-center justify-between">
              <span className="font-hud text-xs font-bold uppercase text-[var(--cyan)]">
                Các nhóm bước thực hiện ({fWorkflows.length})
              </span>
              <button
                type="button"
                onClick={() =>
                  setFWorkflows((prev) => [
                    ...prev,
                    {
                      heading: `${String.fromCharCode(65 + prev.length)}. Nhóm bước tiếp theo`,
                      stepsText: "",
                    },
                  ])
                }
                className="inline-flex items-center gap-1 rounded-lg border border-cyan-400/45 bg-cyan-500/10 px-2.5 py-1 font-hud text-[11px] font-semibold text-[var(--cyan)] hover:bg-cyan-500/20"
              >
                <Plus className="h-3 w-3" /> Thêm nhóm bước
              </button>
            </div>

            {fWorkflows.map((wf, idx) => (
              <div
                key={idx}
                className="rounded-xl border border-[var(--border)] bg-[var(--surface-2)]/50 p-3 space-y-2"
              >
                <div className="flex items-center gap-2">
                  <Input
                    value={wf.heading}
                    onChange={(e) => {
                      const val = e.target.value;
                      setFWorkflows((prev) =>
                        prev.map((item, i) =>
                          i === idx ? { ...item, heading: val } : item
                        )
                      );
                    }}
                    placeholder="vd: A. Chuẩn bị trước khi đóng gói"
                    className="flex-1"
                  />
                  {fWorkflows.length > 1 && (
                    <button
                      type="button"
                      onClick={() =>
                        setFWorkflows((prev) => prev.filter((_, i) => i !== idx))
                      }
                      aria-label="Xóa nhóm bước"
                      className="rounded-lg border border-red-500/40 bg-red-500/10 p-1.5 text-red-400 hover:bg-red-500/20"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
                <Input.TextArea
                  rows={3}
                  value={wf.stepsText}
                  onChange={(e) => {
                    const val = e.target.value;
                    setFWorkflows((prev) =>
                      prev.map((item, i) =>
                        i === idx ? { ...item, stepsText: val } : item
                      )
                    );
                  }}
                  placeholder="Nhập mỗi bước trên 1 dòng (ấn Enter để xuống bước mới)..."
                />
              </div>
            ))}
          </div>
        </div>
      </Modal>

      <DeleteConfirmModal
        open={Boolean(deleteTarget)}
        title="Xác nhận xóa quy trình"
        description={`Bạn có chắc muốn xóa quy trình "${deleteTarget?.title || ""}" khỏi Tài liệu vận hành không?`}
        loading={saving}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}

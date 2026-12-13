"use client";

import React, { useMemo, useState } from "react";
import { Input, Tag } from "antd";
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Flame,
  FolderTree,
  Globe,
  Image as ImageIcon,
  Images,
  Laptop,
  MessageCircle,
  Newspaper,
  Repeat,
  Search,
  Settings,
  ShieldCheck,
  ShoppingBag,
  Star,
} from "lucide-react";

interface DocSection {
  id: string;
  tabKey?: string;
  title: string;
  badge: string;
  badgeColor: string;
  icon: React.ComponentType<{ className?: string }>;
  summary: string;
  workflows: Array<{
    heading: string;
    steps: string[];
  }>;
  tips?: string[];
}

const DOC_SECTIONS: DocSection[] = [
  {
    id: "branding",
    tabKey: "branding",
    title: "1. Quản lý Thương hiệu & SEO Toàn Hệ Thống (Đóng gói White-Label)",
    badge: "Thương hiệu",
    badgeColor: "cyan",
    icon: Globe,
    summary:
      "Thay đổi đồng nhất toàn bộ Tên thương hiệu, Khu vực, Địa chỉ, SĐT/Zalo, Logo, Favicon, Ảnh OG chia sẻ MXH và Tên miền SEO trên cả trang khách lẫn trang Admin — sẵn sàng đóng gói bàn giao cho bất kỳ cửa hàng nào.",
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
          "Điền Tên miền chính thức (Site URL, ví dụ https://tenmien-shop.vn) để toàn bộ thẻ Canonical, OpenGraph và Sitemap xuất đúng domain thật thay vì localhost.",
          "Bấm 'Tự sinh SEO theo thương hiệu' để điền nhanh Meta Title, Meta Description, Keywords và xem trước trực tiếp kết quả Google + thẻ chia sẻ Zalo/Facebook.",
        ],
      },
    ],
  },
  {
    id: "orders",
    tabKey: "orders",
    title: "2. Quy trình Xử lý Đơn hàng & Đối soát VietQR",
    badge: "Cốt lõi",
    badgeColor: "gold",
    icon: ShoppingBag,
    summary:
      "Quản lý toàn bộ đơn đặt mua từ website, hỗ trợ 3 hình thức nhận/giao hàng, đối soát chuyển khoản VietQR tự động/thủ công và đồng bộ Google Sheets.",
    workflows: [
      {
        heading: "A. 3 Hình thức nhận & giao hàng",
        steps: [
          "Nhận hàng tại shop (SHOP_PICKUP): Không bắt buộc đặt cọc. Khách có thể tick tùy chọn đặt cọc trước để Shop ưu tiên giữ máy.",
          "Giao miễn phí nội thành ≤20km (FREE_CITY_20KM): Giao miễn phí 0đ trong bán kính 20km. Không bắt buộc đặt cọc; có tùy chọn cọc trước để ưu tiên giữ máy & giao nhanh.",
          "Giao tận nơi / COD toàn quốc (DELIVERY): Yêu cầu đặt cọc theo cấu hình số tiền cọc COD của shop (mặc định 300.000đ - 500.000đ), phần còn lại thanh toán khi kiểm tra nhận máy.",
        ],
      },
      {
        heading: "B. Luồng 5 trạng thái thanh toán & Xử lý lỗi chuyển khoản",
        steps: [
          "UNPAID (Chờ thanh toán): Đơn mới tạo chưa ghi nhận giao dịch.",
          "CUSTOMER_REPORTED (Khách báo đã CK): Khách đã bấm nút 'Tôi đã chuyển khoản xong'. Chủ shop kiểm tra biến động số dư ngân hàng.",
          "Nếu ĐÃ nhận tiền: Bấm '✓ Xác nhận đã nhận cọc' (DEPOSIT_PAID) hoặc '✓ Xác nhận đã thanh toán đủ' (PAID). Hệ thống tự chuyển đơn Mới -> Đã xác nhận.",
          "Nếu CHƯA nhận được tiền / Lỗi ngân hàng: Bấm '⚠ Chưa nhận được tiền / Lỗi CK' (PAYMENT_ISSUE). Khi tra cứu đơn tại /tra-cuu-don-hang, khách sẽ thấy cảnh báo rõ ràng để kiểm tra lại app ngân hàng, chuyển lại bằng mã VietQR hoặc gửi biên lai qua Zalo/Hotline, và có thể bấm 'Tôi đã chuyển khoản lại xong'.",
          "Lưu ý khi đơn ĐÃ HUỶ (CANCELLED): Hệ thống tự động ẩn toàn bộ nút xác nhận nhận cọc / thanh toán đủ / báo lỗi để tránh thao tác nhầm.",
        ],
      },
      {
        heading: "C. Tải lại, Lọc & Tích hợp",
        steps: [
          "Dùng nút 'Tải lại' ở góc phải để lấy danh sách đơn mới nhất từ server mà không cần F5 cả trang.",
          "Dùng Select AntD để đổi nhanh trạng thái thanh toán, lọc theo trạng thái đơn, trạng thái thanh toán, phương thức (COD/VietQR) và tìm theo mã đơn, SĐT, tên máy.",
          "Nếu Google Sheets hoặc thông báo Telegram/ntfy bị lỗi mạng lúc khách đặt, bấm nút gửi lại ngay ở chân thẻ đơn hàng.",
        ],
      },
    ],
  },
  {
    id: "laptops",
    tabKey: "laptops",
    title: "2. Quản lý Bài viết Laptop, Nâng cấp & Bộ FAQ",
    badge: "Sản phẩm",
    badgeColor: "cyan",
    icon: Laptop,
    summary:
      "Đăng, chỉnh sửa, nhân bản, ẩn/hiện sản phẩm laptop kèm thông số chi tiết, tùy chọn nâng cấp RAM/SSD, thư viện ảnh và bộ câu hỏi FAQ.",
    workflows: [
      {
        heading: "A. Đăng & Chỉnh sửa sản phẩm",
        steps: [
          "Điền thông số chuẩn (CPU, RAM, SSD, GPU, Màn hình, Pin, Trọng lượng, Bảo hành, Tình trạng máy).",
          "Có thể dùng AI hỗ trợ viết tóm tắt và mô tả chi tiết chuẩn SEO ngay trong form đăng bài.",
          "Upload ảnh bìa, nhiều ảnh gallery chi tiết và link video review thực tế.",
        ],
      },
      {
        heading: "B. Tùy chọn nâng cấp & Quản lý bộ câu hỏi FAQ",
        steps: [
          "Thêm các gói nâng cấp (ví dụ: +8GB RAM, +SSD 512GB) kèm giá cộng thêm để khách tự chọn trước khi đặt hàng.",
          "Trong mục Hỏi đáp (FAQ), bấm nút 'Quản lý bộ câu hỏi' để mở modal xem, thêm, sửa, xoá bộ câu hỏi mẫu dùng chung nhanh cho các máy.",
        ],
      },
      {
        heading: "C. Chọn nhiều & Xoá hàng loạt",
        steps: [
          "Danh sách sản phẩm dùng bảng AntD có checkbox chọn nhiều dòng, cho phép xoá nhiều bài viết cùng lúc với modal xác nhận an toàn.",
        ],
      },
    ],
  },
  {
    id: "blog",
    tabKey: "blog",
    title: "3. Blog Tin Tức, Rich Editor Base64 & Tạo bài viết AI",
    badge: "SEO & AI",
    badgeColor: "purple",
    icon: Newspaper,
    summary:
      "Xây dựng hệ thống bài viết SEO chuyên sâu gắn trực tiếp sản phẩm, hỗ trợ soạn thảo Rich Text dán ảnh Base64 và tạo tự động 5 bài/máy từ Google.",
    workflows: [
      {
        heading: "A. Soạn thảo Rich Text & Ảnh bìa từ CDN",
        steps: [
          "Ô nội dung bài viết hỗ trợ thanh công cụ H2, H3, Đoạn, In đậm, In nghiêng, Danh sách và Chèn ảnh Base64.",
          "Có thể nhấn Ctrl+V để dán nhanh nội dung từ Word/Google Docs/Web bao gồm cả ảnh chụp màn hình (tự động nén & nhúng dạng data:image/...;base64).",
          "Ở mục Ảnh bìa bài viết, bấm 'Chọn ảnh từ CDN' để mở modal Thư viện CDN (có tìm kiếm & phân trang) chọn lại ảnh đã upload mà không cần tải lên lại.",
        ],
      },
      {
        heading: "B. Chức năng 'Tạo bài viết AI (5 bài/máy)'",
        steps: [
          "Khi bấm nút 'Tạo bài viết AI (5 bài/máy)', hệ thống quét toàn bộ danh sách laptop đang hiển thị.",
          "Máy nào đã có đủ 5 bài viết liên kết sẽ tự động được BỎ QUA.",
          "Với mỗi máy chưa đủ 5 bài, hệ thống lấy tên + cấu hình để tìm top 5 bài viết khác tên miền trên Google/Web, tổng hợp nội dung và viết lại thành tối đa 5 bài viết khác nhau (Thiết kế, Hiệu năng, Màn hình & Pin, Kinh nghiệm mua 15 bước, Đối tượng phù hợp).",
          "Hiển thị thanh tiến trình trực tiếp từng máy; các bài viết được xuất bản kèm ảnh sản phẩm, meta SEO và link sản phẩm.",
        ],
      },
      {
        heading: "C. Kiểm tra trùng lặp & Phân trang công khai",
        steps: [
          "Trong modal sửa bài có nút 'Kiểm tra trùng lặp' để đo tỷ lệ % độ mới nội dung so với các bài đã đăng.",
          "Trang công khai /tin-tuc đã có tìm kiếm và phân trang 12 bài/trang để khách hàng dễ đọc.",
        ],
      },
    ],
  },
  {
    id: "reviews",
    tabKey: "reviews",
    title: "4. Đánh giá Khách hàng & AI Fake Review",
    badge: "Uy tín",
    badgeColor: "green",
    icon: Star,
    summary:
      "Quản lý đánh giá sản phẩm theo danh sách, lọc giữa đánh giá người dùng thật và AI Seed, chỉnh sửa nội dung và tạo đánh giá tự nhiên.",
    workflows: [
      {
        heading: "A. Tự động tạo 3 đánh giá AI cho máy chưa có review",
        steps: [
          "Bấm nút 'AI Tạo Đánh Giá' để hệ thống quét toàn bộ danh sách máy.",
          "Máy nào chưa có đánh giá sẽ tự động được thêm 3 đánh giá với họ tên người Việt tự nhiên, nội dung sát cấu hình máy và ngày mua rải đều khác nhau.",
        ],
      },
      {
        heading: "B. Lọc, Chỉnh sửa & Chọn nhiều để Xoá",
        steps: [
          "Lọc nhanh theo nguồn: Tất cả / Khách thật / AI Seed, tìm theo tên khách hoặc sản phẩm.",
          "Cho phép chỉnh sửa nội dung, số sao, ngày mua, trạng thái duyệt hiển thị hoặc tick chọn nhiều để xoá hàng loạt.",
        ],
      },
    ],
  },
  {
    id: "tradein",
    tabKey: "tradein",
    title: "5. Thu cũ Đổi mới & Lịch hẹn xem máy",
    badge: "Dịch vụ",
    badgeColor: "blue",
    icon: Repeat,
    summary:
      "Tiếp nhận thông tin máy cũ khách muốn bán/đổi và lịch hẹn khách tới cửa hàng test máy trực tiếp.",
    workflows: [
      {
        heading: "A. Quy trình xử lý Thu cũ & Lịch hẹn",
        steps: [
          "Sử dụng bộ lọc trạng thái, tìm kiếm theo SĐT/tên khách/mẫu máy và phân trang để theo dõi danh sách.",
          "Với yêu cầu Thu cũ: Liên hệ kiểm tra tình trạng, nhập mức giá dự kiến thu vào và chuyển trạng thái Đã báo giá / Hoàn tất.",
          "Với Lịch hẹn xem máy: Xác nhận khung giờ khách đến để kỹ thuật viên chuẩn bị máy sạch đẹp và sạc sẵn trước.",
        ],
      },
    ],
  },
  {
    id: "marketing",
    tabKey: "marketing",
    title: "6. Flash Sale Tự Động 12 Tiếng (0h & 12h) & Mã Giảm Giá",
    badge: "Khuyến mãi",
    badgeColor: "volcano",
    icon: Flame,
    summary:
      "Tự động chạy job Flash Sale 2 phiên/ngày (00:00–12:00 & 12:00–24:00) lấy tối đa 5 máy còn hàng, cộng +500.000đ giá niêm yết rồi giảm về đúng giá bán gốc; hết phiên tự trả về giá bình thường.",
    workflows: [
      {
        heading: "A. Job Auto Flash Sale 2 lần/ngày (00:00 & 12:00)",
        steps: [
          "Mỗi phiên kéo dài đúng 12 tiếng (00:00–12:00 và 12:00–24:00 giờ Việt Nam): Hệ thống lấy tối đa 5 máy đang Còn hàng (còn ≤5 máy lấy hết, >5 máy xoay vòng ngẫu nhiên 5 máy).",
          "Hệ thống tự sao lưu giá gốc, nâng giá niêm yết lên +500.000đ và đặt Giá Flash Sale đúng bằng giá bán gốc (rẻ hơn giá niêm yết 500.000đ, đồng nhất trên mọi thẻ máy, trang chi tiết và giỏ đặt mua).",
          "Khi hết 12 tiếng (hoặc khi tắt sale / đánh dấu Đã bán), hệ thống tự động khôi phục chính xác giá bán bình thường ban đầu cho sản phẩm.",
        ],
      },
      {
        heading: "B. Gán Flash Sale thủ công & Mã Voucher",
        steps: [
          "Có thể gán thêm máy vào Flash Sale thủ công (giá sale bắt buộc rẻ hơn giá đang bán) hoặc bấm 'Xoay vòng 5 máy ngay' bất kỳ lúc nào.",
          "Tạo mã Voucher giảm theo % (có giới hạn giảm tối đa) hoặc giảm số tiền cố định, kèm giá trị đơn tối thiểu, số lượt dùng và ngày hết hạn.",
        ],
      },
    ],
  },
  {
    id: "media_cdn",
    tabKey: "media",
    title: "7. Giao diện & Banner Trang Chủ + Thư viện CDN",
    badge: "Giao diện",
    badgeColor: "geekblue",
    icon: Images,
    summary:
      "Quản lý Banner trang chủ (Hero Banner, Promo Banner), cấu hình các dải lọc nhanh / danh mục nổi bật ngoài trang chủ và dọn dẹp kho ảnh CDN.",
    workflows: [
      {
        heading: "A. Banner Quảng Cáo, Kệ Trang Chủ & Kho Ảnh CDN",
        steps: [
          "Tab 'Giao diện & Banner' quản lý Hero Banner, Promo Banner và cấu hình các nút lọc nhanh / kệ danh mục trên trang chủ & trang /laptop.",
          "Tab 'Thư viện CDN' liệt kê toàn bộ ảnh đã tải lên (bấm vào ảnh bất kỳ để mở modal phóng to xem rõ nét) và hỗ trợ chọn nhiều để xoá ảnh cũ.",
        ],
      },
    ],
  },
  {
    id: "testprocess",
    tabKey: "testprocess",
    title: "8. Quản lý Quy trình Test 15 Bước",
    badge: "Kỹ thuật",
    badgeColor: "cyan",
    icon: ShieldCheck,
    summary:
      "Tùy chỉnh toàn bộ tiêu đề, mô tả, cam kết bảo hành và danh sách 15 bước kiểm định phần cứng hiển thị công khai tại trang /quy-trinh-test.",
    workflows: [
      {
        heading: "A. Chỉnh sửa hoặc khôi phục mẫu 15 bước chuẩn",
        steps: [
          "Thêm, sửa, sắp xếp thứ tự các hạng mục kiểm tra máy (Ngoại hình, Màn hình, Pin, SSD, Tản nhiệt, Mainboard...).",
          "Tự động đồng bộ thương hiệu và hotline hiện tại của shop khi chưa nhập nội dung tùy chỉnh.",
        ],
      },
    ],
  },
  {
    id: "categories",
    tabKey: "categories",
    title: "8. Quản lý Danh mục Sản phẩm",
    badge: "Cấu trúc",
    badgeColor: "default",
    icon: FolderTree,
    summary:
      "Phân loại nhóm laptop (Laptop Văn phòng, Gaming, Đồ họa, ThinkPad...) giúp khách lọc nhanh ngoài trang chủ.",
    workflows: [
      {
        heading: "A. Sắp xếp & Nhãn danh mục",
        steps: [
          "Thêm/sửa tên danh mục, đường dẫn slug, nhãn badge nổi bật và số thứ tự hiển thị (`sortOrder`).",
          "Lưu ý kiểm tra số lượng máy thuộc danh mục trước khi xoá danh mục.",
        ],
      },
    ],
  },
  {
    id: "chat",
    tabKey: "chat",
    title: "9. Live Chat Tư vấn Khách hàng",
    badge: "CSKH",
    badgeColor: "cyan",
    icon: MessageCircle,
    summary:
      "Nhận và phản hồi tin nhắn trực tuyến từ khách đang xem máy trên website với bộ đếm tin chưa đọc ở menu.",
    workflows: [
      {
        heading: "A. Phản hồi nhanh",
        steps: [
          "Theo dõi số badge tin chưa đọc trên menu Live Chat.",
          "Chọn hội thoại của khách để xem máy khách đang quan tâm và nhắn tư vấn trực tiếp.",
        ],
      },
    ],
  },
  {
    id: "settings",
    tabKey: "settings",
    title: "11. Tích hợp & Thanh toán (VietQR, Google Sheets, Telegram/ntfy, CDN)",
    badge: "Tích hợp",
    badgeColor: "orange",
    icon: Settings,
    summary:
      "Cấu hình tài khoản ngân hàng sinh mã VietQR động, tiền cọc COD mặc định, đồng bộ đơn hàng Google Sheets, cảnh báo Telegram/ntfy và nguồn lưu trữ ảnh CDN.",
    workflows: [
      {
        heading: "A. Cấu hình Thanh toán & Thông báo",
        steps: [
          "Nhập Mã ngân hàng (MB, VCB, TCB...), Số tài khoản và Tên chủ TK để hệ thống tự sinh mã VietQR chính xác số tiền + nội dung đơn.",
          "Thiết lập Số tiền cọc COD mặc định (ví dụ 300.000đ - 500.000đ) và thông tin Google Apps Script Webhook / Telegram Bot / ntfy.",
        ],
      },
      {
        heading: "B. Tùy chỉnh Thanh Menu Admin",
        steps: [
          "Bấm 'Cài đặt Sidebar' ở cuối thanh menu trái để ẩn/hiện từng mục, đổi tên hiển thị hoặc sắp xếp thứ tự menu theo thói quen vận hành.",
        ],
      },
    ],
  },
];

export function AdminOperationsDocsPanel({
  onNavigateTab,
}: {
  onNavigateTab: (tabKey: string) => void;
}) {
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return DOC_SECTIONS;
    return DOC_SECTIONS.filter((sec) => {
      const hay = [
        sec.title,
        sec.summary,
        ...sec.workflows.flatMap((w) => [w.heading, ...w.steps]),
      ]
        .join(" ")
        .toLowerCase();
      return hay.includes(q);
    });
  }, [query]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div>
          <h2 className="font-hud text-lg font-bold text-[var(--text)] flex items-center gap-2">
            <BookOpen className="h-5 w-5 text-[var(--cyan)]" />
            Tài Liệu Nghiệp Vụ &amp; Hướng Dẫn Vận Hành Hệ Thống
          </h2>
          <p className="mt-1 text-xs sm:text-sm text-[var(--muted)]">
            Tổng hợp đầy đủ quy trình quản lý đơn hàng, đối soát VietQR, sản phẩm, AI Blog, AI Đánh giá và cấu hình website.
          </p>
        </div>

        <Input
          allowClear
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          prefix={<Search className="h-3.5 w-3.5 text-[var(--muted)]" />}
          placeholder="Tìm nhanh nghiệp vụ (vd: VietQR, AI, cọc, 20km...)"
          className="w-full md:w-80"
        />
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
            <strong className="text-[var(--cyan)]">2. Chính sách cọc linh hoạt:</strong>{" "}
            Lấy tại shop &amp; Giao nội thành ≤20km <em>không bắt buộc cọc</em> (khách tự tick nếu muốn giữ máy); Ship COD toàn quốc mới yêu cầu cọc.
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
            const Icon = sec.icon;
            return (
              <section
                key={sec.id}
                className="hud-frame p-4 sm:p-5 space-y-3.5 flex flex-col justify-between"
              >
                <div className="space-y-3">
                  <div className="flex flex-wrap items-start justify-between gap-2 border-b border-[var(--border)]/70 pb-2.5">
                    <div className="space-y-1">
                      <h3 className="font-hud text-sm sm:text-base font-bold text-[var(--text)] flex items-center gap-2">
                        <Icon className="h-4 w-4 text-[var(--amber)] shrink-0" />
                        {sec.title}
                      </h3>
                      <p className="text-xs text-[var(--muted)] leading-relaxed">
                        {sec.summary}
                      </p>
                    </div>
                    <Tag color={sec.badgeColor} className="!m-0 shrink-0 font-hud text-[10px]">
                      {sec.badge}
                    </Tag>
                  </div>

                  <div className="space-y-3">
                    {sec.workflows.map((wf, idx) => (
                      <div key={idx} className="space-y-1.5">
                        <div className="font-hud text-xs font-bold text-[var(--cyan)]">
                          {wf.heading}
                        </div>
                        <ul className="space-y-1.5 pl-4 list-disc marker:text-[var(--amber)] text-xs text-[var(--text)]/90 leading-relaxed">
                          {wf.steps.map((step, sIdx) => (
                            <li key={sIdx}>{step}</li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </div>
                </div>

                {sec.tabKey && (
                  <div className="pt-2 border-t border-[var(--border)]/50 flex justify-end">
                    <button
                      type="button"
                      onClick={() => onNavigateTab(sec.tabKey!)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-400/40 bg-cyan-500/10 px-3 py-1.5 font-hud text-[11px] font-bold text-[var(--cyan)] hover:bg-cyan-500/20 transition-colors"
                    >
                      Mở mục này <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )}
              </section>
            );
          })}
        </div>
      )}

      <div className="hud-frame p-4 border-amber-400/30 bg-amber-500/8 flex items-start gap-2.5 text-xs text-[var(--muted)]">
        <AlertTriangle className="h-4 w-4 text-[var(--amber)] shrink-0 mt-0.5" />
        <span>
          Tài liệu được cập nhật đồng bộ cùng các tính năng hiện hành của hệ thống. Nếu bạn thay đổi thứ tự hoặc ẩn/hiện mục menu trong{" "}
          <button
            type="button"
            onClick={() => onNavigateTab("settings")}
            className="font-bold text-[var(--cyan)] underline"
          >
            Cài đặt &amp; Tích hợp
          </button>
          , mục <strong>Tài liệu vận hành</strong> vẫn có thể bật/tắt linh hoạt như các mục khác.
        </span>
      </div>
    </div>
  );
}

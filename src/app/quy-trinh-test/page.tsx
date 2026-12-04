import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  BatteryCharging,
  CalendarClock,
  CheckCircle2,
  Cpu,
  HardDrive,
  Laptop,
  Monitor,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Wrench,
} from "lucide-react";
import { getStoreShellData } from "@/lib/store-data";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { JsonLd } from "@/components/JsonLd";
import { buildBreadcrumbJsonLd, buildFaqJsonLd } from "@/lib/seo";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Quy Trình Kiểm Định Laptop 15 Bước & Cam Kết Minh Bạch",
  description:
    "Chi tiết 15 bước test phần cứng, màn hình, pin, SSD, stress CPU/GPU và kiểm tra Service Tag trước khi lên kệ tại Laptop Tân Bình.",
  alternates: {
    canonical: "/quy-trinh-test",
  },
};

const TEST_PHASES = [
  {
    phase: "Giai đoạn 1 • Bước 1 – 4",
    title: "Kiểm Tra Ngoại Hình, Bản Lề & Mainboard",
    accent: "text-[var(--cyan)] border-cyan-400/40 bg-cyan-500/10",
    icon: ShieldCheck,
    steps: [
      {
        num: "01",
        title: "Đối chiếu Serial / Service Tag gốc",
        detail:
          "Kiểm tra trùng khớp Service Tag / Serial Number trong BIOS với tem đáy máy và tra lịch sử xuất xưởng chính hãng (Dell, Lenovo, HP, Apple).",
      },
      {
        num: "02",
        title: "Soi khung vỏ, bản lề & ốc nguyên bản",
        detail:
          "Đánh giá độ cứng cáp bản lề khi mở 1 tay, kiểm tra vết cấn móp, gãy ngàm hoặc dấu hiệu cạy sửa thô bạo.",
      },
      {
        num: "03",
        title: "Mở đáy kiểm tra mainboard sạch zin",
        detail:
          "Xác nhận bo mạch nguyên bản chưa câu dây, không vô nước, không oxy hóa hay khò hàn IC nguồn/GPU.",
      },
      {
        num: "04",
        title: "Test hệ thống loa, micro & webcam",
        detail:
          "Kiểm tra âm lượng tối đa 2 kênh loa không rè màng, thử mic lọc ồn và kiểm tra độ nét Camera / IR FaceID.",
      },
    ],
  },
  {
    phase: "Giai đoạn 2 • Bước 5 – 8",
    title: "Màn Hình Hiển Thị & Nhập Liệu",
    accent: "text-[var(--amber)] border-amber-400/40 bg-amber-500/10",
    icon: Monitor,
    steps: [
      {
        num: "05",
        title: "Soi điểm chết, bầm sáng & hở sáng",
        detail:
          "Test lần lượt trên 6 dải màu thuần (Đen, Trắng, Đỏ, Xanh lá, Xanh dương, Xám) để loại trừ điểm chết, vết đốm phản quang hoặc sọc mờ.",
      },
      {
        num: "06",
        title: "Kiểm tra tần số quét & phủ màu",
        detail:
          "Xác nhận đúng thông số tấm nền thực tế (60Hz / 120Hz / 144Hz / 165Hz / OLED) và cảm ứng đa điểm (nếu có).",
      },
      {
        num: "07",
        title: "Test 100% phím nhấn & đèn nền LED",
        detail:
          "Kiểm tra hành trình gõ, độ nảy đồng đều từng phím trên keyboard tester, thử đèn nền 2 mức sáng và cảm biến vân tay.",
      },
      {
        num: "08",
        title: "Kiểm tra Touchpad & Trackpoint",
        detail:
          "Thử thao tác đa điểm 2–3 ngón, kéo thả liên tục và nút chuột trái/phải đảm bảo không kẹt hay loạn điểm.",
      },
    ],
  },
  {
    phase: "Giai đoạn 3 • Bước 9 – 11",
    title: "Stress Test CPU / GPU & Tản Nhiệt",
    accent: "text-purple-300 border-purple-400/40 bg-purple-500/10",
    icon: Cpu,
    steps: [
      {
        num: "09",
        title: "Stress CPU đa nhân 20–30 phút",
        detail:
          "Chạy tải nặng Cinebench / CPU-Z liên tục để theo dõi xung nhịp thực tế và phát hiện sớm lỗi sập nguồn, treo máy hoặc tụt xung bất thường.",
      },
      {
        num: "10",
        title: "Test tải nặng Card rời GPU (nếu có)",
        detail:
          "Với máy RTX / GTX / Workstation, chạy FurMark / 3DMark kiểm tra ổn định VRAM, nhiệt độ lõi GPU và chuyển mạch MUX Switch.",
      },
      {
        num: "11",
        title: "Vệ sinh bụi & tra keo tản nhiệt mới",
        detail:
          "Kiểm tra quạt tản nhiệt quay êm không kêu lạch cạch; thổi bụi và thay keo tản nhiệt hiệu năng cao trước khi giao khách.",
      },
    ],
  },
  {
    phase: "Giai đoạn 4 • Bước 12 – 15",
    title: "Pin, Ổ Cứng SSD, Cổng Kết Nối & Hoàn Thiện",
    accent: "text-[var(--teal)] border-emerald-400/40 bg-emerald-500/10",
    icon: BatteryCharging,
    steps: [
      {
        num: "12",
        title: "Đo % sức khỏe Pin & số chu kỳ sạc",
        detail:
          "Kiểm tra dung lượng sạc đầy thực tế so với thiết kế gốc (Design Capacity), test xả tải thực và công bố rõ mức pin trên máy.",
      },
      {
        num: "13",
        title: "Kiểm tra sức khỏe SSD SMART & tốc độ",
        detail:
          "Đọc chỉ số CrystalDiskInfo (Good %, số giờ chạy, bad sector) và đo tốc độ đọc/ghi chuẩn NVMe PCIe.",
      },
      {
        num: "14",
        title: "Test toàn bộ cổng kết nối & không dây",
        detail:
          "Thử thực tế USB-A, USB-C / Thunderbolt (sạc + xuất hình), HDMI, LAN RJ45, khe thẻ SD, Jack 3.5mm, Wi-Fi tốc độ cao và Bluetooth.",
      },
      {
        num: "15",
        title: "Kiểm tra Sạc zin, cài OS sạch & niêm phong",
        detail:
          "Kiểm tra adapter sạc đúng công suất chuẩn hãng không nóng rít, cài sẵn Windows bản quyền sạch + bộ driver gốc và dán tem bảo hành.",
      },
    ],
  },
];

const COD_CHECK_TIPS = [
  "Bật máy kiểm tra đúng cấu hình CPU / RAM / SSD / GPU qua Task Manager hoặc dxdiag.",
  "Đối chiếu Service Tag / Serial bằng lệnh cmd `wmic bios get serialnumber` với thông tin shop gửi trước khi đóng gói.",
  "Soi kỹ ngoại hình, màn hình ở nền trắng/đen và thử gõ vài dòng văn bản + cắm sạc nhận điện.",
  "Khách được mở hộp kiểm tra trực tiếp trước mặt shipper trước khi thanh toán phần tiền còn lại.",
];

const PROCESS_FAQS = [
  {
    question: "Khách ở xa đặt ship COD có được tự kiểm tra máy trước khi thanh toán không?",
    answer:
      "Có. Tất cả đơn giao tận nơi hoặc ship COD đều hỗ trợ đồng kiểm: khách được mở hộp kiểm tra ngoại hình, màn hình, đúng cấu hình và check Service Tag trước khi thanh toán.",
  },
  {
    question: "Nếu trong 7 ngày đầu dùng thử phát hiện lỗi phần cứng thì xử lý thế nào?",
    answer:
      "Trong 7 ngày đầu bao test, nếu phát sinh lỗi phần cứng từ nhà sản xuất hoặc linh kiện, shop hỗ trợ đổi ngay máy tương đương/nâng cấp hoặc hoàn tiền 100% minh bạch.",
  },
  {
    question: "Khách có thể đến cửa hàng xem kỹ thuật test lại trước mặt không?",
    answer:
      "Hoàn toàn được. Bạn có thể đặt lịch qua trang Đặt lịch xem máy hoặc ghé trực tiếp 30/7 Nguyễn Hiến Lê, P.13, Tân Bình để kiểm tra thực tế từng thông số pin, SSD và nhiệt độ.",
  },
];

export default async function TestProcessPage() {
  const { setting, slotMap, categories, recentLaptops } = await getStoreShellData();
  const logoSlot = slotMap.get("store_logo");

  const breadcrumbJsonLd = buildBreadcrumbJsonLd([
    { name: "Trang chủ", path: "/" },
    { name: "Quy trình Test 15 bước", path: "/quy-trinh-test" },
  ]);
  const faqJsonLd = buildFaqJsonLd(PROCESS_FAQS);

  return (
    <div className="min-h-screen flex flex-col hud-hex-bg">
      <JsonLd data={breadcrumbJsonLd} />
      <JsonLd data={faqJsonLd} />

      <SiteHeader
        setting={setting}
        logoUrl={logoSlot?.imageUrl || null}
        logoColor={logoSlot?.placeholderColor || "#142747"}
        categories={categories}
        recentLaptops={recentLaptops}
      />

      <main className="mx-auto w-full max-w-6xl flex-1 px-3 sm:px-6 py-6 sm:py-10 space-y-6 sm:space-y-8">
        {/* Hero Banner */}
        <section className="hud-frame hud-chamfer p-5 sm:p-8 space-y-4">
          <div className="inline-flex items-center gap-2 rounded-full border border-emerald-400/45 bg-emerald-500/12 px-3 py-1 font-hud text-xs font-bold text-[var(--teal)]">
            <CheckCircle2 className="h-3.5 w-3.5" />
            CHUẨN KIỂM ĐỊNH KỸ THUẬT • {setting.storeName.toUpperCase()}
          </div>

          <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold leading-tight hud-gradient-text">
            Quy Trình Kiểm Định Laptop 15 Bước Trước Khi Lên Kệ
          </h1>

          <p className="max-w-3xl text-xs sm:text-sm text-[var(--muted)] leading-relaxed">
            Laptop tuyển chọn tại {setting.storeName} không bán theo cảm tính. Mọi chiếc máy
            trước khi đăng bán đều phải vượt qua đầy đủ 15 bước test từ bo mạch, màn hình,
            pin, ổ cứng đến stress test tản nhiệt thực tế — giúp bạn mua online hay xem trực
            tiếp đều an tâm tuyệt đối.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
            <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-2)]/75 p-3.5 flex items-center gap-3">
              <RefreshCw className="h-5 w-5 shrink-0 text-[var(--cyan)]" />
              <div>
                <div className="font-hud text-xs font-bold text-[var(--text)]">
                  Bao test 7 ngày 1 đổi 1
                </div>
                <div className="text-[11px] text-[var(--muted)]">
                  Lỗi đổi máy hoặc hoàn tiền 100%
                </div>
              </div>
            </div>
            <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-2)]/75 p-3.5 flex items-center gap-3">
              <ShieldCheck className="h-5 w-5 shrink-0 text-[var(--amber)]" />
              <div>
                <div className="font-hud text-xs font-bold text-[var(--text)]">
                  Bảo hành phần cứng 12 tháng
                </div>
                <div className="text-[11px] text-[var(--muted)]">
                  Rõ điều kiện, hỗ trợ nhanh tại quầy
                </div>
              </div>
            </div>
            <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-2)]/75 p-3.5 flex items-center gap-3">
              <Wrench className="h-5 w-5 shrink-0 text-[var(--teal)]" />
              <div>
                <div className="font-hud text-xs font-bold text-[var(--text)]">
                  Vệ sinh & cài đặt trọn đời
                </div>
                <div className="text-[11px] text-[var(--muted)]">
                  Tra keo tản nhiệt & cân chỉnh miễn phí
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 4 Phases x 15 Steps */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {TEST_PHASES.map((group) => {
            const PhaseIcon = group.icon;
            return (
              <section
                key={group.phase}
                className="hud-frame hud-chamfer p-4 sm:p-6 space-y-4"
              >
                <div className="flex items-start justify-between gap-3 border-b border-[var(--border)] pb-3">
                  <div>
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-hud text-[11px] font-bold ${group.accent}`}
                    >
                      <PhaseIcon className="h-3.5 w-3.5" />
                      {group.phase}
                    </span>
                    <h2 className="mt-2 font-hud text-base sm:text-lg font-bold text-[var(--text)]">
                      {group.title}
                    </h2>
                  </div>
                </div>

                <div className="space-y-3">
                  {group.steps.map((step) => (
                    <div
                      key={step.num}
                      className="flex items-start gap-3 rounded-xl border border-[var(--border)]/80 bg-[var(--surface-2)]/65 p-3"
                    >
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-cyan-400/40 bg-cyan-500/15 font-hud text-xs font-extrabold text-[var(--cyan)]">
                        {step.num}
                      </span>
                      <div className="min-w-0">
                        <h3 className="text-xs sm:text-sm font-bold text-[var(--text)]">
                          {step.title}
                        </h3>
                        <p className="mt-0.5 text-xs text-[var(--muted)] leading-relaxed">
                          {step.detail}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            );
          })}
        </div>

        {/* Service Tag + 5-min COD Check Guide */}
        <section className="hud-frame hud-chamfer p-5 sm:p-7 space-y-4">
          <div className="flex items-center gap-2 border-b border-[var(--border)] pb-3">
            <HardDrive className="h-5 w-5 text-[var(--amber)]" />
            <h2 className="font-hud text-base sm:text-lg font-bold text-[var(--text)]">
              Hướng Dẫn Khách Tự Kiểm Tra Máy Trong 5 Phút (Tại Shop Hoặc Ship COD)
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {COD_CHECK_TIPS.map((tip, idx) => (
              <div
                key={idx}
                className="flex items-start gap-2.5 rounded-xl border border-[var(--border)] bg-[var(--surface-2)]/70 p-3.5 text-xs sm:text-sm text-[var(--text)]"
              >
                <CheckCircle2 className="h-4 w-4 shrink-0 text-[var(--teal)] mt-0.5" />
                <span className="leading-relaxed">{tip}</span>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <Link
              href="/laptop?inStock=1"
              className="hud-btn-gold hud-chamfer-sm inline-flex items-center gap-2 px-5 py-2.5 font-hud text-xs uppercase tracking-wider"
            >
              <Laptop className="h-4 w-4" />
              Xem Máy Đã Test Sẵn Hàng
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/dat-lich"
              className="inline-flex items-center gap-2 rounded-lg border border-cyan-400/50 bg-cyan-500/12 px-4 py-2.5 font-hud text-xs font-bold text-[var(--cyan)] hover:bg-cyan-500/20 transition-colors"
            >
              <CalendarClock className="h-4 w-4" />
              Đặt Lịch Xem & Test Trực Tiếp
            </Link>
            <Link
              href="/thu-cu-doi-moi"
              className="inline-flex items-center gap-2 rounded-lg border border-[var(--border)] bg-[var(--surface-2)] px-4 py-2.5 font-hud text-xs font-bold text-[var(--text)] hover:border-[var(--amber)] transition-colors"
            >
              <Sparkles className="h-4 w-4 text-[var(--amber)]" />
              Thu Cũ Đổi Mới
            </Link>
          </div>
        </section>

        {/* Mini FAQ matching FAQPage JSON-LD */}
        <section className="hud-frame hud-chamfer p-5 sm:p-6 space-y-3">
          <h2 className="font-hud text-base font-bold text-cyan-300 border-b border-[var(--border)] pb-2.5">
            CÂU HỎI THƯỜNG GẶP VỀ KIỂM ĐỊNH & ĐỔI TRẢ
          </h2>
          <div className="space-y-3">
            {PROCESS_FAQS.map((item) => (
              <div
                key={item.question}
                className="rounded-xl border border-[var(--border)] bg-[var(--surface-2)]/65 p-3.5"
              >
                <h3 className="text-xs sm:text-sm font-bold text-[var(--text)]">
                  {item.question}
                </h3>
                <p className="mt-1 text-xs text-[var(--muted)] leading-relaxed">
                  {item.answer}
                </p>
              </div>
            ))}
          </div>
        </section>
      </main>

      <SiteFooter
        setting={setting}
        categories={categories}
        recentLaptops={recentLaptops}
      />
    </div>
  );
}

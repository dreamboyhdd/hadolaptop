export type TestPhaseIconKey =
  | "shield"
  | "monitor"
  | "cpu"
  | "battery"
  | "wrench"
  | "refresh";

export type TestPhaseAccentKey = "cyan" | "amber" | "purple" | "teal";

export interface TestStepItem {
  num: string;
  title: string;
  detail: string;
}

export interface TestPhaseGroup {
  phase: string;
  title: string;
  accentKey: TestPhaseAccentKey;
  iconKey: TestPhaseIconKey;
  steps: TestStepItem[];
}

export interface TestHighlightItem {
  title: string;
  subtitle: string;
  iconKey: TestPhaseIconKey;
  accentKey: TestPhaseAccentKey;
}

export interface TestFaqItem {
  question: string;
  answer: string;
}

export interface TestProcessConfig {
  heroBadge: string;
  heroTitle: string;
  heroSubtitle: string;
  highlights: TestHighlightItem[];
  phases: TestPhaseGroup[];
  codCheckTitle: string;
  codCheckTips: string[];
  faqTitle: string;
  faqs: TestFaqItem[];
}

export const TEST_PHASE_ACCENT_CLASSES: Record<TestPhaseAccentKey, string> = {
  cyan: "text-[var(--cyan)] border-cyan-400/40 bg-cyan-500/10",
  amber: "text-[var(--amber)] border-amber-400/40 bg-amber-500/10",
  purple: "text-purple-300 border-purple-400/40 bg-purple-500/10",
  teal: "text-[var(--teal)] border-emerald-400/40 bg-emerald-500/10",
};

export const DEFAULT_TEST_PROCESS_CONFIG: TestProcessConfig = {
  heroBadge: "CHUẨN KIỂM ĐỊNH KỸ THUẬT • {storeName}",
  heroTitle: "Quy Trình Kiểm Định Laptop 15 Bước Trước Khi Lên Kệ",
  heroSubtitle:
    "Laptop tuyển chọn tại {storeName} không bán theo cảm tính. Mọi chiếc máy trước khi đăng bán đều phải vượt qua đầy đủ 15 bước test từ bo mạch, màn hình, pin, ổ cứng đến stress test tản nhiệt thực tế — giúp bạn mua online hay xem trực tiếp đều an tâm tuyệt đối.",
  highlights: [
    {
      title: "Bao test 7 ngày 1 đổi 1",
      subtitle: "Lỗi đổi máy hoặc hoàn tiền 100%",
      iconKey: "refresh",
      accentKey: "cyan",
    },
    {
      title: "Bảo hành phần cứng 1 - 12 tháng",
      subtitle: "Rõ điều kiện, hỗ trợ nhanh tại quầy",
      iconKey: "shield",
      accentKey: "amber",
    },
    {
      title: "Vệ sinh & cài đặt miễn phí 1 năm",
      subtitle: "Tra keo tản nhiệt & cân chỉnh miễn phí trong 1 năm",
      iconKey: "wrench",
      accentKey: "teal",
    },
  ],
  phases: [
    {
      phase: "Giai đoạn 1 • Bước 1 – 4",
      title: "Kiểm Tra Ngoại Hình, Bản Lề & Mainboard",
      accentKey: "cyan",
      iconKey: "shield",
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
      accentKey: "amber",
      iconKey: "monitor",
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
      accentKey: "purple",
      iconKey: "cpu",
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
      accentKey: "teal",
      iconKey: "battery",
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
  ],
  codCheckTitle: "Hướng Dẫn Khách Tự Kiểm Tra Máy Trong 5 Phút (Tại Shop Hoặc Ship COD)",
  codCheckTips: [
    "Bật máy kiểm tra đúng cấu hình CPU / RAM / SSD / GPU qua Task Manager hoặc dxdiag.",
    "Đối chiếu Service Tag / Serial bằng lệnh cmd `wmic bios get serialnumber` với thông tin shop gửi trước khi đóng gói.",
    "Soi kỹ ngoại hình, màn hình ở nền trắng/đen và thử gõ vài dòng văn bản + cắm sạc nhận điện.",
    "Khách được mở hộp kiểm tra trực tiếp trước mặt shipper trước khi thanh toán phần tiền còn lại.",
  ],
  faqTitle: "CÂU HỎI THƯỜNG GẶP VỀ KIỂM ĐỊNH & ĐỔI TRẢ",
  faqs: [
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
        "Hoàn toàn được. Bạn có thể đặt lịch qua trang Đặt lịch xem máy hoặc ghé trực tiếp {address} để kiểm tra thực tế từng thông số pin, SSD và nhiệt độ.",
    },
  ],
};

export function parseTestProcessConfig(raw?: string | null): TestProcessConfig {
  if (!raw || !raw.trim()) return DEFAULT_TEST_PROCESS_CONFIG;
  try {
    const parsed = JSON.parse(raw) as Partial<TestProcessConfig>;
    return {
      heroBadge:
        typeof parsed.heroBadge === "string" && parsed.heroBadge.trim()
          ? parsed.heroBadge
          : DEFAULT_TEST_PROCESS_CONFIG.heroBadge,
      heroTitle:
        typeof parsed.heroTitle === "string" && parsed.heroTitle.trim()
          ? parsed.heroTitle
          : DEFAULT_TEST_PROCESS_CONFIG.heroTitle,
      heroSubtitle:
        typeof parsed.heroSubtitle === "string" && parsed.heroSubtitle.trim()
          ? parsed.heroSubtitle
          : DEFAULT_TEST_PROCESS_CONFIG.heroSubtitle,
      highlights:
        Array.isArray(parsed.highlights) && parsed.highlights.length > 0
          ? parsed.highlights
          : DEFAULT_TEST_PROCESS_CONFIG.highlights,
      phases:
        Array.isArray(parsed.phases) && parsed.phases.length > 0
          ? parsed.phases
          : DEFAULT_TEST_PROCESS_CONFIG.phases,
      codCheckTitle:
        typeof parsed.codCheckTitle === "string" && parsed.codCheckTitle.trim()
          ? parsed.codCheckTitle
          : DEFAULT_TEST_PROCESS_CONFIG.codCheckTitle,
      codCheckTips:
        Array.isArray(parsed.codCheckTips) && parsed.codCheckTips.length > 0
          ? parsed.codCheckTips
          : DEFAULT_TEST_PROCESS_CONFIG.codCheckTips,
      faqTitle:
        typeof parsed.faqTitle === "string" && parsed.faqTitle.trim()
          ? parsed.faqTitle
          : DEFAULT_TEST_PROCESS_CONFIG.faqTitle,
      faqs:
        Array.isArray(parsed.faqs) && parsed.faqs.length > 0
          ? parsed.faqs
          : DEFAULT_TEST_PROCESS_CONFIG.faqs,
    };
  } catch {
    return DEFAULT_TEST_PROCESS_CONFIG;
  }
}

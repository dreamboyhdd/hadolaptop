export interface UpgradePriceItem {
  name: string;
  price: string;
  warranty: string;
  note: string;
}

export interface UpgradePriceGroup {
  title: string;
  iconKey: "cpu" | "ssd" | "wrench";
  items: UpgradePriceItem[];
}

export interface WarrantyPolicyConfig {
  intro: string;
  testDaysTitle: string;
  testDaysDesc: string;
  hardwareTitle: string;
  hardwareDesc: string;
  softwareTitle: string;
  softwareDesc: string;
  conditions: string[];
  faqs: Array<{ question: string; answer: string }>;
}

export const DEFAULT_UPGRADE_GROUPS: UpgradePriceGroup[] = [
  {
    title: "Nâng cấp RAM Laptop (Chính hãng Samsung / SK Hynix / Crucial)",
    iconKey: "cpu",
    items: [
      { name: "RAM DDR4 8GB Bus 2666 / 3200MHz", price: "450.000đ – 550.000đ", warranty: "BH 12 tháng", note: "Miễn phí công lắp" },
      { name: "RAM DDR4 16GB Bus 3200MHz", price: "850.000đ – 990.000đ", warranty: "BH 12 tháng", note: "Chạy Dual-Channel cực mượt" },
      { name: "RAM DDR5 8GB Bus 4800 / 5600MHz", price: "650.000đ – 790.000đ", warranty: "BH 12 tháng", note: "Cho laptop Gen 12/13/14 & Ryzen 6000+" },
      { name: "RAM DDR5 16GB Bus 4800 / 5600MHz", price: "1.150.000đ – 1.350.000đ", warranty: "BH 12 tháng", note: "Tối ưu đồ họa & đa nhiệm nặng" },
    ],
  },
  {
    title: "Nâng cấp Ổ cứng SSD M.2 NVMe Tốc Độ Cao",
    iconKey: "ssd",
    items: [
      { name: "SSD NVMe 256GB Gen 3x4", price: "550.000đ – 650.000đ", warranty: "BH 12–36 tháng", note: "Hỗ trợ cài Windows & chép dữ liệu" },
      { name: "SSD NVMe 512GB Gen 3x4 / Gen 4x4", price: "950.000đ – 1.190.000đ", warranty: "BH 12–36 tháng", note: "Tốc độ đọc 3000–5000 MB/s" },
      { name: "SSD NVMe 1TB Gen 4x4", price: "1.650.000đ – 1.950.000đ", warranty: "BH 36 tháng", note: "Thoải mái cài game AAA & lưu video" },
    ],
  },
  {
    title: "Vệ sinh, Tra keo tản nhiệt & Bảo dưỡng",
    iconKey: "wrench",
    items: [
      { name: "Vệ sinh quạt + Tra keo tản nhiệt Arctic MX-4 / MX-6", price: "150.000đ", warranty: "Miễn phí cho máy mua tại shop", note: "Giảm 5–12°C khi full load" },
      { name: "Tra tấm tản nhiệt Honeywell PTM7950 (Laptop Gaming)", price: "250.000đ", warranty: "Bền bỉ 1–2 năm", note: "Chuyên trị dòng gaming hiệu năng cao" },
      { name: "Cài đặt Windows bản quyền số + Driver + Phần mềm cơ bản", price: "100.000đ", warranty: "Miễn phí cho khách mua máy", note: "Lấy ngay trong 20 phút" },
    ],
  },
];

export const DEFAULT_WARRANTY_POLICY: WarrantyPolicyConfig = {
  intro:
    "Mỗi chiếc laptop bán ra đều đi kèm phiếu bảo hành điện tử theo số serial & số điện thoại khách hàng, đảm bảo quyền lợi rõ ràng, không vòng vo.",
  testDaysTitle: "1. Bao Test 7 Ngày Miễn Phí",
  testDaysDesc:
    "Trải nghiệm thực tế thoải mái trong 7 ngày đầu. Lỗi phần cứng đổi ngay máy khác hoặc hoàn tiền 100% không mất phí.",
  hardwareTitle: "2. Bảo Hành Phần Cứng 1–12 Tháng",
  hardwareDesc:
    "Bảo hành toàn diện Mainboard, CPU, RAM, SSD, màn hình, bàn phím, sạc theo đúng gói bảo hành ghi trên đơn hàng.",
  softwareTitle: "3. Hậu Mãi Phần Mềm & Vệ Sinh",
  softwareDesc:
    "Hỗ trợ cài Windows, driver, phần mềm văn phòng/đồ họa cơ bản và vệ sinh tra keo tản nhiệt định kỳ cho khách mua máy.",
  conditions: [
    "Máy còn tem bảo hành nguyên vẹn hoặc tra cứu được qua số điện thoại/mã đơn hàng/Serial.",
    "Không áp dụng bảo hành miễn phí cho trường hợp rơi vỡ, móp méo do va đập mạnh, vào chất lỏng hoặc tự ý tháo sửa bên ngoài (shop vẫn hỗ trợ sửa chữa chi phí gốc).",
  ],
  faqs: [
    {
      question: "Trong 7 ngày bao test đầu tiên, nếu phát sinh lỗi thì xử lý thế nào?",
      answer:
        "Khách hàng được quyền chọn đổi sang máy khác tương đương/lên đời hoặc hoàn tiền 100% giá trị máy ngay lập tức nếu phát sinh lỗi phần cứng do nhà sản xuất.",
    },
    {
      question: "Có hỗ trợ nâng cấp gói bảo hành lên 12 tháng không?",
      answer:
        "Có! Tất cả máy tại shop đều có gói bảo hành tiêu chuẩn và tùy chọn mở rộng bảo hành phần cứng lên đến 12 tháng.",
    },
    {
      question: "Hết thời gian bảo hành shop có hỗ trợ sửa chữa / vệ sinh không?",
      answer:
        "Shop hỗ trợ cài đặt phần mềm, vệ sinh định kỳ miễn phí và trợ giá linh kiện thay thế gốc cho khách hàng đã từng mua máy.",
    },
  ],
};

export function parseUpgradeGroupsJson(raw?: string | null): UpgradePriceGroup[] {
  if (!raw || !raw.trim()) return DEFAULT_UPGRADE_GROUPS;
  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) return parsed;
  } catch {
    // fallback
  }
  return DEFAULT_UPGRADE_GROUPS;
}

export function parseWarrantyPolicyJson(raw?: string | null): WarrantyPolicyConfig {
  if (!raw || !raw.trim()) return DEFAULT_WARRANTY_POLICY;
  try {
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === "object" && parsed.testDaysTitle) {
      return { ...DEFAULT_WARRANTY_POLICY, ...parsed };
    }
  } catch {
    // fallback
  }
  return DEFAULT_WARRANTY_POLICY;
}

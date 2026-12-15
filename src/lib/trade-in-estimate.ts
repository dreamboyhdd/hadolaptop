export type TradeInConditionGrade = "EXCELLENT" | "GOOD" | "FAIR" | "POOR";
export type TradeInChargerType = "ORIGINAL" | "REPLACEMENT" | "NONE";

export interface TradeInEstimateInput {
  deviceBrand: string;
  deviceModel?: string;
  cpu?: string;
  ram?: string;
  ssd?: string;
  gpu?: string;
  batteryInfo?: string;
  chargerType?: TradeInChargerType | string;
  chargerNote?: string;
  screenSize?: string;
  screenResolution?: string;
  screenRefreshRate?: string;
  screenNote?: string;
  isFullbox?: boolean;
  conditionGrade: TradeInConditionGrade | string;
}

export const TRADE_IN_CONDITIONS: Array<{
  value: TradeInConditionGrade;
  label: string;
  mult: number;
}> = [
  { value: "EXCELLENT", label: "Đẹp keng 98–99%, nguyên zin, không cấn móp", mult: 1.08 },
  { value: "GOOD", label: "Khá đẹp ~95%, xước dăm nhẹ, full chức năng", mult: 0.95 },
  { value: "FAIR", label: "Trầy cấn vừa / bong sơn nhẹ theo thời gian", mult: 0.78 },
  { value: "POOR", label: "Lỗi nhẹ / nứt vỡ vỏ / cần dọn sửa", mult: 0.58 },
];

export const CHARGER_TYPE_LABELS: Record<string, string> = {
  ORIGINAL: "Sạc chính hãng (Zin theo máy)",
  REPLACEMENT: "Sạc lô (Sạc thay thế / Linh kiện)",
  NONE: "Không kèm sạc",
};

/**
 * Thuật toán ước lượng khoảng giá thu mua laptop cũ dùng chung cho cả Client & Server
 * dựa trên đầy đủ thông tin phần cứng, GPU, cụm màn hình, pin, cụm sạc và fullbox.
 */
export function estimateTradeInRange(input: TradeInEstimateInput): {
  min: number;
  max: number;
} {
  let base = 4_500_000;
  const cpu = (input.cpu || "").toLowerCase();
  const brand = (input.deviceBrand || "").toLowerCase();
  const ram = (input.ram || "").toLowerCase();
  const ssd = (input.ssd || "").toLowerCase();
  const gpu = (input.gpu || "").toLowerCase();
  const battery = (input.batteryInfo || "").toLowerCase();
  const res = (input.screenResolution || "").toLowerCase();
  const hz = (input.screenRefreshRate || "").toLowerCase();
  const screenNote = (input.screenNote || "").toLowerCase();

  // 1. CPU & Hãng máy nền tảng
  if (/apple|macbook/i.test(brand) || /\bm[1-4]\b/i.test(cpu)) {
    if (/m4/i.test(cpu)) base = 20_000_000;
    else if (/m3/i.test(cpu)) base = 16_500_000;
    else if (/m2/i.test(cpu)) base = 12_800_000;
    else base = 9_500_000;
    if (/pro|max/i.test(cpu)) base += 4_500_000;
  } else if (/i9|ultra\s*9|ryzen\s*9/i.test(cpu)) {
    base = 14_000_000;
  } else if (/i7|ultra\s*7|ryzen\s*7/i.test(cpu)) {
    base = 8_500_000;
  } else if (/i5|ultra\s*5|ryzen\s*5/i.test(cpu)) {
    base = 6_000_000;
  } else if (/i3|ryzen\s*3/i.test(cpu)) {
    base = 3_800_000;
  }

  // Cộng thêm theo thế hệ CPU mới (Gen 13/14, Ryzen 7000/8000, Core Ultra)
  if (/14\d{2,3}|13\d{2,3}|ultra|[789]\d{3}h/i.test(cpu)) {
    base += 1_500_000;
  } else if (/12\d{2,3}|6\d{3}h/i.test(cpu)) {
    base += 800_000;
  }

  // 2. RAM & SSD
  if (/64gb/i.test(ram)) base += 2_600_000;
  else if (/32gb/i.test(ram)) base += 1_500_000;
  else if (/24gb/i.test(ram)) base += 1_100_000;
  else if (/16gb/i.test(ram)) base += 700_000;

  if (/2tb|4tb/i.test(ssd)) base += 1_400_000;
  else if (/1tb/i.test(ssd)) base += 800_000;
  else if (/512gb/i.test(ssd)) base += 400_000;

  // 3. Card màn hình rời (GPU) — Ưu tiên giá cao hơn cho dòng Laptop Gaming chuyên dụng
  const modelAndBrand = `${brand} ${(input as { deviceModel?: string }).deviceModel || ""}`.toLowerCase();
  const isGamingLine =
    /(rog|tuf|strix|zephyrus|scar|legion|loq|ideapad gaming|nitro|predator|helios|triton|victus|omen|pavilion gaming|katana|sword|pulse|raider|stealth|vector|thin|gf\d+|gl\d+|gp\d+|alienware|g15|g16|razer|blade|aorus|aero|gaming)/i.test(
      modelAndBrand
    );
  const isGamingGpu = /(rtx\s*[2345]\d{3}|gtx\s*16\d{2}|rx\s*[67]\d{3})/i.test(gpu);

  if (/5080|5090|4080|4090/i.test(gpu)) {
    base += 9_500_000;
  } else if (/5070|4070|3080/i.test(gpu)) {
    base += 5_500_000;
  } else if (/5060|4060|3070/i.test(gpu)) {
    base += 3_800_000;
  } else if (/5050|4050|3060|rtx\s*a[234]000/i.test(gpu)) {
    base += 2_600_000;
  } else if (/3050|2060|2070|rtx\s*a1000|t1200|t2000/i.test(gpu)) {
    base += 1_600_000;
  } else if (/2050|1650|1660|t500|t550|t600|quadro|mx[1-5]\d0|rx\s*6/i.test(gpu)) {
    // Card văn phòng / đồ họa không chuyên gaming (MX, T500/T550...) giá thấp hơn card Gaming
    base += /mx[1-5]\d0|radeon\s*[56]\d0/i.test(gpu) ? 450_000 : 900_000;
  }

  // Cộng thêm thưởng cho đúng dòng Laptop Gaming có VGA rời Gaming
  if (isGamingLine && isGamingGpu) {
    base += 1_200_000;
  } else if (isGamingGpu) {
    base += 500_000;
  }

  // 4. Cụm Màn hình (Độ phân giải, Tần số quét, Tình trạng màn)
  if (/oled|4k|uhd|3\.2k|3k|2\.8k|retina|mini\s*led/i.test(res) || /oled/i.test(screenNote)) {
    base += 800_000;
  } else if (/2k|qhd|2\.5k|wqxga|1600p|1440p/i.test(res)) {
    base += 500_000;
  }

  if (/240hz|300hz|360hz|165hz/i.test(hz)) {
    base += 400_000;
  } else if (/144hz|120hz|90hz/i.test(hz)) {
    base += 200_000;
  }

  if (/sọc|đốm|ám|chảy mực|vỡ|nứt|liệt cảm ứng|điểm chết/i.test(screenNote)) {
    base -= 900_000;
  }

  // 5. Pin
  if (/hỏng|chết|phồng|cắm sạc|0%|thay pin|chai nhiều|dưới 1/i.test(battery)) {
    base -= 500_000;
  } else if (/chai nhẹ|2\s*tiếng|2h|6\d%|7\d%/i.test(battery)) {
    base -= 200_000;
  } else if (/9\d%|100%|pin tốt|4.*tiếng|5.*tiếng|6.*tiếng|>?\s*85%/i.test(battery)) {
    base += 200_000;
  }

  // 6. Cụm Sạc (Sạc zin giữ nguyên giá, sạc lô hoặc không sạc trừ tiền)
  if (input.chargerType === "REPLACEMENT") {
    base -= 350_000;
  } else if (input.chargerType === "NONE") {
    base -= 600_000;
  }

  // 7. Máy Fullbox
  if (input.isFullbox) {
    base += 400_000;
  }

  const mult =
    TRADE_IN_CONDITIONS.find((x) => x.value === input.conditionGrade)?.mult || 0.95;
  const mid = Math.max(1_200_000, Math.round((base * mult) / 100_000) * 100_000);

  return {
    min: Math.max(1_000_000, Math.round((mid * 0.88) / 100_000) * 100_000),
    max: Math.max(1_500_000, Math.round((mid * 1.12) / 100_000) * 100_000),
  };
}

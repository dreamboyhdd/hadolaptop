import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getAdminSession } from "@/lib/auth";
import { checkRateLimit } from "@/lib/rate-limit";
import { formatVnd, sanitizeStringsDeep } from "@/lib/format";
import { sendShopAlertNotification } from "@/lib/integrations";
import {
  CHARGER_TYPE_LABELS,
  estimateTradeInRange,
} from "@/lib/trade-in-estimate";

const tradeInSchema = z.object({
  customerName: z.string().trim().min(2, "Vui lòng nhập họ tên").max(80),
  customerPhone: z
    .string()
    .trim()
    .regex(/^(0|\+84)[0-9]{8,10}$/, "Số điện thoại chưa đúng định dạng"),
  deviceBrand: z.string().trim().min(1, "Vui lòng chọn hãng máy").max(50),
  deviceModel: z.string().trim().min(2, "Vui lòng nhập dòng máy").max(120),
  cpu: z.string().trim().max(80).optional().default(""),
  ram: z.string().trim().max(40).optional().default(""),
  ssd: z.string().trim().max(40).optional().default(""),
  gpu: z.string().trim().max(100).optional().default(""),
  batteryInfo: z.string().trim().max(160).optional().default(""),
  chargerType: z
    .enum(["ORIGINAL", "REPLACEMENT", "NONE"])
    .optional()
    .default("ORIGINAL"),
  chargerNote: z.string().trim().max(200).optional().default(""),
  screenSize: z.string().trim().max(30).optional().default(""),
  screenResolution: z.string().trim().max(60).optional().default(""),
  screenRefreshRate: z.string().trim().max(30).optional().default(""),
  screenNote: z.string().trim().max(220).optional().default(""),
  isFullbox: z.boolean().optional().default(false),
  conditionGrade: z
    .enum(["EXCELLENT", "GOOD", "FAIR", "POOR"])
    .default("GOOD"),
  targetLaptopId: z.string().trim().optional().default(""),
  note: z.string().trim().max(600).optional().default(""),
  imageUrls: z.array(z.string()).max(15).optional().default([]),
});

export async function GET() {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const requests = await prisma.tradeInRequest.findMany({
    orderBy: { createdAt: "desc" },
    take: 100,
  });
  return NextResponse.json({ requests });
}

export async function POST(req: NextRequest) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  if (!checkRateLimit(`tradein:${ip}`, 10, 10 * 60 * 1000)) {
    return NextResponse.json(
      { error: "Bạn gửi quá nhiều yêu cầu định giá. Vui lòng đợi ít phút." },
      { status: 429 }
    );
  }

  const body = await req.json().catch(() => null);
  const parsed = tradeInSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Thông tin chưa hợp lệ" },
      { status: 400 }
    );
  }

  const data = sanitizeStringsDeep(parsed.data);
  const est = estimateTradeInRange(data);

  // Chỉ chấp nhận máy muốn đổi lên khi máy đó đang CÒN HÀNG (AVAILABLE)
  let validTargetId: string | null = null;
  let targetTitle = "";
  if (data.targetLaptopId) {
    const target = await prisma.laptopPost.findFirst({
      where: { id: data.targetLaptopId, status: "AVAILABLE" },
      select: { id: true, title: true },
    });
    if (target) {
      validTargetId = target.id;
      targetTitle = target.title;
    }
  }

  const record = await prisma.tradeInRequest.create({
    data: {
      customerName: data.customerName,
      customerPhone: data.customerPhone,
      deviceBrand: data.deviceBrand,
      deviceModel: data.deviceModel,
      cpu: data.cpu,
      ram: data.ram,
      ssd: data.ssd,
      gpu: data.gpu,
      batteryInfo: data.batteryInfo,
      chargerType: data.chargerType,
      chargerNote: data.chargerNote,
      screenSize: data.screenSize,
      screenResolution: data.screenResolution,
      screenRefreshRate: data.screenRefreshRate,
      screenNote: data.screenNote,
      isFullbox: Boolean(data.isFullbox),
      conditionGrade: data.conditionGrade,
      estimatedMin: est.min,
      estimatedMax: est.max,
      targetLaptopId: validTargetId,
      targetTitle,
      note: data.note,
      imageUrls: JSON.stringify(data.imageUrls),
      status: "NEW",
    },
  });

  const screenSummary = [
    record.screenSize,
    record.screenResolution,
    record.screenRefreshRate,
    record.screenNote,
  ]
    .filter(Boolean)
    .join(" • ");

  const chargerSummary = [
    CHARGER_TYPE_LABELS[record.chargerType] || record.chargerType,
    record.chargerNote,
  ]
    .filter(Boolean)
    .join(" — ");

  prisma.siteSetting
    .findUnique({ where: { id: "default" } })
    .then((setting) =>
      sendShopAlertNotification(
        "🔄 YÊU CẦU THU CŨ ĐỔI MỚI",
        [
          `👤 Khách: ${record.customerName} (${record.customerPhone})`,
          `💻 Máy cũ: ${record.deviceBrand} ${record.deviceModel}${record.isFullbox ? " [FULLBOX]" : ""}`,
          `⚙️ Cấu hình: ${[record.cpu, record.ram, record.ssd, record.gpu].filter(Boolean).join(" / ") || "Chưa điền rõ"}`,
          screenSummary ? `🖥️ Màn hình: ${screenSummary}` : "",
          record.batteryInfo ? `🔋 Pin: ${record.batteryInfo}` : "",
          `🔌 Sạc: ${chargerSummary}`,
          `💰 Ước lượng thu: ${formatVnd(est.min)} – ${formatVnd(est.max)}`,
          targetTitle ? `✨ Muốn đổi lên (Sẵn hàng): ${targetTitle}` : "",
          record.note ? `📝 Ghi chú: ${record.note}` : "",
        ],
        setting
      )
    )
    .catch(() => undefined);

  return NextResponse.json({ request: record }, { status: 201 });
}

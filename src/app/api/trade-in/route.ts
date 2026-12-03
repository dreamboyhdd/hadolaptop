import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getAdminSession } from "@/lib/auth";
import { checkRateLimit } from "@/lib/rate-limit";
import { formatVnd, sanitizeStringsDeep } from "@/lib/format";
import { sendShopAlertNotification } from "@/lib/integrations";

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
  conditionGrade: z
    .enum(["EXCELLENT", "GOOD", "FAIR", "POOR"])
    .default("GOOD"),
  targetLaptopId: z.string().trim().optional().default(""),
  note: z.string().trim().max(600).optional().default(""),
  imageUrls: z.array(z.string()).max(15).optional().default([]),
});

function estimateTradeInRange(input: z.infer<typeof tradeInSchema>): {
  min: number;
  max: number;
} {
  let base = 4_500_000;
  const cpu = input.cpu.toLowerCase();
  const brand = input.deviceBrand.toLowerCase();

  if (/apple|macbook/i.test(brand) || /m[1-4]/i.test(cpu)) {
    base = /m3|m4/i.test(cpu) ? 16_000_000 : /m2/i.test(cpu) ? 12_500_000 : 9_500_000;
  } else if (/i9|ultra\s*9|ryzen\s*9/i.test(cpu)) {
    base = 14_000_000;
  } else if (/i7|ultra\s*7|ryzen\s*7/i.test(cpu)) {
    base = 8_500_000;
  } else if (/i5|ultra\s*5|ryzen\s*5/i.test(cpu)) {
    base = 6_000_000;
  } else if (/i3|ryzen\s*3/i.test(cpu)) {
    base = 3_800_000;
  }

  if (/32gb/i.test(input.ram)) base += 1_500_000;
  else if (/16gb/i.test(input.ram)) base += 700_000;

  if (/1tb|2tb/i.test(input.ssd)) base += 800_000;
  else if (/512gb/i.test(input.ssd)) base += 400_000;

  const gradeMultiplier: Record<string, number> = {
    EXCELLENT: 1.08,
    GOOD: 0.95,
    FAIR: 0.78,
    POOR: 0.58,
  };
  const mid = Math.round((base * (gradeMultiplier[input.conditionGrade] || 0.9)) / 100_000) * 100_000;
  return {
    min: Math.max(1_000_000, Math.round((mid * 0.88) / 100_000) * 100_000),
    max: Math.max(1_500_000, Math.round((mid * 1.12) / 100_000) * 100_000),
  };
}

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

  let targetTitle = "";
  if (data.targetLaptopId) {
    const target = await prisma.laptopPost.findUnique({
      where: { id: data.targetLaptopId },
      select: { title: true },
    });
    targetTitle = target?.title || "";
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
      conditionGrade: data.conditionGrade,
      estimatedMin: est.min,
      estimatedMax: est.max,
      targetLaptopId: data.targetLaptopId || null,
      targetTitle,
      note: data.note,
      imageUrls: JSON.stringify(data.imageUrls),
      status: "NEW",
    },
  });

  prisma.siteSetting
    .findUnique({ where: { id: "default" } })
    .then((setting) =>
      sendShopAlertNotification(
        "🔄 YÊU CẦU THU CŨ ĐỔI MỚI",
        [
          `👤 Khách: ${record.customerName} (${record.customerPhone})`,
          `💻 Máy cũ: ${record.deviceBrand} ${record.deviceModel} (${record.cpu} / ${record.ram} / ${record.ssd})`,
          `💰 Ước lượng thu: ${formatVnd(est.min)} – ${formatVnd(est.max)}`,
          targetTitle ? `✨ Muốn lên đời: ${targetTitle}` : "",
          record.note ? `📝 Ghi chú: ${record.note}` : "",
        ],
        setting
      )
    )
    .catch(() => undefined);

  return NextResponse.json({ request: record }, { status: 201 });
}

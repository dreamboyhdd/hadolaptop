import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getAdminSession } from "@/lib/auth";
import { sanitizeStringsDeep } from "@/lib/format";
import { DEFAULT_BRAND } from "@/lib/brand-defaults";

const faqItemSchema = z.object({
  question: z.string().trim().min(2, "Câu hỏi không được để trống").max(300),
  answer: z.string().trim().min(2, "Câu trả lời không được để trống").max(2000),
});

const createPresetSchema = z.object({
  name: z.string().trim().min(2, "Vui lòng nhập tên bộ câu hỏi").max(120),
  faqs: z.array(faqItemSchema).min(1, "Cần ít nhất 1 câu hỏi trong bộ"),
});

function buildDefaultPresetSeeds(brand: {
  address: string;
  workingHours: string;
  phone: string;
}) {
  return [
    {
      name: "Bộ FAQ Chuẩn Shop (4 câu)",
      faqs: [
        {
          question: "Khách đến xem máy trực tiếp ở đâu và thời gian nào?",
          answer: `Cửa hàng ở địa chỉ ${brand.address}. Mở cửa: ${brand.workingHours}. Bạn có thể gọi trước ${brand.phone} để shop giữ máy sẵn.`,
        },
        {
          question: "Chính sách bao test và bảo hành tại shop như thế nào?",
          answer:
            "Tất cả laptop bán ra đều được bao test 1 đổi 1 trong 7 ngày đầu nếu phát sinh lỗi phần cứng, bảo hành 1 - 12 tháng và hỗ trợ cài đặt phần mềm, vệ sinh tra keo tản nhiệt miễn phí.",
        },
        {
          question: "Có hỗ trợ giao hàng tận nơi hoặc ship COD kiểm tra máy không?",
          answer:
            "Shop hỗ trợ giao nhanh nội thành trong 1–2 giờ và ship COD toàn quốc. Khách được mở hộp kiểm tra ngoại hình và cấu hình đúng mô tả trước khi thanh toán.",
        },
        {
          question: "Tôi có thể nâng cấp thêm RAM hoặc ổ cứng SSD khi mua không?",
          answer:
            "Có. Với các dòng hỗ trợ khe nâng cấp, shop hỗ trợ nâng cấp RAM/SSD giá gốc ngay tại cửa hàng trong 10 phút.",
        },
      ],
    },
    {
      name: "Bộ FAQ Laptop Gaming / Đồ Họa",
      faqs: [
        {
          question: "Máy chơi game hoặc render có bị quá nhiệt, tụt xung không?",
          answer:
            "Tất cả máy Gaming & Đồ họa trước khi lên kệ đều được stress test CPU/GPU liên tục 30 phút và vệ sinh, tra keo tản nhiệt hiệu năng cao miễn phí.",
        },
        {
          question: "Sạc đi kèm có phải sạc zin đúng công suất của máy không?",
          answer:
            "Shop cam kết giao kèm adapter sạc zin chuẩn công suất theo máy (135W / 180W / 230W...) giúp máy bung tối đa hiệu năng GPU mà không bị tụt pin khi chơi game.",
        },
        {
          question: "Shop có cài sẵn phần mềm đồ họa hoặc game test tại chỗ không?",
          answer:
            "Có. Bạn có thể nhắn trước qua Zalo hoặc Đặt lịch xem máy để kỹ thuật cài sẵn AutoCAD, Premiere, Photoshop hoặc game bạn hay chơi để test trực tiếp.",
        },
      ],
    },
  ];
}

export async function GET() {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let presets = await prisma.faqPreset.findMany({
    orderBy: { createdAt: "asc" },
  });

  if (presets.length === 0) {
    const setting = await prisma.siteSetting.findUnique({ where: { id: "default" } });
    const seeds = buildDefaultPresetSeeds({
      address: setting?.address || DEFAULT_BRAND.address,
      workingHours: setting?.workingHours || DEFAULT_BRAND.workingHours,
      phone: setting?.phone || DEFAULT_BRAND.phone,
    });
    for (const seed of seeds) {
      await prisma.faqPreset.create({
        data: {
          name: seed.name,
          faqs: JSON.stringify(seed.faqs),
        },
      });
    }
    presets = await prisma.faqPreset.findMany({
      orderBy: { createdAt: "asc" },
    });
  }

  return NextResponse.json({ presets });
}

export async function POST(req: NextRequest) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json().catch(() => null);
  const parsed = createPresetSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Dữ liệu bộ câu hỏi không hợp lệ" },
      { status: 400 }
    );
  }

  const clean = sanitizeStringsDeep(parsed.data);
  const preset = await prisma.faqPreset.create({
    data: {
      name: clean.name,
      faqs: JSON.stringify(clean.faqs),
    },
  });

  return NextResponse.json({ preset }, { status: 201 });
}

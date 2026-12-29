import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { checkRateLimitAsync } from "@/lib/rate-limit";
import { getClientIp } from "@/lib/turnstile";

function maskName(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length <= 1) return `${name.slice(0, 2)}***`;
  return parts
    .map((p, idx) => (idx === parts.length - 1 ? p : `${p[0]}***`))
    .join(" ");
}

export async function GET(req: NextRequest) {
  const ip = getClientIp(req);
  if (!(await checkRateLimitAsync(`warranty_lookup:${ip}`, 20, 5 * 60 * 1000))) {
    return NextResponse.json(
      { error: "Bạn tra cứu bảo hành quá nhanh. Vui lòng đợi ít phút." },
      { status: 429 }
    );
  }

  const q = (req.nextUrl.searchParams.get("q") || "").trim();
  if (q.length < 4) {
    return NextResponse.json(
      { error: "Vui lòng nhập số Serial / Service Tag hoặc Số điện thoại (tối thiểu 4 ký tự)." },
      { status: 400 }
    );
  }

  const normalizedDigits = q.replace(/\D/g, "");
  const isPhoneQuery = normalizedDigits.length >= 9 && normalizedDigits.length <= 12;

  const items = await prisma.orderItem.findMany({
    where: {
      order: { status: { not: "CANCELLED" } },
      OR: [
        { serialNumber: { equals: q } },
        { serialNumber: { contains: q } },
        ...(isPhoneQuery ? [{ order: { customerPhone: { contains: normalizedDigits } } }] : []),
        { order: { orderCode: { equals: q.toUpperCase() } } },
      ],
    },
    include: {
      order: {
        select: {
          orderCode: true,
          customerName: true,
          status: true,
          createdAt: true,
        },
      },
      laptop: {
        select: {
          slug: true,
          brand: true,
          warranty: true,
        },
      },
    },
    orderBy: { order: { createdAt: "desc" } },
    take: 20,
  });

  const now = Date.now();
  const records = items.map((item) => {
    const startDate = item.order.createdAt;
    const months = item.warrantyMonths || 12;
    const expiresAt =
      item.warrantyExpiresAt ||
      new Date(
        new Date(startDate).setMonth(new Date(startDate).getMonth() + months)
      );
    const remainingDays = Math.ceil(
      (expiresAt.getTime() - now) / (24 * 60 * 60 * 1000)
    );

    return {
      id: item.id,
      orderCode: item.order.orderCode,
      customerMasked: maskName(item.order.customerName),
      title: item.titleSnapshot,
      slug: item.laptop?.slug || item.slugSnapshot,
      serialNumber: item.serialNumber || "Đang cập nhật",
      upgradeSummary: item.upgradeSummary,
      warrantyMonths: months,
      purchasedAt: startDate.toISOString(),
      warrantyExpiresAt: expiresAt.toISOString(),
      isActiveWarranty: remainingDays > 0,
      remainingDays: Math.max(0, remainingDays),
      warrantyNotes: item.warrantyNotes,
    };
  });

  return NextResponse.json({ records });
}

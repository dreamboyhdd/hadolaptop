import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getAdminSession, getCustomerSession } from "@/lib/auth";
import { checkRateLimit } from "@/lib/rate-limit";
import { sendPhoneNotification, syncOrderToGoogleSheets } from "@/lib/integrations";
import { invalidateLaptopsCache } from "@/lib/store-data";
import { sendWebPushToRole } from "@/lib/web-push";
import { parseJsonSafe } from "@/lib/format";
import { computeCouponDiscount } from "@/lib/coupon";
import { ensureAutoFlashSaleSynced } from "@/lib/auto-flash-sale";
import { DEFAULT_BRAND } from "@/lib/brand-defaults";

const createOrderSchema = z.object({
  customerName: z.string().trim().min(2, "Vui lòng nhập họ tên").max(100),
  customerPhone: z
    .string()
    .trim()
    .regex(/^(0|\+84)[0-9]{8,10}$/, "Số điện thoại chưa đúng định dạng Việt Nam"),
  deliveryMethod: z
    .enum(["SHOP_PICKUP", "FREE_CITY_20KM", "DELIVERY"])
    .default("SHOP_PICKUP"),
  shippingAddress: z.string().trim().max(300).default(""),
  paymentMethod: z.enum(["COD", "BANK_TRANSFER"]).default("COD"),
  optionalDeposit: z.boolean().optional().default(false),
  couponCode: z.string().trim().max(40).optional().default(""),
  note: z.string().trim().max(500).default(""),
  websiteTrap: z.string().optional(), // honeypot chống bot
  items: z
    .array(
      z.object({
        laptopId: z.string().min(1),
        quantity: z.number().int().min(1).max(10).default(1),
        selectedUpgradeIds: z.array(z.string()).optional().default([]),
      })
    )
    .min(1, "Giỏ hàng đang trống"),
});

export async function GET(req: NextRequest) {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const status = searchParams.get("status");

  const orders = await prisma.order.findMany({
    where: status ? { status } : undefined,
    include: {
      items: {
        include: {
          laptop: {
            select: { slug: true, coverImageUrl: true, title: true },
          },
        },
      },
    },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({ orders });
}

export async function POST(req: NextRequest) {
  await ensureAutoFlashSaleSynced();
  const setting = await prisma.siteSetting.findUnique({ where: { id: "default" } });
  const storePhone = setting?.phone || DEFAULT_BRAND.phone;
  const storeAddress = setting?.address || DEFAULT_BRAND.address;

  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  if (!checkRateLimit(`order:${ip}`, 8, 10 * 60 * 1000)) {
    return NextResponse.json(
      { error: `Bạn gửi yêu cầu quá nhanh. Vui lòng thử lại sau vài phút hoặc gọi ${storePhone}.` },
      { status: 429 }
    );
  }

  const body = await req.json().catch(() => null);
  const parsed = createOrderSchema.safeParse(body);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0]?.message || "Thông tin đặt hàng chưa hợp lệ.";
    return NextResponse.json(
      { error: firstIssue, issues: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const data = parsed.data;
  if (data.websiteTrap) {
    return NextResponse.json({ error: "Yêu cầu bị từ chối." }, { status: 400 });
  }

  if (
    (data.deliveryMethod === "DELIVERY" || data.deliveryMethod === "FREE_CITY_20KM") &&
    data.shippingAddress.length < 5
  ) {
    return NextResponse.json(
      { error: "Vui lòng nhập địa chỉ giao hàng chi tiết." },
      { status: 400 }
    );
  }

  const laptopIds = [...new Set(data.items.map((i) => i.laptopId))];
  const laptops = await prisma.laptopPost.findMany({
    where: { id: { in: laptopIds }, status: { not: "HIDDEN" } },
  });

  const laptopMap = new Map(laptops.map((l) => [l.id, l]));
  const verifiedItems = [];
  let subtotalAmount = 0;
  const nowCheck = new Date();

  for (const item of data.items) {
    const laptop = laptopMap.get(item.laptopId);
    if (!laptop) {
      return NextResponse.json(
        { error: "Một sản phẩm trong đơn không còn tồn tại." },
        { status: 400 }
      );
    }

    // Active flash sale price check
    const baseUnitPrice =
      laptop.flashSalePrice &&
      laptop.flashSalePrice > 0 &&
      laptop.flashSalePrice < laptop.price &&
      laptop.flashSaleEndsAt &&
      laptop.flashSaleEndsAt > nowCheck
        ? laptop.flashSalePrice
        : laptop.price;

    // Verify selected hardware upgrades against laptop.upgradeOptions
    const availableUpgrades = parseJsonSafe<
      Array<{ id: string; label: string; price: number }>
    >(laptop.upgradeOptions, []);
    const upgradeMap = new Map(availableUpgrades.map((u) => [u.id, u]));
    const pickedUpgrades = (item.selectedUpgradeIds || [])
      .map((uid) => upgradeMap.get(uid))
      .filter((u): u is { id: string; label: string; price: number } => Boolean(u));

    const unitExtraPrice = pickedUpgrades.reduce(
      (sum, u) => sum + Math.max(0, Math.round(Number(u.price) || 0)),
      0
    );
    const upgradeSummary = pickedUpgrades.map((u) => u.label).join(", ");
    const effectiveUnitPrice = baseUnitPrice + unitExtraPrice;

    subtotalAmount += effectiveUnitPrice * item.quantity;
    verifiedItems.push({
      laptopId: laptop.id,
      titleSnapshot: laptop.title,
      slugSnapshot: laptop.slug,
      priceSnapshot: effectiveUnitPrice,
      upgradeSummary,
      unitExtraPrice,
      quantity: item.quantity,
    });
  }

  let appliedCouponCode = "";
  let discountAmount = 0;
  if (data.couponCode) {
    const normalized = data.couponCode.toUpperCase();
    const coupon = await prisma.coupon.findUnique({ where: { code: normalized } });
    if (!coupon) {
      return NextResponse.json(
        { error: "Mã giảm giá không tồn tại." },
        { status: 400 }
      );
    }
    const check = computeCouponDiscount(coupon, subtotalAmount);
    if (!check.ok) {
      return NextResponse.json({ error: check.error }, { status: 400 });
    }
    appliedCouponCode = coupon.code;
    discountAmount = check.discountAmount;
  }

  const totalAmount = Math.max(0, subtotalAmount - discountAmount);
  const codDepositConfig = setting?.codDepositAmount ?? 300_000;
  const shouldRequireDeposit =
    data.paymentMethod === "COD" &&
    codDepositConfig > 0 &&
    (data.deliveryMethod === "DELIVERY" || data.optionalDeposit);
  const depositAmount = shouldRequireDeposit
    ? Math.min(totalAmount, codDepositConfig)
    : 0;

  const now = new Date();
  const datePart = `${String(now.getFullYear()).slice(-2)}${String(now.getMonth() + 1).padStart(
    2,
    "0"
  )}${String(now.getDate()).padStart(2, "0")}`;
  const randPart = Math.floor(1000 + Math.random() * 9000);
  const orderCode = `LP${datePart}-${randPart}`;

  const customerSession = await getCustomerSession();

  const order = await prisma.order.create({
    data: {
      orderCode,
      userId: customerSession?.sub || null,
      customerName: data.customerName,
      customerPhone: data.customerPhone,
      deliveryMethod: data.deliveryMethod,
      shippingAddress:
        data.deliveryMethod === "SHOP_PICKUP"
          ? `Nhận tại cửa hàng (${storeAddress})`
          : data.shippingAddress,
      paymentMethod: data.paymentMethod,
      paymentStatus: "UNPAID",
      depositAmount,
      couponCode: appliedCouponCode,
      discountAmount,
      note: data.note,
      totalAmount,
      status: "NEW",
      items: { create: verifiedItems },
    },
    include: { items: true },
  });

  if (appliedCouponCode) {
    await prisma.coupon.updateMany({
      where: { code: appliedCouponCode },
      data: { usedCount: { increment: 1 } },
    });
  }

  // Tăng ordersCount trên bài viết laptop & dọn giỏ hàng của tài khoản nếu đã đăng nhập
  await Promise.all([
    ...verifiedItems.map((item) =>
      prisma.laptopPost.update({
        where: { id: item.laptopId },
        data: { ordersCount: { increment: item.quantity } },
      })
    ),
    ...(customerSession?.sub
      ? [
          prisma.cartItem.deleteMany({
            where: {
              userId: customerSession.sub,
              laptopId: { in: laptopIds },
            },
          }),
        ]
      : []),
  ]);

  invalidateLaptopsCache();

  // Đồng bộ Google Sheets + Gửi thông báo về điện thoại chủ shop + Web Push Admin
  const [sheetsRes, notifyRes] = await Promise.all([
    syncOrderToGoogleSheets(order, setting),
    sendPhoneNotification(order, setting),
    sendWebPushToRole("ADMIN", {
      title: `Đơn hàng mới #${order.orderCode}`,
      body: `${order.customerName} (${order.customerPhone}) — ${new Intl.NumberFormat("vi-VN").format(order.totalAmount)}đ`,
      url: "/admin",
    }).catch(() => undefined),
  ]);

  const updatedOrder = await prisma.order.update({
    where: { id: order.id },
    data: {
      sheetsStatus: sheetsRes.status,
      sheetsError: sheetsRes.error || null,
      notifyStatus: notifyRes.status,
      notifyError: notifyRes.error || null,
    },
    include: { items: true },
  });

  return NextResponse.json(
    {
      ok: true,
      order: {
        id: updatedOrder.id,
        orderCode: updatedOrder.orderCode,
        totalAmount: updatedOrder.totalAmount,
        discountAmount: updatedOrder.discountAmount,
        couponCode: updatedOrder.couponCode,
        deliveryMethod: updatedOrder.deliveryMethod,
        paymentMethod: updatedOrder.paymentMethod,
        paymentStatus: updatedOrder.paymentStatus,
        depositAmount: updatedOrder.depositAmount,
        createdAt: updatedOrder.createdAt,
      },
    },
    { status: 201 }
  );
}

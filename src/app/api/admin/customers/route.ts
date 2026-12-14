import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAdminSession } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const session = await getAdminSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const [users, guestOrders] = await Promise.all([
      prisma.customerUser.findMany({
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          name: true,
          email: true,
          phone: true,
          googleId: true,
          passwordHash: true,
          avatarUrl: true,
          defaultAddress: true,
          createdAt: true,
          orders: {
            select: {
              id: true,
              totalAmount: true,
              status: true,
              createdAt: true,
            },
          },
          _count: {
            select: {
              appointments: true,
              cartItems: true,
            },
          },
        },
      }),
      prisma.order.findMany({
        where: { userId: null },
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          customerName: true,
          customerPhone: true,
          shippingAddress: true,
          totalAmount: true,
          status: true,
          createdAt: true,
        },
      }),
    ]);

    const registeredPhones = new Set(
      users.map((u) => (u.phone || "").trim()).filter(Boolean)
    );

    const customers = users.map((u) => {
      const validOrders = u.orders.filter((o) => o.status !== "CANCELLED");
      const totalSpent = validOrders.reduce((s, o) => s + o.totalAmount, 0);
      const lastOrder = u.orders[0]
        ? u.orders.reduce((latest, cur) =>
            cur.createdAt > latest.createdAt ? cur : latest
          )
        : null;

      return {
        id: u.id,
        isRegistered: true,
        name: u.name,
        email: u.email,
        phone: u.phone || "",
        avatarUrl: u.avatarUrl || null,
        defaultAddress: u.defaultAddress || "",
        hasGoogle: Boolean(u.googleId),
        hasPassword: Boolean(u.passwordHash),
        ordersCount: u.orders.length,
        totalSpent,
        lastOrderAt: lastOrder ? lastOrder.createdAt.toISOString() : null,
        appointmentsCount: u._count.appointments,
        cartItemsCount: u._count.cartItems,
        createdAt: u.createdAt.toISOString(),
      };
    });

    // Nhóm các đơn hàng vãng lai (userId = null và SĐT chưa có tài khoản)
    const guestMap = new Map<
      string,
      {
        phone: string;
        name: string;
        address: string;
        ordersCount: number;
        totalSpent: number;
        lastOrderAt: Date;
        firstOrderAt: Date;
      }
    >();

    for (const o of guestOrders) {
      const phoneKey = (o.customerPhone || "").trim();
      if (!phoneKey || registeredPhones.has(phoneKey)) continue;
      const existing = guestMap.get(phoneKey);
      const addAmount = o.status !== "CANCELLED" ? o.totalAmount : 0;
      if (!existing) {
        guestMap.set(phoneKey, {
          phone: phoneKey,
          name: o.customerName,
          address: o.shippingAddress || "",
          ordersCount: 1,
          totalSpent: addAmount,
          lastOrderAt: o.createdAt,
          firstOrderAt: o.createdAt,
        });
      } else {
        existing.ordersCount += 1;
        existing.totalSpent += addAmount;
        if (o.createdAt > existing.lastOrderAt) {
          existing.lastOrderAt = o.createdAt;
          existing.name = o.customerName || existing.name;
          if (o.shippingAddress) existing.address = o.shippingAddress;
        }
        if (o.createdAt < existing.firstOrderAt) {
          existing.firstOrderAt = o.createdAt;
        }
      }
    }

    const guestBuyers = Array.from(guestMap.values()).map((g) => ({
      id: `guest-${g.phone}`,
      isRegistered: false,
      name: g.name,
      email: "",
      phone: g.phone,
      avatarUrl: null,
      defaultAddress: g.address,
      hasGoogle: false,
      hasPassword: false,
      ordersCount: g.ordersCount,
      totalSpent: g.totalSpent,
      lastOrderAt: g.lastOrderAt.toISOString(),
      appointmentsCount: 0,
      cartItemsCount: 0,
      createdAt: g.firstOrderAt.toISOString(),
    }));

    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const allCombined = [...customers, ...guestBuyers];
    const summary = {
      registeredCount: customers.length,
      guestBuyersCount: guestBuyers.length,
      buyersCount: allCombined.filter((c) => c.ordersCount > 0).length,
      newLast30Days: customers.filter(
        (c) => new Date(c.createdAt) >= thirtyDaysAgo
      ).length,
      totalSpent: allCombined.reduce((s, c) => s + c.totalSpent, 0),
    };

    return NextResponse.json({
      summary,
      customers,
      guestBuyers,
    });
  } catch (err) {
    console.error("[GET /api/admin/customers] failed:", err);
    return NextResponse.json(
      { error: "Không thể tải danh sách khách hàng." },
      { status: 500 }
    );
  }
}

import React from "react";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getAdminSession } from "@/lib/auth";
import { AdminDashboardClient } from "@/components/AdminDashboardClient";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const session = await getAdminSession();
  if (!session) {
    redirect("/admin/login");
  }

  const [laptops, categories, orders, slots, assets, setting] = await Promise.all([
    prisma.laptopPost.findMany({
      include: { category: true },
      orderBy: { createdAt: "desc" },
    }),
    prisma.category.findMany({
      orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
      include: {
        _count: { select: { laptops: true } },
      },
    }),
    prisma.order.findMany({
      include: { items: true },
      orderBy: { createdAt: "desc" },
      take: 100,
    }),
    prisma.imageSlot.findMany({
      orderBy: { slotKey: "asc" },
    }),
    prisma.mediaAsset.findMany({
      orderBy: { createdAt: "desc" },
      take: 100,
    }),
    prisma.siteSetting.findUnique({ where: { id: "default" } }),
  ]);

  return (
    <AdminDashboardClient
      adminUser={session}
      initialLaptops={laptops}
      initialCategories={categories}
      initialOrders={orders}
      initialSlots={slots}
      initialAssets={assets}
      initialSetting={setting}
    />
  );
}

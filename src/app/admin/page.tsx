import React from "react";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getAdminSession } from "@/lib/auth";
import { AdminDashboardClient } from "@/components/AdminDashboardClient";
import { resolveAdminTab } from "@/lib/admin-tabs";
import { canAccessAdminTab, getDefaultTabForRole } from "@/lib/admin-rbac";
import { DEFAULT_IMAGE_SLOTS } from "@/lib/default-media";
import { ensureAutoFlashSaleSynced } from "@/lib/auto-flash-sale";

export const dynamic = "force-dynamic";

export default async function AdminPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const session = await getAdminSession();
  if (!session) {
    redirect("/admin/login");
  }

  const resolvedSearch = await searchParams;
  const requestedTab = resolveAdminTab(resolvedSearch?.tab);
  const initialTab = canAccessAdminTab(session.role, requestedTab)
    ? requestedTab
    : getDefaultTabForRole(session.role);

  await ensureAutoFlashSaleSynced();

  await Promise.all(
    DEFAULT_IMAGE_SLOTS.map((slot) =>
      prisma.imageSlot.upsert({
        where: { slotKey: slot.slotKey },
        update: {},
        create: {
          slotKey: slot.slotKey,
          label: slot.label,
          description: slot.description,
          recommendedSize: slot.recommendedSize,
          placeholderColor: slot.placeholderColor,
        },
      })
    )
  );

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
      take: 200,
    }),
    prisma.imageSlot.findMany({
      orderBy: { slotKey: "asc" },
    }),
    prisma.mediaAsset.findMany({
      orderBy: { createdAt: "desc" },
      take: 200,
    }),
    prisma.siteSetting.findUnique({ where: { id: "default" } }),
  ]);

  return (
    <AdminDashboardClient
      adminUser={session}
      initialTab={initialTab}
      initialLaptops={laptops}
      initialCategories={categories}
      initialOrders={orders}
      initialSlots={slots}
      initialAssets={assets}
      initialSetting={setting}
    />
  );
}

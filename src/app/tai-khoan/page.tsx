import React from "react";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCustomerSession } from "@/lib/auth";
import { getStoreShellData } from "@/lib/store-data";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { CustomerAccountClient } from "@/components/CustomerAccountClient";
import { AntdProvider } from "@/components/AntdProvider";

export const dynamic = "force-dynamic";

export default async function CustomerAccountPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const [session, sp] = await Promise.all([getCustomerSession(), searchParams]);
  if (!session) {
    redirect("/tai-khoan/dang-nhap");
  }

  const [user, shell] = await Promise.all([
    prisma.customerUser.findUnique({
      where: { id: session.sub },
      include: {
        orders: {
          include: { items: true },
          orderBy: { createdAt: "desc" },
          take: 30,
        },
      },
    }),
    getStoreShellData(),
  ]);

  if (!user) {
    redirect("/tai-khoan/dang-nhap");
  }

  const appointments = await prisma.storeAppointment.findMany({
    where: {
      OR: [
        { userId: user.id },
        ...(user.phone ? [{ customerPhone: user.phone }] : []),
      ],
    },
    orderBy: [{ scheduledDate: "desc" }, { createdAt: "desc" }],
    take: 30,
  });

  const requestedTab =
    sp.tab === "appointments" ||
    sp.tab === "wishlist" ||
    sp.tab === "profile" ||
    sp.tab === "security"
      ? sp.tab
      : "orders";

  const logoSlot = shell.slotMap.get("store_logo");

  return (
    <div className="min-h-screen flex flex-col hud-hex-bg">
      <SiteHeader
        setting={shell.setting}
        logoUrl={logoSlot?.imageUrl || null}
        logoColor={logoSlot?.placeholderColor || "#142747"}
        categories={shell.categories}
        recentLaptops={shell.recentLaptops}
      />

      <main className="flex-1">
        <AntdProvider>
          <CustomerAccountClient
            initialUser={{
              id: user.id,
              name: user.name,
              email: user.email,
              phone: user.phone,
              avatarUrl: user.avatarUrl,
              defaultAddress: user.defaultAddress,
              hasPassword: Boolean(user.passwordHash),
              googleLinked: Boolean(user.googleId),
            }}
            initialOrders={user.orders}
            initialAppointments={appointments}
            initialTab={requestedTab}
            storePhone={shell.setting.phone}
          />
        </AntdProvider>
      </main>

      <SiteFooter
        setting={shell.setting}
        categories={shell.categories}
        recentLaptops={shell.recentLaptops}
      />
    </div>
  );
}

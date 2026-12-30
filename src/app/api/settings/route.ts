import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getAdminSession } from "@/lib/auth";
import { ADMIN_ROLE_META } from "@/lib/admin-rbac";
import { invalidateStoreShellCache } from "@/lib/store-data";
import { invalidateIgnoredIpCache } from "@/lib/visit-analytics";
import {
  invalidateAutoFlashSaleMemoryGuard,
  syncAutoFlashSaleWindow,
} from "@/lib/auto-flash-sale";

const settingsSchema = z.object({
  storeName: z.string().min(2).max(120).optional(),
  shortArea: z.string().max(80).optional(),
  regionName: z.string().max(100).optional(),
  tagline: z.string().max(200).optional(),
  phone: z.string().min(8).max(20).optional(),
  zaloUrl: z.string().max(200).optional(),
  facebookUrl: z.string().max(300).optional(),
  supportEmail: z.string().max(150).optional(),
  address: z.string().min(4).max(250).optional(),
  googleMapUrl: z.string().max(300).optional(),
  workingHours: z.string().max(120).optional(),
  announcementText: z.string().max(300).optional(),
  footerDescription: z.string().max(400).optional(),
  siteUrl: z.string().max(250).optional(),
  seoTitle: z.string().max(160).optional(),
  seoDescription: z.string().max(350).optional(),
  seoKeywords: z.string().max(500).optional(),
  googleSheetsWebhookUrl: z.string().max(500).optional(),
  googleSheetsSecret: z.string().max(150).optional(),
  telegramBotToken: z.string().max(200).optional(),
  telegramChatId: z.string().max(100).optional(),
  ntfyServerUrl: z.string().max(200).optional(),
  ntfyTopic: z.string().max(120).optional(),
  cdnProvider: z.enum(["local", "r2", "cloudinary"]).optional(),
  bankId: z.string().max(30).optional(),
  bankAccountNo: z.string().max(50).optional(),
  bankAccountName: z.string().max(120).optional(),
  codDepositAmount: z.coerce.number().int().min(0).max(20_000_000).optional(),
  homeQuickPicksJson: z.string().max(20000).optional(),
  homePopularCategoriesJson: z.string().max(10000).optional(),
  catalogFiltersJson: z.string().max(30000).optional(),
  testProcessJson: z.string().max(60000).optional(),
  operationsDocsJson: z.string().max(100000).optional(),
  autoFlashSaleEnabled: z.boolean().optional(),
  ignoredVisitIps: z.string().max(10000).optional(),
  seoLandingPagesJson: z.string().max(120000).optional(),
  upgradePricingJson: z.string().max(60000).optional(),
  warrantyPolicyJson: z.string().max(60000).optional(),
  headerMenuJson: z.string().max(30000).optional(),
  headerMenuBackupsJson: z.string().max(150000).optional(),
  installmentConfigJson: z.string().max(30000).optional(),
  configAdvisorJson: z.string().max(40000).optional(),
  tradeInPricingJson: z.string().max(30000).optional(),
});

export async function GET() {
  const session = await getAdminSession();
  const setting = await prisma.siteSetting.findUnique({ where: { id: "default" } });

  if (!setting) {
    return NextResponse.json({ setting: null });
  }

  if (!session) {
    return NextResponse.json({
      setting: {
        storeName: setting.storeName,
        shortArea: setting.shortArea,
        regionName: setting.regionName,
        tagline: setting.tagline,
        phone: setting.phone,
        zaloUrl: setting.zaloUrl,
        facebookUrl: setting.facebookUrl,
        supportEmail: setting.supportEmail,
        address: setting.address,
        googleMapUrl: setting.googleMapUrl,
        workingHours: setting.workingHours,
        announcementText: setting.announcementText,
        footerDescription: setting.footerDescription,
        siteUrl: setting.siteUrl,
        bankId: setting.bankId,
        bankAccountNo: setting.bankAccountNo,
        bankAccountName: setting.bankAccountName,
        codDepositAmount: setting.codDepositAmount,
      },
    });
  }

  return NextResponse.json({ setting });
}

export async function PATCH(req: NextRequest) {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!ADMIN_ROLE_META[session.role].canEditSettings) {
    return NextResponse.json(
      { error: "Chỉ Chủ shop (OWNER) mới được thay đổi cài đặt hệ thống." },
      { status: 403 }
    );
  }

  const body = await req.json().catch(() => null);
  const parsed = settingsSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Cấu hình không hợp lệ" }, { status: 400 });
  }

  const setting = await prisma.siteSetting.upsert({
    where: { id: "default" },
    update: parsed.data,
    create: { id: "default", ...parsed.data },
  });

  if (parsed.data.autoFlashSaleEnabled !== undefined) {
    invalidateAutoFlashSaleMemoryGuard();
    await syncAutoFlashSaleWindow();
  }

  if (parsed.data.ignoredVisitIps !== undefined) {
    invalidateIgnoredIpCache();
  }

  invalidateStoreShellCache();
  return NextResponse.json({ setting });
}

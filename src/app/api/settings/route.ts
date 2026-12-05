import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getAdminSession } from "@/lib/auth";
import { invalidateStoreShellCache } from "@/lib/store-data";

const settingsSchema = z.object({
  storeName: z.string().min(2).max(120).optional(),
  tagline: z.string().max(200).optional(),
  phone: z.string().min(8).max(20).optional(),
  zaloUrl: z.string().max(200).optional(),
  address: z.string().min(4).max(250).optional(),
  googleMapUrl: z.string().max(300).optional(),
  workingHours: z.string().max(120).optional(),
  announcementText: z.string().max(300).optional(),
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
        tagline: setting.tagline,
        phone: setting.phone,
        zaloUrl: setting.zaloUrl,
        address: setting.address,
        googleMapUrl: setting.googleMapUrl,
        workingHours: setting.workingHours,
        announcementText: setting.announcementText,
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

  invalidateStoreShellCache();
  return NextResponse.json({ setting });
}

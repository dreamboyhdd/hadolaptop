import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getAdminSession } from "@/lib/auth";
import { DEFAULT_EMAIL_TEMPLATES } from "@/lib/email-templates";
import { slugifyVi } from "@/lib/format";

const createSchema = z.object({
  name: z.string().trim().min(2, "Vui lòng nhập tên template").max(100),
  subject: z.string().trim().min(3, "Vui lòng nhập tiêu đề email").max(200),
  body: z.string().trim().min(5, "Vui lòng nhập nội dung mẫu").max(4000),
});

const updateSchema = z.object({
  id: z.string().min(1),
  name: z.string().trim().min(2, "Vui lòng nhập tên template").max(100),
  subject: z.string().trim().min(3, "Vui lòng nhập tiêu đề email").max(200),
  body: z.string().trim().min(5, "Vui lòng nhập nội dung mẫu").max(4000),
});

async function ensureDefaultTemplates() {
  for (const tpl of DEFAULT_EMAIL_TEMPLATES) {
    await prisma.emailTemplate.upsert({
      where: { key: tpl.key },
      update: {},
      create: {
        key: tpl.key,
        name: tpl.name,
        subject: tpl.subject,
        body: tpl.body,
        isDefault: Boolean(tpl.isDefault),
      },
    });
  }
}

export async function GET() {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  await ensureDefaultTemplates();
  const templates = await prisma.emailTemplate.findMany({
    orderBy: [{ isDefault: "desc" }, { createdAt: "asc" }],
  });
  return NextResponse.json({ templates });
}

export async function POST(req: NextRequest) {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json().catch(() => null);
  const parsed = createSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Dữ liệu không hợp lệ" },
      { status: 400 }
    );
  }

  const baseKey = slugifyVi(parsed.data.name).replace(/-/g, "_").toUpperCase() || "TEMPLATE";
  const key = `${baseKey}_${Date.now().toString(36).toUpperCase()}`;

  const template = await prisma.emailTemplate.create({
    data: {
      key,
      name: parsed.data.name,
      subject: parsed.data.subject,
      body: parsed.data.body,
      isDefault: false,
    },
  });

  return NextResponse.json({ template }, { status: 201 });
}

export async function PATCH(req: NextRequest) {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json().catch(() => null);
  const parsed = updateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Dữ liệu không hợp lệ" },
      { status: 400 }
    );
  }

  const template = await prisma.emailTemplate.update({
    where: { id: parsed.data.id },
    data: {
      name: parsed.data.name,
      subject: parsed.data.subject,
      body: parsed.data.body,
    },
  });

  return NextResponse.json({ template });
}

export async function DELETE(req: NextRequest) {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const id = req.nextUrl.searchParams.get("id") || "";
  if (!id) return NextResponse.json({ error: "Thiếu id" }, { status: 400 });

  const existing = await prisma.emailTemplate.findUnique({ where: { id } });
  if (!existing) return NextResponse.json({ error: "Không tìm thấy template" }, { status: 404 });
  if (existing.isDefault) {
    return NextResponse.json(
      { error: "Không thể xóa template mặc định (bạn có thể chỉnh sửa nội dung)." },
      { status: 400 }
    );
  }

  await prisma.emailTemplate.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}

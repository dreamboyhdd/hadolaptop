import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getAdminSession } from "@/lib/auth";
import { sanitizeStringsDeep } from "@/lib/format";

const updatePresetSchema = z.object({
  name: z.string().trim().min(2, "Vui lòng nhập tên bộ câu hỏi").max(120),
  faqs: z
    .array(
      z.object({
        question: z.string().trim().min(2, "Câu hỏi không được trống").max(300),
        answer: z.string().trim().min(2, "Câu trả lời không được trống").max(2000),
      })
    )
    .min(1, "Cần ít nhất 1 câu hỏi trong bộ"),
});

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const body = await req.json().catch(() => null);
  const parsed = updatePresetSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Dữ liệu không hợp lệ" },
      { status: 400 }
    );
  }

  const clean = sanitizeStringsDeep(parsed.data);
  const preset = await prisma.faqPreset.update({
    where: { id },
    data: {
      name: clean.name,
      faqs: JSON.stringify(clean.faqs),
    },
  });

  return NextResponse.json({ preset });
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  await prisma.faqPreset.deleteMany({ where: { id } });
  return NextResponse.json({ ok: true });
}

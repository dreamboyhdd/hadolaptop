import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getAdminSession } from "@/lib/auth";
import { sanitizeStringsDeep } from "@/lib/format";
import { emitAdminChatEvent, emitConversationMessage } from "@/lib/chat-bus";

const replySchema = z
  .object({
    content: z.string().trim().max(2000).optional().default(""),
    imageUrl: z.string().trim().max(500).optional().default(""),
  })
  .refine((v) => Boolean(v.content.trim() || v.imageUrl.trim()), {
    message: "Vui lòng nhập nội dung phản hồi hoặc chọn ảnh",
    path: ["content"],
  });

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const conversation = await prisma.chatConversation.findUnique({
    where: { id },
    include: {
      messages: {
        orderBy: { createdAt: "asc" },
        take: 150,
      },
    },
  });

  if (!conversation) {
    return NextResponse.json(
      { error: "Không tìm thấy hội thoại" },
      { status: 404 }
    );
  }

  if (conversation.unreadAdmin > 0) {
    await prisma.chatConversation.update({
      where: { id },
      data: { unreadAdmin: 0 },
    });
    emitAdminChatEvent({
      conversationId: id,
      type: "read",
      unreadAdmin: 0,
    });
  }

  return NextResponse.json({
    conversation: { ...conversation, unreadAdmin: 0 },
    messages: conversation.messages,
  });
}

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const body = await req.json().catch(() => null);
  const parsed = replySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error:
          parsed.error.issues[0]?.message || "Nội dung phản hồi không hợp lệ",
      },
      { status: 400 }
    );
  }

  const existing = await prisma.chatConversation.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json(
      { error: "Không tìm thấy hội thoại" },
      { status: 404 }
    );
  }

  const data = sanitizeStringsDeep(parsed.data);
  const now = new Date();
  const previewText = `Shop: ${
    data.content || (data.imageUrl ? "[Hình ảnh]" : "")
  }`.slice(0, 160);

  const settingForBrand = await prisma.siteSetting
    .findUnique({
      where: { id: "default" },
      select: { storeName: true },
    })
    .catch(() => null);
  const activeStoreName = settingForBrand?.storeName || "Shop Laptop";

  const [msg] = await prisma.$transaction([
    prisma.chatMessage.create({
      data: {
        conversationId: id,
        senderRole: "ADMIN",
        senderName: `Shop ${activeStoreName}`,
        content: data.content,
        imageUrl: data.imageUrl,
      },
    }),
    prisma.chatConversation.update({
      where: { id },
      data: {
        unreadAdmin: 0,
        status: "OPEN",
        chatMode: "HUMAN",
        lastMessageText: previewText,
        lastMessageAt: now,
      },
    }),
  ]);

  emitConversationMessage({
    id: msg.id,
    conversationId: msg.conversationId,
    senderRole: msg.senderRole,
    senderName: msg.senderName,
    content: msg.content,
    imageUrl: msg.imageUrl,
    createdAt: msg.createdAt.toISOString(),
  });

  emitAdminChatEvent({
    conversationId: id,
    type: "reply",
    unreadAdmin: 0,
    lastMessageText: previewText,
    chatMode: "HUMAN",
  });

  return NextResponse.json({ message: msg }, { status: 201 });
}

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
  const nextMode = body?.chatMode === "AI" ? "AI" : "HUMAN";

  const updated = await prisma.chatConversation.update({
    where: { id },
    data: { chatMode: nextMode },
  });

  emitAdminChatEvent({
    conversationId: id,
    type: "mode_change",
    chatMode: nextMode,
  });

  return NextResponse.json({ conversation: updated });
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
  await prisma.chatConversation.deleteMany({ where: { id } });
  return NextResponse.json({ ok: true });
}

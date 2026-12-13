import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getCustomerSession } from "@/lib/auth";
import { sanitizeStringsDeep } from "@/lib/format";
import { sendChatNotification } from "@/lib/integrations";
import { emitAdminChatEvent, emitConversationMessage } from "@/lib/chat-bus";

const handoffSchema = z.object({
  visitorToken: z.string().trim().min(8).max(120),
  customerName: z.string().trim().max(80).optional().default("Khách hàng"),
  customerPhone: z.string().trim().max(30).optional().default(""),
  laptopTitle: z.string().trim().max(200).optional().default(""),
  laptopSlug: z.string().trim().max(150).optional().default(""),
});

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const parsed = handoffSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Thông tin yêu cầu không hợp lệ" },
      { status: 400 }
    );
  }

  const data = sanitizeStringsDeep(parsed.data);
  const session = await getCustomerSession();
  const now = new Date();

  let conversation = await prisma.chatConversation.findFirst({
    where: session
      ? { customerUserId: session.sub }
      : { visitorToken: data.visitorToken, customerUserId: null },
    orderBy: { lastMessageAt: "desc" },
  });

  if (conversation) {
    conversation = await prisma.chatConversation.update({
      where: { id: conversation.id },
      data: {
        chatMode: "HUMAN",
        status: "OPEN",
        unreadAdmin: { increment: 1 },
        lastMessageText: "Khách yêu cầu chat trực tiếp với Shop",
        lastMessageAt: now,
      },
    });
  } else {
    const tokenCollision = await prisma.chatConversation.findUnique({
      where: { visitorToken: data.visitorToken },
      select: { id: true },
    });
    const safeToken = tokenCollision
      ? `${session ? `u_${session.sub}` : "g"}_${Date.now()}`
      : data.visitorToken;

    conversation = await prisma.chatConversation.create({
      data: {
        visitorToken: safeToken,
        customerUserId: session?.sub || null,
        customerName: data.customerName || "Khách hàng",
        customerPhone: data.customerPhone,
        laptopTitle: data.laptopTitle,
        laptopSlug: data.laptopSlug,
        status: "OPEN",
        chatMode: "HUMAN",
        unreadAdmin: 1,
        lastMessageText: "Khách yêu cầu chat trực tiếp với Shop",
        lastMessageAt: now,
      },
    });
  }

  const settingForBrand = await prisma.siteSetting
    .findUnique({
      where: { id: "default" },
      select: { storeName: true },
    })
    .catch(() => null);
  const activeStoreName = settingForBrand?.storeName || "Shop Laptop";

  const sysMsg = await prisma.chatMessage.create({
    data: {
      conversationId: conversation.id,
      senderRole: "SYSTEM",
      senderName: "Hệ thống",
      content: `Đã chuyển kết nối tới nhân viên Shop ${activeStoreName}. Trợ lý AI đã tạm dừng để shop hỗ trợ bạn trực tiếp!`,
    },
  });

  emitConversationMessage({
    id: sysMsg.id,
    conversationId: sysMsg.conversationId,
    senderRole: sysMsg.senderRole,
    senderName: sysMsg.senderName,
    content: sysMsg.content,
    imageUrl: sysMsg.imageUrl,
    createdAt: sysMsg.createdAt.toISOString(),
  });

  emitAdminChatEvent({
    conversationId: conversation.id,
    type: "handoff",
    unreadAdmin: conversation.unreadAdmin,
    lastMessageText: "Khách yêu cầu chat trực tiếp với Shop",
    customerName: conversation.customerName,
    chatMode: "HUMAN",
  });

  // Notify Telegram / ntfy immediately on human handoff
  prisma.siteSetting
    .findUnique({ where: { id: "default" } })
    .then((setting) =>
      sendChatNotification(
        {
          customerName: conversation.customerName,
          customerPhone: conversation.customerPhone,
          laptopTitle: conversation.laptopTitle,
          messageText: "🔔 Khách vừa bấm 'Gặp nhân viên Shop' và đang chờ phản hồi trực tiếp!",
        },
        setting
      )
    )
    .catch(() => undefined);

  return NextResponse.json({
    conversation: {
      id: conversation.id,
      visitorToken: conversation.visitorToken,
      chatMode: conversation.chatMode,
    },
    message: sysMsg,
  });
}

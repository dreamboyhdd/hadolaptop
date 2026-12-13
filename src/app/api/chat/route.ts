import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getCustomerSession } from "@/lib/auth";
import { sanitizeStringsDeep } from "@/lib/format";
import { sendChatNotification } from "@/lib/integrations";
import { emitAdminChatEvent, emitConversationMessage } from "@/lib/chat-bus";
import { checkRateLimit } from "@/lib/rate-limit";
import { generateShopAiReply, isDirectShopIntent } from "@/lib/chat-ai";

const TELEGRAM_COOLDOWN_MS = 45_000;
const telegramLastSentMap = new Map<string, number>();

const sendChatSchema = z
  .object({
    visitorToken: z.string().trim().min(8).max(120),
    customerName: z.string().trim().min(1, "Vui lòng nhập tên của bạn").max(80),
    customerPhone: z.string().trim().max(30).optional().default(""),
    laptopTitle: z.string().trim().max(200).optional().default(""),
    laptopSlug: z.string().trim().max(150).optional().default(""),
    content: z.string().trim().max(2000).optional().default(""),
    imageUrl: z.string().trim().max(500).optional().default(""),
  })
  .refine((v) => Boolean(v.content.trim() || v.imageUrl.trim()), {
    message: "Vui lòng nhập nội dung tin nhắn hoặc chọn ảnh",
    path: ["content"],
  });

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const visitorToken = searchParams.get("visitorToken")?.trim();
  const session = await getCustomerSession();

  if (!visitorToken && !session) {
    return NextResponse.json({ conversation: null, messages: [] });
  }

  // Strict multi-user isolation:
  // - Logged-in users ONLY see conversations belonging to their customerUserId.
  // - Guests ONLY see guest conversations (customerUserId IS NULL) matching visitorToken.
  const conversation = await prisma.chatConversation.findFirst({
    where: session
      ? { customerUserId: session.sub }
      : { visitorToken: visitorToken!, customerUserId: null },
    orderBy: { lastMessageAt: "desc" },
    include: {
      messages: {
        orderBy: { createdAt: "asc" },
        take: 100,
      },
    },
  });

  if (!conversation) {
    return NextResponse.json({ conversation: null, messages: [] });
  }

  return NextResponse.json({
    conversation: {
      id: conversation.id,
      visitorToken: conversation.visitorToken,
      customerName: conversation.customerName,
      customerPhone: conversation.customerPhone,
      laptopTitle: conversation.laptopTitle,
      laptopSlug: conversation.laptopSlug,
      status: conversation.status,
      chatMode: conversation.chatMode,
      lastMessageAt: conversation.lastMessageAt,
    },
    messages: conversation.messages,
  });
}

export async function POST(req: NextRequest) {
  const ip =
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    req.headers.get("x-real-ip") ||
    "unknown";

  if (!checkRateLimit(`chat_ip:${ip}`, 15, 60_000)) {
    return NextResponse.json(
      { error: "Bạn nhắn tin quá nhanh. Vui lòng đợi ít giây rồi thử lại." },
      { status: 429 }
    );
  }

  const body = await req.json().catch(() => null);
  const parsed = sendChatSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error:
          parsed.error.issues[0]?.message || "Thông tin tin nhắn không hợp lệ",
      },
      { status: 400 }
    );
  }

  const data = sanitizeStringsDeep(parsed.data);

  if (!checkRateLimit(`chat_token:${data.visitorToken}`, 12, 60_000)) {
    return NextResponse.json(
      { error: "Bạn gửi tin nhắn hơi nhanh, vui lòng đợi một chút nhé." },
      { status: 429 }
    );
  }

  const session = await getCustomerSession();
  const now = new Date();
  const previewText = (
    data.content || (data.imageUrl ? "[Đã gửi hình ảnh]" : "")
  ).slice(0, 160);

  let conversation;

  if (session) {
    const byUser = await prisma.chatConversation.findFirst({
      where: { customerUserId: session.sub },
      orderBy: { lastMessageAt: "desc" },
    });

    if (byUser) {
      conversation = await prisma.chatConversation.update({
        where: { id: byUser.id },
        data: {
          customerName: data.customerName || byUser.customerName,
          customerPhone: data.customerPhone || byUser.customerPhone,
          laptopTitle: data.laptopTitle || byUser.laptopTitle,
          laptopSlug: data.laptopSlug || byUser.laptopSlug,
          status: "OPEN",
          unreadAdmin: { increment: 1 },
          lastMessageText: previewText,
          lastMessageAt: now,
        },
      });
    } else {
      // Only claim an unclaimed guest conversation if it has no customerUserId
      const unclaimedGuest = await prisma.chatConversation.findFirst({
        where: { visitorToken: data.visitorToken, customerUserId: null },
      });

      if (unclaimedGuest) {
        conversation = await prisma.chatConversation.update({
          where: { id: unclaimedGuest.id },
          data: {
            customerUserId: session.sub,
            customerName: data.customerName || unclaimedGuest.customerName,
            customerPhone: data.customerPhone || unclaimedGuest.customerPhone,
            laptopTitle: data.laptopTitle || unclaimedGuest.laptopTitle,
            laptopSlug: data.laptopSlug || unclaimedGuest.laptopSlug,
            status: "OPEN",
            unreadAdmin: { increment: 1 },
            lastMessageText: previewText,
            lastMessageAt: now,
          },
        });
      } else {
        const tokenCollision = await prisma.chatConversation.findUnique({
          where: { visitorToken: data.visitorToken },
          select: { id: true },
        });
        const safeToken = tokenCollision
          ? `u_${session.sub}_${Date.now()}`
          : data.visitorToken;

        conversation = await prisma.chatConversation.create({
          data: {
            visitorToken: safeToken,
            customerUserId: session.sub,
            customerName: data.customerName,
            customerPhone: data.customerPhone,
            laptopTitle: data.laptopTitle,
            laptopSlug: data.laptopSlug,
            status: "OPEN",
            unreadAdmin: 1,
            lastMessageText: previewText,
            lastMessageAt: now,
          },
        });
      }
    }
  } else {
    const guestConv = await prisma.chatConversation.findFirst({
      where: { visitorToken: data.visitorToken, customerUserId: null },
    });

    if (guestConv) {
      conversation = await prisma.chatConversation.update({
        where: { id: guestConv.id },
        data: {
          customerName: data.customerName || guestConv.customerName,
          customerPhone: data.customerPhone || guestConv.customerPhone,
          laptopTitle: data.laptopTitle || guestConv.laptopTitle,
          laptopSlug: data.laptopSlug || guestConv.laptopSlug,
          status: "OPEN",
          unreadAdmin: { increment: 1 },
          lastMessageText: previewText,
          lastMessageAt: now,
        },
      });
    } else {
      const tokenCollision = await prisma.chatConversation.findUnique({
        where: { visitorToken: data.visitorToken },
        select: { id: true },
      });
      const safeToken = tokenCollision
        ? `g_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`
        : data.visitorToken;

      conversation = await prisma.chatConversation.create({
        data: {
          visitorToken: safeToken,
          customerUserId: null,
          customerName: data.customerName,
          customerPhone: data.customerPhone,
          laptopTitle: data.laptopTitle,
          laptopSlug: data.laptopSlug,
          status: "OPEN",
          unreadAdmin: 1,
          lastMessageText: previewText,
          lastMessageAt: now,
        },
      });
    }
  }

  const wantsDirectShop =
    conversation.chatMode === "AI" && isDirectShopIntent(data.content);

  if (wantsDirectShop) {
    conversation = await prisma.chatConversation.update({
      where: { id: conversation.id },
      data: { chatMode: "HUMAN" },
    });
  }

  const msg = await prisma.chatMessage.create({
    data: {
      conversationId: conversation.id,
      senderRole: "CUSTOMER",
      senderName: conversation.customerName,
      content: data.content,
      imageUrl: data.imageUrl,
    },
  });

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
    conversationId: conversation.id,
    type: wantsDirectShop ? "handoff" : "new_message",
    unreadAdmin: conversation.unreadAdmin,
    lastMessageText: conversation.lastMessageText,
    customerName: conversation.customerName,
    chatMode: conversation.chatMode,
  });

  const settingForBrand = await prisma.siteSetting
    .findUnique({
      where: { id: "default" },
      select: { storeName: true },
    })
    .catch(() => null);
  const activeStoreName = settingForBrand?.storeName || "Shop Laptop";

  if (wantsDirectShop) {
    const sysMsg = await prisma.chatMessage.create({
      data: {
        conversationId: conversation.id,
        senderRole: "SYSTEM",
        senderName: "Hệ thống",
        content: `Đã chuyển kết nối tới nhân viên Shop ${activeStoreName}. Trợ lý AI đã tạm dừng để shop trả lời bạn trực tiếp!`,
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
  }

  if (conversation.chatMode === "HUMAN") {
    // Only ping Telegram/ntfy when customer is chatting directly with the shop
    const lastAlert = telegramLastSentMap.get(conversation.id) || 0;
    if (Date.now() - lastAlert >= TELEGRAM_COOLDOWN_MS) {
      telegramLastSentMap.set(conversation.id, Date.now());
      prisma.siteSetting
        .findUnique({ where: { id: "default" } })
        .then((setting) =>
          sendChatNotification(
            {
              customerName: conversation.customerName,
              customerPhone: conversation.customerPhone,
              laptopTitle: conversation.laptopTitle,
              messageText: wantsDirectShop
                ? `[Yêu cầu gặp Shop trực tiếp] ${previewText}`
                : previewText,
            },
            setting
          )
        )
        .catch(() => undefined);
    }
  } else if (data.content && !data.imageUrl) {
    // AI auto-reply in background when chatMode === "AI"
    const convSnapshot = {
      id: conversation.id,
      laptopTitle: conversation.laptopTitle,
    };
    void (async () => {
      try {
        const aiText = await generateShopAiReply({
          conversationId: convSnapshot.id,
          customerMessage: data.content,
          laptopTitle: convSnapshot.laptopTitle,
        });
        // Re-check chatMode in case customer/admin switched to HUMAN while AI was thinking
        const fresh = await prisma.chatConversation.findUnique({
          where: { id: convSnapshot.id },
          select: { chatMode: true },
        });
        if (!fresh || fresh.chatMode !== "AI") return;

        const aiMsg = await prisma.chatMessage.create({
          data: {
            conversationId: convSnapshot.id,
            senderRole: "AI",
            senderName: `Trợ lý AI • ${activeStoreName}`,
            content: aiText,
          },
        });
        await prisma.chatConversation.update({
          where: { id: convSnapshot.id },
          data: {
            lastMessageText: `AI: ${aiText}`.slice(0, 160),
            lastMessageAt: new Date(),
          },
        });
        emitConversationMessage({
          id: aiMsg.id,
          conversationId: aiMsg.conversationId,
          senderRole: aiMsg.senderRole,
          senderName: aiMsg.senderName,
          content: aiMsg.content,
          imageUrl: aiMsg.imageUrl,
          createdAt: aiMsg.createdAt.toISOString(),
        });
        emitAdminChatEvent({
          conversationId: convSnapshot.id,
          type: "reply",
          lastMessageText: `AI: ${aiText}`.slice(0, 160),
          chatMode: "AI",
        });
      } catch {
        // ignore background AI failure
      }
    })();
  }

  return NextResponse.json(
    {
      conversation: {
        id: conversation.id,
        visitorToken: conversation.visitorToken,
        customerName: conversation.customerName,
        customerPhone: conversation.customerPhone,
        laptopTitle: conversation.laptopTitle,
        laptopSlug: conversation.laptopSlug,
        chatMode: conversation.chatMode,
      },
      message: msg,
    },
    { status: 201 }
  );
}

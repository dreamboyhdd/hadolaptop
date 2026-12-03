import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAdminSession, getCustomerSession } from "@/lib/auth";
import {
  chatBus,
  type AdminChatEventPayload,
  type ChatMessagePayload,
} from "@/lib/chat-bus";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const mode = searchParams.get("mode");
  const conversationId = searchParams.get("conversationId")?.trim();
  const visitorToken = searchParams.get("visitorToken")?.trim();

  if (mode === "admin") {
    const admin = await getAdminSession();
    if (!admin) {
      return new Response("Unauthorized", { status: 401 });
    }
  } else {
    if (!conversationId) {
      return new Response("Bad Request", { status: 400 });
    }
    const customer = await getCustomerSession();
    const conv = await prisma.chatConversation.findFirst({
      where: customer
        ? { id: conversationId, customerUserId: customer.sub }
        : {
            id: conversationId,
            visitorToken: visitorToken || "__none__",
            customerUserId: null,
          },
      select: { id: true },
    });
    if (!conv) {
      return new Response("Not Found", { status: 404 });
    }
  }

  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    start(controller) {
      let closed = false;

      const sendEvent = (event: string, data: unknown) => {
        if (closed) return;
        try {
          controller.enqueue(
            encoder.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`)
          );
        } catch {
          closed = true;
        }
      };

      const sendPing = () => {
        if (closed) return;
        try {
          controller.enqueue(encoder.encode(`: ping\n\n`));
        } catch {
          closed = true;
        }
      };

      sendEvent("connected", { ok: true, mode: mode || "customer" });

      const heartbeat = setInterval(sendPing, 15000);

      const onAdminEvent = (payload: AdminChatEventPayload) => {
        sendEvent("admin_update", payload);
      };

      const onMessageEvent = (payload: ChatMessagePayload) => {
        sendEvent("message", payload);
      };

      if (mode === "admin") {
        chatBus.on("admin:chat", onAdminEvent);
      } else if (conversationId) {
        chatBus.on(`chat:${conversationId}`, onMessageEvent);
      }

      const cleanup = () => {
        if (closed) return;
        closed = true;
        clearInterval(heartbeat);
        if (mode === "admin") {
          chatBus.off("admin:chat", onAdminEvent);
        } else if (conversationId) {
          chatBus.off(`chat:${conversationId}`, onMessageEvent);
        }
        try {
          controller.close();
        } catch {
          // ignore already closed
        }
      };

      req.signal.addEventListener("abort", cleanup);
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
}

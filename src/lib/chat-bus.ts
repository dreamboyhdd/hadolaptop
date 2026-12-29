import { EventEmitter } from "events";
import crypto from "crypto";
import { getRedisClient, getRedisSubscriber, isRedisConfigured } from "./redis";

export interface ChatMessagePayload {
  id: string;
  conversationId: string;
  senderRole: string;
  senderName: string;
  content: string;
  imageUrl?: string;
  createdAt: string;
}

export interface AdminChatEventPayload {
  conversationId: string;
  type: "new_message" | "read" | "reply" | "handoff" | "mode_change";
  unreadAdmin?: number;
  lastMessageText?: string;
  customerName?: string;
  chatMode?: string;
}

class ChatEventBus extends EventEmitter {}

const CHANNEL_MSG = "hadolaptop:chat:msg";
const CHANNEL_ADMIN = "hadolaptop:chat:admin";
const WORKER_ID = crypto.randomUUID();

const globalForChat = globalThis as unknown as {
  chatBus?: ChatEventBus;
  chatRedisBridged?: boolean;
};

export const chatBus = globalForChat.chatBus ?? new ChatEventBus();
chatBus.setMaxListeners(200);

if (process.env.NODE_ENV !== "production") {
  globalForChat.chatBus = chatBus;
}

/**
 * Connects local EventEmitter to Redis Pub/Sub so multi-worker PM2 instances share realtime chat.
 * No-op when REDIS_URL is not configured.
 */
export async function initRedisChatBridge(): Promise<void> {
  if (globalForChat.chatRedisBridged || !isRedisConfigured()) return;
  const sub = await getRedisSubscriber();
  if (!sub) return;
  globalForChat.chatRedisBridged = true;

  await sub.subscribe(CHANNEL_MSG, CHANNEL_ADMIN).catch(() => undefined);
  sub.on("message", (channel, raw) => {
    try {
      const parsed = JSON.parse(raw) as { workerId?: string; payload?: unknown };
      if (parsed.workerId === WORKER_ID) return;
      if (channel === CHANNEL_MSG && parsed.payload) {
        const msg = parsed.payload as ChatMessagePayload;
        chatBus.emit(`chat:${msg.conversationId}`, msg);
      } else if (channel === CHANNEL_ADMIN && parsed.payload) {
        const evt = parsed.payload as AdminChatEventPayload;
        chatBus.emit("admin:chat", evt);
      }
    } catch {
      // ignore malformed pubsub messages
    }
  });
}

export function emitConversationMessage(msg: ChatMessagePayload) {
  chatBus.emit(`chat:${msg.conversationId}`, msg);
  if (isRedisConfigured()) {
    void getRedisClient().then((redis) =>
      redis
        ?.publish(CHANNEL_MSG, JSON.stringify({ workerId: WORKER_ID, payload: msg }))
        .catch(() => undefined)
    );
  }
}

export function emitAdminChatEvent(evt: AdminChatEventPayload) {
  chatBus.emit("admin:chat", evt);
  if (isRedisConfigured()) {
    void getRedisClient().then((redis) =>
      redis
        ?.publish(CHANNEL_ADMIN, JSON.stringify({ workerId: WORKER_ID, payload: evt }))
        .catch(() => undefined)
    );
  }
}

import { EventEmitter } from "events";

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

const globalForChat = globalThis as unknown as {
  chatBus?: ChatEventBus;
};

export const chatBus = globalForChat.chatBus ?? new ChatEventBus();
chatBus.setMaxListeners(200);

if (process.env.NODE_ENV !== "production") {
  globalForChat.chatBus = chatBus;
}

export function emitConversationMessage(msg: ChatMessagePayload) {
  chatBus.emit(`chat:${msg.conversationId}`, msg);
}

export function emitAdminChatEvent(evt: AdminChatEventPayload) {
  chatBus.emit("admin:chat", evt);
}

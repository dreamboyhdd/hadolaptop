"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  Bot,
  Headset,
  ImagePlus,
  Loader2,
  MessageCircle,
  Phone,
  RefreshCw,
  Send,
  Trash2,
  User,
} from "lucide-react";
import { toast } from "sonner";
import { formatDateTimeVi } from "@/lib/format";
import { ChatImageBubble } from "../ChatImageBubble";
import { useStore } from "../StoreProvider";
import { DeleteConfirmModal } from "./DeleteConfirmModal";

export interface AdminChatConversation {
  id: string;
  visitorToken: string;
  customerName: string;
  customerPhone: string;
  laptopTitle: string;
  laptopSlug: string;
  status: string;
  chatMode?: string;
  unreadAdmin: number;
  lastMessageText: string;
  lastMessageAt: string;
}

export interface AdminChatMessage {
  id: string;
  conversationId: string;
  senderRole: string;
  senderName: string;
  content: string;
  imageUrl?: string;
  createdAt: string;
}

interface AdminLiveChatPanelProps {
  onUnreadCountChange?: (count: number) => void;
}

export function AdminLiveChatPanel({
  onUnreadCountChange,
}: AdminLiveChatPanelProps) {
  const { brand } = useStore();
  const [conversations, setConversations] = useState<AdminChatConversation[]>(
    []
  );
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [messages, setMessages] = useState<AdminChatMessage[]>([]);
  const [loadingList, setLoadingList] = useState(true);
  const [loadingThread, setLoadingThread] = useState(false);
  const [replyText, setReplyText] = useState("");
  const [sending, setSending] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [sseConnected, setSseConnected] = useState(false);
  const [deleteConvTarget, setDeleteConvTarget] =
    useState<AdminChatConversation | null>(null);
  const [deletingConv, setDeletingConv] = useState(false);

  const selectedIdRef = useRef<string | null>(null);
  selectedIdRef.current = selectedId;
  const endRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const loadConversations = useCallback(
    async (silent = false) => {
      if (!silent) setLoadingList(true);
      try {
        const res = await fetch("/api/admin/chat", { cache: "no-store" });
        if (!res.ok) return;
        const data = await res.json();
        const list: AdminChatConversation[] = Array.isArray(data.conversations)
          ? data.conversations
          : [];
        setConversations(list);
        if (typeof data.totalUnread === "number") {
          onUnreadCountChange?.(data.totalUnread);
        }
        if (!selectedIdRef.current && list.length > 0) {
          setSelectedId(list[0].id);
        }
      } catch {
        // ignore
      } finally {
        if (!silent) setLoadingList(false);
      }
    },
    [onUnreadCountChange]
  );

  const loadThread = useCallback(
    async (convId: string, silent = false) => {
      if (!silent) setLoadingThread(true);
      try {
        const res = await fetch(`/api/admin/chat/${encodeURIComponent(convId)}`, {
          cache: "no-store",
        });
        if (!res.ok) return;
        const data = await res.json();
        if (Array.isArray(data.messages)) {
          setMessages(data.messages);
        }
        setConversations((prev) => {
          const next = prev.map((c) =>
            c.id === convId ? { ...c, unreadAdmin: 0 } : c
          );
          const totalUnread = next.reduce(
            (sum, c) => sum + (c.unreadAdmin || 0),
            0
          );
          onUnreadCountChange?.(totalUnread);
          return next;
        });
      } catch {
        // ignore
      } finally {
        if (!silent) setLoadingThread(false);
      }
    },
    [onUnreadCountChange]
  );

  useEffect(() => {
    loadConversations(false);
  }, [loadConversations]);

  useEffect(() => {
    if (selectedId) {
      loadThread(selectedId, false);
    } else {
      setMessages([]);
    }
  }, [selectedId, loadThread]);

  useEffect(() => {
    let es: EventSource | null = null;
    try {
      es = new EventSource("/api/chat/stream?mode=admin");
      es.addEventListener("connected", () => setSseConnected(true));
      es.addEventListener("admin_update", (evt) => {
        loadConversations(true);
        try {
          const payload = JSON.parse((evt as MessageEvent).data) as {
            conversationId?: string;
            type?: string;
          };
          if (
            payload.conversationId &&
            payload.conversationId === selectedIdRef.current
          ) {
            loadThread(payload.conversationId, true);
          }
        } catch {
          // ignore
        }
      });
      es.onerror = () => setSseConnected(false);
    } catch {
      setSseConnected(false);
    }

    const poll = setInterval(() => {
      loadConversations(true);
      if (selectedIdRef.current) {
        loadThread(selectedIdRef.current, true);
      }
    }, 5000);

    return () => {
      if (es) es.close();
      clearInterval(poll);
    };
  }, [loadConversations, loadThread]);

  useEffect(() => {
    setTimeout(() => {
      endRef.current?.scrollIntoView({ behavior: "smooth" });
    }, 50);
  }, [messages.length, selectedId]);

  const activeConv =
    conversations.find((c) => c.id === selectedId) || null;

  const handleSendReply = async (customText?: string, imageUrl?: string) => {
    if (!activeConv) return;
    const content = (customText ?? replyText).trim();
    const img = (imageUrl || "").trim();
    if (!content && !img) return;

    setSending(true);
    try {
      const res = await fetch(
        `/api/admin/chat/${encodeURIComponent(activeConv.id)}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ content, imageUrl: img }),
        }
      );
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Gửi phản hồi thất bại");
        return;
      }
      if (data.message) {
        setMessages((prev) =>
          prev.some((m) => m.id === data.message.id)
            ? prev
            : [...prev, data.message]
        );
      }
      if (!customText && !img) setReplyText("");
      loadConversations(true);
    } catch {
      toast.error("Lỗi kết nối khi gửi phản hồi.");
    } finally {
      setSending(false);
    }
  };

  const handlePickImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file || !activeConv) return;

    setUploadingImage(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch("/api/chat/upload", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Không tải được ảnh lên.");
        return;
      }
      if (data.url) {
        await handleSendReply(replyText.trim(), data.url);
        setReplyText("");
      }
    } catch {
      toast.error("Lỗi kết nối khi tải ảnh.");
    } finally {
      setUploadingImage(false);
    }
  };

  const handleToggleChatMode = async (conv: AdminChatConversation) => {
    const nextMode = conv.chatMode === "AI" ? "HUMAN" : "AI";
    try {
      const res = await fetch(`/api/admin/chat/${encodeURIComponent(conv.id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ chatMode: nextMode }),
      });
      if (!res.ok) {
        toast.error("Không thể đổi chế độ chat.");
        return;
      }
      setConversations((prev) =>
        prev.map((c) => (c.id === conv.id ? { ...c, chatMode: nextMode } : c))
      );
      toast.success(
        nextMode === "HUMAN"
          ? "Đã tắt AI — Shop tiếp nhận trả lời trực tiếp."
          : "Đã bật lại Trợ lý AI tự động."
      );
    } catch {
      toast.error("Lỗi kết nối khi đổi chế độ chat.");
    }
  };

  const handleDeleteConversation = (conv: AdminChatConversation) => {
    setDeleteConvTarget(conv);
  };

  const confirmDeleteConversation = async () => {
    if (!deleteConvTarget) return;
    const id = deleteConvTarget.id;
    setDeletingConv(true);
    try {
      const res = await fetch(`/api/admin/chat/${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      if (res.ok) {
        setConversations((prev) => prev.filter((c) => c.id !== id));
        if (selectedId === id) {
          setSelectedId(null);
          setMessages([]);
        }
        toast.success("Đã xóa hội thoại.");
        setDeleteConvTarget(null);
      } else {
        toast.error("Không thể xóa hội thoại.");
      }
    } catch {
      toast.error("Lỗi kết nối khi xóa hội thoại.");
    } finally {
      setDeletingConv(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs text-[var(--muted)]">
          <span
            className={`inline-block h-2.5 w-2.5 rounded-full ${
              sseConnected ? "bg-emerald-400" : "bg-[var(--amber)]"
            }`}
          />
          <span>
            {sseConnected
              ? "Đang kết nối SSE Realtime với khách hàng"
              : "Đang đồng bộ tin nhắn tự động"}
          </span>
        </div>

        <button
          type="button"
          onClick={() => loadConversations(false)}
          className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface-2)] px-3 py-1.5 text-xs font-semibold text-[var(--cyan)] hover:border-cyan-400"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Làm mới
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 lg:h-[640px]">
        {/* Left: Conversations List */}
        <div className="lg:col-span-4 hud-frame flex flex-col overflow-hidden max-h-56 lg:max-h-none lg:h-full">
          <div className="border-b border-[var(--border)] bg-[var(--surface-2)]/70 px-4 py-3 font-hud text-xs font-bold uppercase tracking-wider text-[var(--text)]">
            Hội thoại khách hàng ({conversations.length})
          </div>

          <div className="flex-1 overflow-y-auto divide-y divide-[var(--border)]/60">
            {loadingList ? (
              <div className="flex h-40 items-center justify-center">
                <Loader2 className="h-5 w-5 animate-spin text-[var(--cyan)]" />
              </div>
            ) : conversations.length === 0 ? (
              <div className="p-6 text-center text-xs text-[var(--muted)]">
                Chưa có tin nhắn chat nào từ khách hàng.
              </div>
            ) : (
              conversations.map((conv) => {
                const isSelected = conv.id === selectedId;
                return (
                  <button
                    key={conv.id}
                    type="button"
                    onClick={() => setSelectedId(conv.id)}
                    className={`w-full px-4 py-3 text-left transition-colors ${
                      isSelected
                        ? "bg-cyan-500/15 border-l-2 border-l-cyan-400"
                        : "hover:bg-[var(--surface-2)]/60"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-hud text-xs font-bold text-[var(--text)] truncate">
                        {conv.customerName || "Khách hàng"}
                      </span>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <span
                          className={`rounded px-1.5 py-0.5 text-[9px] font-bold uppercase ${
                            conv.chatMode === "HUMAN"
                              ? "bg-[var(--teal)]/20 text-[var(--teal)]"
                              : "bg-purple-500/20 text-purple-300"
                          }`}
                        >
                          {conv.chatMode === "HUMAN" ? "Shop" : "AI"}
                        </span>
                        {conv.unreadAdmin > 0 && (
                          <span className="flex h-5 min-w-[20px] items-center justify-center rounded-full bg-[var(--amber)] px-1.5 text-[10px] font-extrabold text-slate-950">
                            {conv.unreadAdmin}
                          </span>
                        )}
                      </div>
                    </div>
                    {conv.customerPhone && (
                      <p className="mt-0.5 text-[11px] text-[var(--cyan)]">
                        {conv.customerPhone}
                      </p>
                    )}
                    {conv.laptopTitle && (
                      <p className="mt-0.5 text-[10px] text-[var(--amber)] truncate">
                        Hỏi: {conv.laptopTitle}
                      </p>
                    )}
                    <p className="mt-1 text-xs text-[var(--muted)] line-clamp-1">
                      {conv.lastMessageText}
                    </p>
                    <p className="mt-1 text-[10px] text-[var(--muted)]/80">
                      {formatDateTimeVi(conv.lastMessageAt)}
                    </p>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Right: Active Thread */}
        <div className="lg:col-span-8 hud-frame flex flex-col overflow-hidden h-[70dvh] min-h-[420px] lg:h-full">
          {!activeConv ? (
            <div className="flex flex-1 flex-col items-center justify-center p-6 text-center text-xs text-[var(--muted)] space-y-2">
              <MessageCircle className="h-8 w-8 text-[var(--cyan)]/60" />
              <p>Chọn một hội thoại bên trái để xem và trả lời khách hàng.</p>
            </div>
          ) : (
            <>
              {/* Thread Header */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border)] bg-[var(--surface-2)]/70 px-4 py-3">
                <div className="space-y-0.5 min-w-0">
                  <div className="flex items-center gap-2">
                    <User className="h-4 w-4 text-[var(--cyan)]" />
                    <span className="font-hud text-sm font-bold text-[var(--text)]">
                      {activeConv.customerName}
                    </span>
                    {activeConv.customerPhone && (
                      <a
                        href={`tel:${activeConv.customerPhone}`}
                        className="inline-flex items-center gap-1 rounded-full border border-[var(--teal)]/40 bg-[var(--teal)]/15 px-2 py-0.5 text-[11px] font-semibold text-[var(--teal)]"
                      >
                        <Phone className="h-3 w-3" />
                        {activeConv.customerPhone}
                      </a>
                    )}
                  </div>
                  {activeConv.laptopTitle && (
                    <p className="text-xs text-[var(--amber)] truncate">
                      Đang quan tâm: {activeConv.laptopTitle}
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleToggleChatMode(activeConv)}
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                      activeConv.chatMode === "HUMAN"
                        ? "border-purple-400/50 bg-purple-500/15 text-purple-300 hover:bg-purple-500/25"
                        : "border-[var(--teal)]/50 bg-[var(--teal)]/15 text-[var(--teal)] hover:bg-[var(--teal)]/25"
                    }`}
                  >
                    {activeConv.chatMode === "HUMAN" ? (
                      <>
                        <Bot className="h-3.5 w-3.5" />
                        Bật lại AI
                      </>
                    ) : (
                      <>
                        <Headset className="h-3.5 w-3.5" />
                        Nhận chat trực tiếp
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteConversation(activeConv)}
                    className="inline-flex items-center gap-1 rounded-lg border border-red-500/40 bg-red-500/10 px-2.5 py-1.5 text-xs text-red-400 hover:bg-red-500/20"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Xóa
                  </button>
                </div>
              </div>

              {/* Messages */}
              <div className="flex-1 overflow-y-auto p-4 space-y-3">
                {loadingThread ? (
                  <div className="flex h-full items-center justify-center">
                    <Loader2 className="h-5 w-5 animate-spin text-[var(--cyan)]" />
                  </div>
                ) : (
                  messages.map((msg) => {
                    if (msg.senderRole === "SYSTEM") {
                      return (
                        <div key={msg.id} className="flex justify-center py-1">
                          <span className="rounded-full border border-[var(--teal)]/40 bg-[var(--teal)]/10 px-3 py-1 text-[10px] text-[var(--teal)]">
                            {msg.content}
                          </span>
                        </div>
                      );
                    }
                    const isAdmin = msg.senderRole === "ADMIN";
                    const isAi = msg.senderRole === "AI";
                    const isRight = isAdmin || isAi;
                    return (
                      <div
                        key={msg.id}
                        className={`flex flex-col gap-1 ${
                          isRight ? "items-end" : "items-start"
                        }`}
                      >
                        {msg.imageUrl && <ChatImageBubble src={msg.imageUrl} />}
                        {msg.content && (
                          <div
                            className={`max-w-[78%] rounded-2xl px-3.5 py-2 text-xs leading-relaxed ${
                              isAdmin
                                ? "rounded-br-sm bg-cyan-500 text-slate-950 font-medium"
                                : isAi
                                ? "rounded-br-sm border border-purple-400/45 bg-purple-500/15 text-[var(--text)]"
                                : "rounded-bl-sm border border-[var(--border)] bg-[var(--surface-2)] text-[var(--text)]"
                            }`}
                          >
                            <p className="whitespace-pre-wrap break-words">
                              {msg.content}
                            </p>
                          </div>
                        )}
                        <span className="px-1 text-[10px] text-[var(--muted)]">
                          {isAdmin
                            ? "Shop"
                            : isAi
                            ? "Trợ lý AI"
                            : activeConv.customerName}{" "}
                          • {formatDateTimeVi(msg.createdAt)}
                        </span>
                      </div>
                    );
                  })
                )}
                <div ref={endRef} />
              </div>

              {/* Quick replies + Composer */}
              <div className="border-t border-[var(--border)] bg-[var(--surface-2)]/40 p-2.5 sm:p-3 space-y-2">
                <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 lg:flex-wrap lg:overflow-visible">
                  {[
                    "Chào bạn, mẫu này hiện đang còn hàng sẵn tại shop ạ!",
                    `Bạn có thể ghé ${brand.address} để test máy trực tiếp nhé.`,
                    "Shop hỗ trợ nâng cấp RAM/SSD giá ưu đãi và bảo hành 12 tháng ạ.",
                  ].map((tpl) => (
                    <button
                      key={tpl}
                      type="button"
                      onClick={() => handleSendReply(tpl)}
                      className="shrink-0 whitespace-nowrap lg:whitespace-normal lg:shrink rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1 text-[11px] text-[var(--muted)] hover:border-cyan-400 hover:text-[var(--cyan)] transition-colors"
                    >
                      {tpl}
                    </button>
                  ))}
                </div>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleSendReply();
                  }}
                  className="flex items-center gap-2"
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/gif"
                    className="hidden"
                    onChange={handlePickImage}
                  />
                  <button
                    type="button"
                    disabled={uploadingImage || sending}
                    onClick={() => fileInputRef.current?.click()}
                    title="Gửi hình ảnh cho khách"
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--surface)] text-[var(--cyan)] hover:border-cyan-400 disabled:opacity-50"
                  >
                    {uploadingImage ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <ImagePlus className="h-4 w-4" />
                    )}
                  </button>
                  <input
                    type="text"
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    placeholder="Nhập tin nhắn trả lời khách hàng..."
                    className="flex-1 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2.5 text-xs text-[var(--text)] outline-none focus:border-cyan-400"
                  />
                  <button
                    type="submit"
                    disabled={sending || uploadingImage || !replyText.trim()}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--amber)] px-4 py-2.5 text-xs font-extrabold text-slate-950 hover:brightness-110 disabled:opacity-50"
                  >
                    {sending ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Send className="h-4 w-4" />
                    )}
                    Gửi trả lời
                  </button>
                </form>
              </div>
            </>
          )}
        </div>
      </div>

      <DeleteConfirmModal
        open={Boolean(deleteConvTarget)}
        title="Xác nhận xóa hội thoại chat"
        description={`Bạn có chắc muốn xóa toàn bộ lịch sử chat với "${
          deleteConvTarget?.customerName || "khách hàng này"
        }"?`}
        loading={deletingConv}
        onCancel={() => setDeleteConvTarget(null)}
        onConfirm={confirmDeleteConversation}
      />
    </div>
  );
}

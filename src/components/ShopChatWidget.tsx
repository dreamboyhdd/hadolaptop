"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowUp,
  Bot,
  Headset,
  ImagePlus,
  Loader2,
  MessageCircle,
  Minus,
  Phone,
  RotateCcw,
  Send,
  Sparkles,
  User,
} from "lucide-react";
import { toast } from "sonner";
import { useStore } from "./StoreProvider";
import { formatDateTimeVi } from "@/lib/format";
import { playNotificationChime } from "@/lib/sound";
import { ChatImageBubble } from "./ChatImageBubble";

interface ChatMessageItem {
  id: string;
  conversationId: string;
  senderRole: string;
  senderName: string;
  content: string;
  imageUrl?: string;
  createdAt: string;
}

const VISITOR_TOKEN_KEY = "tb_chat_visitor_token";
const VISITOR_PROFILE_KEY = "tb_chat_visitor_profile";

function generateVisitorToken(): string {
  return typeof crypto !== "undefined" && crypto.randomUUID
    ? crypto.randomUUID()
    : `v_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

function getOrCreateVisitorToken(): string {
  try {
    const existing = localStorage.getItem(VISITOR_TOKEN_KEY);
    if (existing && existing.length >= 8) return existing;
    const generated = generateVisitorToken();
    localStorage.setItem(VISITOR_TOKEN_KEY, generated);
    return generated;
  } catch {
    return generateVisitorToken();
  }
}

export function ShopChatWidget() {
  const pathname = usePathname();
  const { user, authLoading, brand } = useStore();

  const [open, setOpen] = useState(false);
  const [visitorToken, setVisitorToken] = useState("");
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessageItem[]>([]);
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [liveConnected, setLiveConnected] = useState(false);
  const [hasNewReply, setHasNewReply] = useState(false);
  const [chatMode, setChatMode] = useState<"AI" | "HUMAN">("AI");
  const [switchingMode, setSwitchingMode] = useState(false);
  const [showBackToTop, setShowBackToTop] = useState(false);

  const listEndRef = useRef<HTMLDivElement | null>(null);
  const prevUserIdRef = useRef<string | null | undefined>(undefined);
  const seenIdsRef = useRef<Set<string>>(new Set());
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const hiddenRoute =
    pathname?.startsWith("/admin") ||
    pathname?.startsWith("/tai-khoan/dang-nhap") ||
    pathname?.startsWith("/tai-khoan/dang-ky");

  const isProductDetailRoute = Boolean(
    pathname && pathname.startsWith("/laptop/") && pathname !== "/laptop"
  );

  useEffect(() => {
    const onScroll = () => {
      setShowBackToTop(window.scrollY > 240);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const handleOpenChat = (event: Event) => {
      const customEvent = event as CustomEvent<{ draft?: string }>;
      setOpen(true);
      setHasNewReply(false);
      if (customEvent.detail?.draft) {
        setDraft(customEvent.detail.draft);
      }
    };
    window.addEventListener("tb-open-chat", handleOpenChat);
    return () => window.removeEventListener("tb-open-chat", handleOpenChat);
  }, []);

  useEffect(() => {
    const token = getOrCreateVisitorToken();
    setVisitorToken(token);
    try {
      const raw = localStorage.getItem(VISITOR_PROFILE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as { name?: string; phone?: string };
        if (parsed.name) setCustomerName(parsed.name);
        if (parsed.phone) setCustomerPhone(parsed.phone);
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  // Multi-user session isolation: reset UI & rotate visitor token on Logout or Switch User
  useEffect(() => {
    if (authLoading) return;
    const currentUserId = user?.id ?? null;

    if (prevUserIdRef.current === undefined) {
      prevUserIdRef.current = currentUserId;
      if (user) {
        setCustomerName(user.name || "");
        setCustomerPhone(user.phone || "");
      }
      return;
    }

    if (prevUserIdRef.current !== currentUserId) {
      const wasLoggedIn = Boolean(prevUserIdRef.current);
      prevUserIdRef.current = currentUserId;

      if (wasLoggedIn) {
        // Only reset & rotate token when logging out (user -> null) or switching accounts (userA -> userB)
        setConversationId(null);
        setMessages([]);
        seenIdsRef.current.clear();
        setDraft("");
        setHasNewReply(false);
        setLiveConnected(false);
        setChatMode("AI");

        const nextToken = generateVisitorToken();
        setVisitorToken(nextToken);
        try {
          localStorage.setItem(VISITOR_TOKEN_KEY, nextToken);
          localStorage.removeItem(VISITOR_PROFILE_KEY);
        } catch {
          // ignore
        }
      }

      if (user) {
        setCustomerName(user.name || "");
        setCustomerPhone(user.phone || "");
      } else if (wasLoggedIn) {
        setCustomerName("");
        setCustomerPhone("");
      }
    }
  }, [authLoading, user]);

  const appendMessageUnique = useCallback((msg: ChatMessageItem) => {
    if (seenIdsRef.current.has(msg.id)) return false;
    seenIdsRef.current.add(msg.id);
    setMessages((prev) => {
      if (prev.some((m) => m.id === msg.id)) return prev;
      return [...prev, msg];
    });
    return true;
  }, []);

  const fetchConversation = useCallback(
    async (silent = false) => {
      if (authLoading || !visitorToken) return;
      if (!silent) setLoadingHistory(true);
      try {
        const res = await fetch(
          `/api/chat?visitorToken=${encodeURIComponent(visitorToken)}`,
          { cache: "no-store" }
        );
        if (!res.ok) return;
        const data = await res.json();
        if (data.conversation?.id) {
          setConversationId(data.conversation.id);
          if (
            data.conversation.visitorToken &&
            data.conversation.visitorToken !== visitorToken
          ) {
            setVisitorToken(data.conversation.visitorToken);
            try {
              localStorage.setItem(
                VISITOR_TOKEN_KEY,
                data.conversation.visitorToken
              );
            } catch {
              // ignore
            }
          }
          if (data.conversation.customerName) {
            setCustomerName((prev) => prev || data.conversation.customerName);
          }
          if (data.conversation.customerPhone) {
            setCustomerPhone((prev) => prev || data.conversation.customerPhone);
          }
          if (data.conversation.chatMode === "HUMAN" || data.conversation.chatMode === "AI") {
            setChatMode(data.conversation.chatMode);
          }
          if (Array.isArray(data.messages)) {
            seenIdsRef.current = new Set(
              data.messages.map((m: ChatMessageItem) => m.id)
            );
            setMessages(data.messages);
          }
        } else if (!silent) {
          setConversationId(null);
          seenIdsRef.current.clear();
          setMessages([]);
        }
      } catch {
        // ignore network errors
      } finally {
        if (!silent) setLoadingHistory(false);
      }
    },
    [authLoading, visitorToken]
  );

  // Load history after authLoading resolves or visitorToken/user changes
  useEffect(() => {
    if (hiddenRoute || authLoading || !visitorToken) return;
    fetchConversation(false);
  }, [hiddenRoute, authLoading, visitorToken, user?.id, fetchConversation]);

  // SSE realtime subscription + smart polling fallback while open
  useEffect(() => {
    if (hiddenRoute || authLoading || !conversationId || !visitorToken) return;

    let es: EventSource | null = null;
    try {
      es = new EventSource(
        `/api/chat/stream?conversationId=${encodeURIComponent(
          conversationId
        )}&visitorToken=${encodeURIComponent(visitorToken)}`
      );
      es.addEventListener("connected", () => setLiveConnected(true));
      es.addEventListener("message", (evt) => {
        try {
          const msg = JSON.parse((evt as MessageEvent).data) as ChatMessageItem;
          const isNew = appendMessageUnique(msg);
          if (isNew && msg.senderRole === "SYSTEM" && msg.content.includes("tạm dừng")) {
            setChatMode("HUMAN");
          }
          if (isNew && (msg.senderRole === "ADMIN" || msg.senderRole === "AI")) {
            playNotificationChime();
            if (!open && msg.senderRole === "ADMIN") {
              setHasNewReply(true);
              toast.info("Shop vừa phản hồi tin nhắn của bạn", {
                description: msg.content || "Shop đã gửi một hình ảnh",
              });
            }
          }
        } catch {
          // ignore parse errors
        }
      });
      es.onerror = () => {
        setLiveConnected(false);
      };
    } catch {
      setLiveConnected(false);
    }

    const pollTimer = setInterval(() => {
      if (open) {
        fetchConversation(true);
      }
    }, 4000);

    return () => {
      if (es) es.close();
      clearInterval(pollTimer);
    };
  }, [
    hiddenRoute,
    authLoading,
    conversationId,
    visitorToken,
    open,
    appendMessageUnique,
    fetchConversation,
  ]);

  useEffect(() => {
    if (open) {
      setHasNewReply(false);
      setTimeout(() => {
        listEndRef.current?.scrollIntoView({ behavior: "smooth" });
      }, 60);
    }
  }, [open, messages.length]);

  if (hiddenRoute) return null;

  const detectLaptopContext = () => {
    if (!pathname?.startsWith("/laptop/")) return { title: "", slug: "" };
    const slug = pathname.replace("/laptop/", "").split("/")[0] || "";
    const h1 =
      typeof document !== "undefined"
        ? document.querySelector("h1")?.textContent?.trim() || ""
        : "";
    return { title: h1, slug };
  };

  const handleResetGuestSession = () => {
    const fresh = generateVisitorToken();
    setConversationId(null);
    setMessages([]);
    setDraft("");
    setHasNewReply(false);
    setLiveConnected(false);
    setChatMode("AI");
    setCustomerName("");
    setCustomerPhone("");
    setVisitorToken(fresh);
    try {
      localStorage.setItem(VISITOR_TOKEN_KEY, fresh);
      localStorage.removeItem(VISITOR_PROFILE_KEY);
    } catch {
      // ignore
    }
    toast.info("Đã bắt đầu phiên chat mới.");
  };

  const handleSend = async (customText?: string, imageUrl?: string) => {
    const text = (customText ?? draft).trim();
    const img = (imageUrl || "").trim();
    if (!text && !img) return;

    const finalName = customerName.trim() || user?.name || "Khách hàng";
    if (!customerName.trim()) {
      setCustomerName(finalName);
    }

    if (!user) {
      try {
        localStorage.setItem(
          VISITOR_PROFILE_KEY,
          JSON.stringify({ name: finalName, phone: customerPhone.trim() })
        );
      } catch {
        // ignore
      }
    }

    const laptopCtx = detectLaptopContext();
    setSending(true);
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          visitorToken,
          customerName: finalName,
          customerPhone: customerPhone.trim(),
          laptopTitle: laptopCtx.title,
          laptopSlug: laptopCtx.slug,
          content: text,
          imageUrl: img,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Không gửi được tin nhắn.");
        return;
      }
      if (data.conversation?.id) {
        setConversationId(data.conversation.id);
        if (
          data.conversation.chatMode === "HUMAN" ||
          data.conversation.chatMode === "AI"
        ) {
          setChatMode(data.conversation.chatMode);
        }
        if (
          data.conversation.visitorToken &&
          data.conversation.visitorToken !== visitorToken
        ) {
          setVisitorToken(data.conversation.visitorToken);
          try {
            localStorage.setItem(
              VISITOR_TOKEN_KEY,
              data.conversation.visitorToken
            );
          } catch {
            // ignore
          }
        }
      }
      if (data.message) {
        appendMessageUnique(data.message);
      }
      if (!customText && !img) setDraft("");
    } catch {
      toast.error("Lỗi kết nối máy chủ khi gửi tin.");
    } finally {
      setSending(false);
    }
  };

  const handleRequestHumanShop = async () => {
    if (chatMode === "HUMAN" || switchingMode) return;
    setSwitchingMode(true);
    try {
      const laptopCtx = detectLaptopContext();
      const res = await fetch("/api/chat/handoff", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          visitorToken,
          customerName: customerName.trim() || user?.name || "Khách hàng",
          customerPhone: customerPhone.trim(),
          laptopTitle: laptopCtx.title,
          laptopSlug: laptopCtx.slug,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Không thể kết nối với shop.");
        return;
      }
      if (data.conversation?.id) {
        setConversationId(data.conversation.id);
      }
      setChatMode("HUMAN");
      if (data.message) {
        appendMessageUnique(data.message);
      }
      toast.success("Đã gửi thông báo tới Shop! Nhân viên sẽ phản hồi ngay.");
    } catch {
      toast.error("Lỗi kết nối máy chủ.");
    } finally {
      setSwitchingMode(false);
    }
  };

  const handlePickImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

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
        await handleSend(draft.trim(), data.url);
        setDraft("");
      }
    } catch {
      toast.error("Lỗi kết nối khi tải ảnh.");
    } finally {
      setUploadingImage(false);
    }
  };

  return (
    <div
      className={`fixed z-40 flex flex-col items-end gap-2.5 ${
        open
          ? "inset-x-2.5 bottom-[74px] sm:inset-x-auto sm:bottom-5 sm:right-0"
          : "hidden md:flex md:bottom-5 md:right-0"
      }`}
    >
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 16, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.96 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="liquid-glass-elevated hud-chamfer flex h-[min(450px,calc(100dvh-94px))] w-full max-w-full sm:mr-3 sm:h-[490px] sm:max-h-[78vh] sm:w-[385px] flex-col overflow-hidden"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b hairline-border bg-gradient-to-r from-cyan-500/15 via-indigo-500/12 to-amber-500/10 px-4 py-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-cyan-400/50 bg-cyan-500/15 text-[var(--cyan)]">
                  <MessageCircle className="h-4 w-4" />
                  <span
                    className={`absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full border border-[var(--surface)] ${
                      liveConnected ? "bg-emerald-400" : "bg-[var(--amber)]"
                    }`}
                  />
                </div>
                <div className="min-w-0">
                  <p className="font-hud text-xs font-extrabold uppercase tracking-wider text-[var(--text)] truncate">
                    {chatMode === "AI"
                      ? "Trợ lý AI & Hỗ trợ Shop"
                      : "Chat Trực Tiếp Với Shop"}
                  </p>
                  <p className="text-[11px] text-[var(--teal)] truncate">
                    {chatMode === "AI"
                      ? "AI trả lời ngay • Có thể chuyển gặp Shop"
                      : "Đang kết nối Shop • AI đã tạm dừng"}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1.5">
                {!user && messages.length > 0 && (
                  <button
                    type="button"
                    onClick={handleResetGuestSession}
                    title="Bắt đầu cuộc trò chuyện mới"
                    className="flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface-2)] text-[var(--muted)] hover:border-cyan-400 hover:text-[var(--cyan)]"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="Thu gọn khung chat"
                  title="Thu gọn khung chat"
                  className="flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface-2)] text-[var(--muted)] hover:text-[var(--text)]"
                >
                  <Minus className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Visitor Info Row */}
            <div className="grid grid-cols-2 gap-2 border-b hairline-border bg-[var(--surface-2)] px-3 py-2">
              <div className="flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--input-bg)] px-2 py-1">
                <User className="h-3.5 w-3.5 shrink-0 text-[var(--cyan)]" />
                <input
                  type="text"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Tên của bạn"
                  className="w-full bg-transparent text-base sm:text-[11px] font-medium text-[var(--text)] caret-[var(--cyan)] outline-none placeholder:text-[var(--muted)]"
                />
              </div>
              <div className="flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--input-bg)] px-2 py-1">
                <Phone className="h-3.5 w-3.5 shrink-0 text-[var(--amber)]" />
                <input
                  type="tel"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="SĐT / Zalo (tùy chọn)"
                  className="w-full bg-transparent text-base sm:text-[11px] font-medium text-[var(--text)] caret-[var(--cyan)] outline-none placeholder:text-[var(--muted)]"
                />
              </div>
            </div>

            {/* AI / Human Mode Banner */}
            <div className="flex items-center justify-between gap-2 border-b hairline-border bg-[var(--surface)] px-3 py-1.5 text-[11px]">
              {chatMode === "AI" ? (
                <>
                  <span className="inline-flex items-center gap-1 text-[var(--cyan)] font-medium">
                    <Bot className="h-3.5 w-3.5" />
                    Trợ lý AI đang trả lời tự động
                  </span>
                  <button
                    type="button"
                    disabled={switchingMode}
                    onClick={handleRequestHumanShop}
                    className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-amber-400/60 bg-amber-500/15 px-2.5 py-1 font-hud text-[10px] font-bold text-[var(--amber)] hover:bg-amber-400 hover:text-slate-950 transition-colors disabled:opacity-60"
                  >
                    <Headset className="h-3 w-3" />
                    {switchingMode ? "Đang nối..." : "Gặp nhân viên Shop"}
                  </button>
                </>
              ) : (
                <span className="inline-flex items-center gap-1.5 text-[var(--teal)] font-semibold">
                  <Headset className="h-3.5 w-3.5" />
                  Đang chat trực tiếp với nhân viên Shop (AI đã tắt)
                </span>
              )}
            </div>

            {/* Messages Area */}
            <div className="flex-1 overflow-y-auto p-3.5 space-y-3">
              {loadingHistory ? (
                <div className="flex h-full items-center justify-center">
                  <Loader2 className="h-5 w-5 animate-spin text-[var(--cyan)]" />
                </div>
              ) : messages.length === 0 ? (
                <div className="space-y-3 pt-2">
                  <div className="rounded-xl border border-cyan-400/30 bg-cyan-500/10 p-3 text-xs text-[var(--text)] leading-relaxed">
                    <div className="flex items-center gap-1.5 font-hud font-bold text-[var(--cyan)] mb-1">
                      <Sparkles className="h-3.5 w-3.5 text-[var(--amber)]" />
                      Xin chào! Shop hỗ trợ bạn ngay
                    </div>
                    Bạn cần kiểm tra tình trạng máy, gửi ảnh cấu hình hay tư vấn
                    chọn laptop theo tầm giá? Hãy nhắn ngay bên dưới nhé!
                  </div>

                  <div className="space-y-1.5">
                    <p className="font-hud text-[10px] uppercase tracking-wider text-[var(--muted)]">
                      Hỏi nhanh:
                    </p>
                    {[
                      "Máy này hiện còn hàng tại shop không?",
                      "Tư vấn giúp mình laptop tầm 10 - 15 triệu",
                      `Mình muốn qua xem máy trực tiếp tại ${brand.shortArea}`,
                    ].map((q) => (
                      <button
                        key={q}
                        type="button"
                        onClick={() => handleSend(q)}
                        className="liquid-glass-pill block w-full rounded-xl px-3 py-2 text-left text-xs text-[var(--text)]"
                      >
                        {q}
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                messages.map((msg) => {
                  if (msg.senderRole === "SYSTEM") {
                    return (
                      <div key={msg.id} className="flex justify-center py-1">
                        <span className="rounded-full border border-teal-400/40 bg-teal-500/10 px-3 py-1 text-center text-[10px] font-medium text-[var(--teal)]">
                          {msg.content}
                        </span>
                      </div>
                    );
                  }
                  const isCustomer = msg.senderRole === "CUSTOMER";
                  const isAi = msg.senderRole === "AI";
                  return (
                    <div
                      key={msg.id}
                      className={`flex flex-col gap-1 ${
                        isCustomer ? "items-end" : "items-start"
                      }`}
                    >
                      {!isCustomer && (
                        <span
                          className={`inline-flex items-center gap-1 px-1 font-hud text-[10px] font-bold ${
                            isAi ? "text-purple-300" : "text-[var(--cyan)]"
                          }`}
                        >
                          {isAi && <Bot className="h-3 w-3" />}
                          {msg.senderName ||
                            (isAi ? "Trợ lý AI" : `Shop ${brand.storeName}`)}
                        </span>
                      )}
                      {msg.imageUrl && <ChatImageBubble src={msg.imageUrl} />}
                      {msg.content && (
                        <div
                          className={`max-w-[84%] rounded-2xl px-3.5 py-2 text-xs leading-relaxed ${
                            isCustomer
                              ? "rounded-br-sm border border-amber-300/70 bg-gradient-to-br from-amber-300 via-amber-400 to-amber-500 text-slate-950 font-semibold shadow-[0_4px_14px_rgba(245,158,11,0.25)]"
                              : isAi
                              ? "rounded-bl-sm border border-purple-400/40 bg-gradient-to-br from-purple-500/20 to-indigo-500/12 backdrop-blur-md text-[var(--text)]"
                              : "liquid-glass rounded-bl-sm text-[var(--text)]"
                          }`}
                        >
                          <p className="whitespace-pre-wrap break-words">
                            {msg.content}
                          </p>
                        </div>
                      )}
                      <span className="px-1 text-[10px] text-[var(--muted)]">
                        {formatDateTimeVi(msg.createdAt)}
                      </span>
                    </div>
                  );
                })
              )}
              <div ref={listEndRef} />
            </div>

            {/* Quick Questions Strip + Composer */}
            <div className="border-t border-[var(--border)] bg-[var(--surface)]">
              <div className="flex items-center gap-1.5 overflow-x-auto px-2.5 pt-2 pb-1">
                {[
                  "Máy này còn hàng không ạ?",
                  "Tư vấn laptop Gaming 10 - 15tr",
                  "Chế độ bảo hành & bao test?",
                  "Có hỗ trợ thu cũ đổi mới không?",
                  `Địa chỉ shop ở ${brand.shortArea}?`,
                ].map((q) => (
                  <button
                    key={q}
                    type="button"
                    disabled={sending}
                    onClick={() => handleSend(q)}
                    className="shrink-0 whitespace-nowrap rounded-lg border border-[var(--border)] bg-[var(--surface-2)] px-2.5 py-1 text-[11px] text-[var(--muted)] hover:border-cyan-400 hover:text-[var(--cyan)] disabled:opacity-50 transition-colors"
                  >
                    {q}
                  </button>
                ))}
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleSend();
                }}
                className="flex items-center gap-1.5 p-2.5 pt-1.5"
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
                title="Gửi hình ảnh"
                aria-label="Gửi hình ảnh"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--surface-2)] text-[var(--cyan)] hover:border-cyan-400 disabled:opacity-50"
              >
                {uploadingImage ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <ImagePlus className="h-4 w-4" />
                )}
              </button>
              <input
                type="text"
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder="Nhập tin nhắn hoặc gửi ảnh..."
                className="flex-1 min-w-0 rounded-xl border border-[var(--cyan-border)] bg-[var(--input-bg)] px-3 py-2 text-base sm:text-xs font-medium text-[var(--text)] caret-[var(--cyan)] outline-none focus:border-[var(--cyan)] placeholder:text-[var(--muted)]"
              />
              <button
                type="submit"
                disabled={sending || uploadingImage || !draft.trim()}
                aria-label="Gửi tin nhắn"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--amber)] text-slate-950 shadow-md hover:brightness-110 disabled:opacity-50 transition-all"
              >
                {sending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Send className="h-4 w-4" />
                )}
              </button>
              </form>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Unified Flush-Right Floating Action Dock (Compact icon-only up to xl so 1280-1440px content never overlaps; labeled on 2xl+) */}
      {(() => {
        const phoneDigits = (brand.phone || "0817762211").replace(/\D/g, "");
        return (
          <div
            aria-label="Thanh thao tác nhanh"
            className="liquid-glass-elevated hidden md:flex flex-col items-center gap-0.5 2xl:gap-1 rounded-l-2xl rounded-r-none border border-r-0 border-[var(--cyan-border)] p-1 2xl:p-1.5 shadow-[-6px_10px_28px_rgba(2,6,18,0.45)]"
          >
            {showBackToTop && (
              <>
                <button
                  type="button"
                  onClick={() =>
                    window.scrollTo({ top: 0, behavior: "smooth" })
                  }
                  aria-label="Đưa trang lên đầu"
                  title="Lên đầu trang"
                  className="flex h-9 w-9 2xl:h-auto 2xl:w-[50px] flex-col items-center justify-center gap-0.5 rounded-xl 2xl:py-1.5 text-[var(--text)] hover:bg-cyan-500/15 hover:text-[var(--cyan)] transition-colors cursor-pointer"
                >
                  <ArrowUp className="h-4 w-4" />
                  <span className="hidden 2xl:inline font-hud text-[9.5px] font-bold uppercase tracking-tight">
                    Top
                  </span>
                </button>
                <div className="h-[1px] w-5 2xl:w-8 bg-[var(--border)]" />
              </>
            )}

            <a
              href={`https://zalo.me/${phoneDigits}`}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Nhắn Zalo với shop"
              title={`Chat Zalo (${brand.phone || "0817762211"})`}
              className="flex h-9 w-9 2xl:h-auto 2xl:w-[50px] flex-col items-center justify-center gap-0.5 rounded-xl 2xl:py-1.5 text-sky-400 hover:bg-sky-500/15 transition-colors"
            >
              <span className="flex h-4 w-4 items-center justify-center rounded-full bg-sky-500/20 border border-sky-400/60 font-hud text-[9.5px] font-black text-sky-400">
                Z
              </span>
              <span className="hidden 2xl:inline font-hud text-[9.5px] font-bold uppercase tracking-tight">
                Zalo
              </span>
            </a>

            {brand.facebookUrl?.trim() && (
              <a
                href={brand.facebookUrl.trim()}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Mở Facebook cửa hàng"
                title="Facebook cửa hàng"
                className="flex h-9 w-9 2xl:h-auto 2xl:w-[50px] flex-col items-center justify-center gap-0.5 rounded-xl 2xl:py-1.5 text-[var(--fb-text)] hover:bg-[var(--fb-bg)] transition-colors"
              >
                <svg
                  viewBox="0 0 24 24"
                  fill="currentColor"
                  className="h-4 w-4"
                  aria-hidden="true"
                >
                  <path d="M22 12c0-5.523-4.477-10-10-10S2 6.477 2 12c0 4.991 3.657 9.128 8.438 9.878v-6.987h-2.54V12h2.54V9.797c0-2.506 1.492-3.89 3.777-3.89 1.094 0 2.238.195 2.238.195v2.46h-1.26c-1.243 0-1.63.771-1.63 1.562V12h2.773l-.443 2.89h-2.33v6.988C18.343 21.128 22 16.991 22 12z" />
                </svg>
                <span className="hidden 2xl:inline font-hud text-[9.5px] font-bold uppercase tracking-tight">
                  FB
                </span>
              </a>
            )}

            <a
              href={`tel:${phoneDigits}`}
              aria-label={`Gọi hotline ${brand.phone || "0817762211"}`}
              title={`Gọi ngay: ${brand.phone || "0817762211"}`}
              className="flex h-9 w-9 2xl:h-auto 2xl:w-[50px] flex-col items-center justify-center gap-0.5 rounded-xl 2xl:py-1.5 text-[var(--amber)] hover:bg-amber-500/15 transition-colors"
            >
              <Phone className="h-4 w-4" />
              <span className="hidden 2xl:inline font-hud text-[9.5px] font-bold uppercase tracking-tight">
                Gọi
              </span>
            </a>

            <div className="h-[1px] w-5 2xl:w-8 bg-[var(--border)]" />

            <button
              type="button"
              onClick={() => setOpen((v) => !v)}
              aria-label="Mở khung chat ngay với shop"
              title="Chat trực tiếp với Shop / AI"
              className={`relative flex h-9 w-9 2xl:h-auto 2xl:w-[50px] flex-col items-center justify-center gap-0.5 rounded-xl 2xl:py-2 font-hud transition-all cursor-pointer ${
                open
                  ? "bg-gradient-to-br from-cyan-400 to-teal-400 text-slate-950 shadow-[0_0_18px_rgba(37,244,238,0.4)]"
                  : "bg-cyan-500/15 text-[var(--cyan)] border border-[var(--cyan-border)] hover:bg-gradient-to-br hover:from-cyan-400 hover:to-teal-400 hover:text-slate-950"
              }`}
            >
              <span className="absolute right-1.5 top-1.5 flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
              </span>
              <MessageCircle className="h-4 w-4 shrink-0" />
              <span className="hidden 2xl:inline text-[9.5px] font-extrabold uppercase tracking-tight">
                Chat
              </span>
              {hasNewReply && (
                <span className="absolute left-1.5 top-1.5 flex h-2 w-2 rounded-full bg-[var(--amber)]" />
              )}
            </button>
          </div>
        );
      })()}
    </div>
  );
}

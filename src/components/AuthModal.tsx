"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import {
  ArrowLeft,
  CheckCircle2,
  KeyRound,
  LogIn,
  MailCheck,
  ShieldCheck,
  Sparkles,
  Truck,
  UserPlus,
  X,
} from "lucide-react";
import { useStore } from "@/components/StoreProvider";
import { RhfInput, RhfPassword } from "@/components/FormFields";

export type AuthModalMode = "login" | "register" | "forgot";

const REMEMBER_IDENTIFIER_KEY = "tb_remember_customer_identifier";

const loginSchema = z.object({
  identifier: z
    .string()
    .trim()
    .min(1, "Vui lòng nhập email hoặc số điện thoại"),
  password: z.string().min(1, "Vui lòng nhập mật khẩu"),
  rememberMe: z.boolean(),
});

const registerSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, "Vui lòng nhập họ tên tối thiểu 2 ký tự")
      .max(80, "Họ tên quá dài"),
    email: z.string().trim().email("Email không hợp lệ"),
    phone: z
      .string()
      .trim()
      .optional()
      .refine((v) => !v || /^(\+?84|0)[0-9]{8,10}$/.test(v), {
        message: "Số điện thoại Việt Nam chưa đúng định dạng",
      }),
    password: z
      .string()
      .min(6, "Mật khẩu phải có ít nhất 6 ký tự")
      .max(100, "Mật khẩu tối đa 100 ký tự"),
    confirmPassword: z.string(),
  })
  .refine((d) => d.password === d.confirmPassword, {
    message: "Mật khẩu xác nhận không khớp",
    path: ["confirmPassword"],
  });

const forgotSchema = z.object({
  email: z.string().trim().email("Vui lòng nhập email hợp lệ"),
});

type LoginValues = z.infer<typeof loginSchema>;
type RegisterValues = z.infer<typeof registerSchema>;
type ForgotValues = z.infer<typeof forgotSchema>;

function GoogleIcon() {
  return (
    <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#EA4335"
        d="M12 10.2v3.9h5.5c-.24 1.25-.96 2.32-2.04 3.04l3.3 2.56c1.92-1.77 3.04-4.38 3.04-7.47 0-.72-.06-1.41-.19-2.07H12z"
      />
      <path
        fill="#34A853"
        d="M12 22c2.75 0 5.06-.91 6.75-2.46l-3.3-2.56c-.91.61-2.08.98-3.45.98-2.65 0-4.9-1.79-5.71-4.2H2.88v2.64C4.56 19.74 8.01 22 12 22z"
      />
      <path
        fill="#4A90E2"
        d="M6.29 13.76A5.99 5.99 0 0 1 5.97 12c0-.61.11-1.2.32-1.76V7.6H2.88A9.97 9.97 0 0 0 2 12c0 1.61.39 3.13 1.08 4.4l3.21-2.64z"
      />
      <path
        fill="#FBBC05"
        d="M12 6.04c1.5 0 2.84.52 3.9 1.53l2.92-2.92C17.05 2.99 14.74 2 12 2 8.01 2 4.56 4.26 2.88 7.6l3.41 2.64c.81-2.41 3.06-4.2 5.71-4.2z"
      />
    </svg>
  );
}

export function AuthModal({
  open,
  initialMode = "login",
  onClose,
}: {
  open: boolean;
  initialMode?: AuthModalMode;
  onClose: () => void;
}) {
  const router = useRouter();
  const { brand, refreshUser } = useStore();
  const [mode, setMode] = useState<AuthModalMode>(initialMode);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [forgotResult, setForgotResult] = useState<{
    message: string;
    devResetUrl?: string;
  } | null>(null);

  const loginForm = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      identifier: "",
      password: "",
      rememberMe: true,
    },
  });

  const registerForm = useForm<RegisterValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      name: "",
      email: "",
      phone: "",
      password: "",
      confirmPassword: "",
    },
  });

  const forgotForm = useForm<ForgotValues>({
    resolver: zodResolver(forgotSchema),
    defaultValues: {
      email: "",
    },
  });

  useEffect(() => {
    if (!open) return;
    setMode(initialMode);
    setErrorMsg(null);
    setForgotResult(null);
    try {
      const saved = localStorage.getItem(REMEMBER_IDENTIFIER_KEY);
      if (saved) {
        loginForm.setValue("identifier", saved);
        loginForm.setValue("rememberMe", true);
      }
    } catch {
      // ignore storage errors
    }
  }, [open, initialMode, loginForm]);

  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open, onClose]);

  const switchMode = (nextMode: AuthModalMode) => {
    setMode(nextMode);
    setErrorMsg(null);
    setForgotResult(null);
  };

  const handleLoginSubmit = async (values: LoginValues) => {
    setErrorMsg(null);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          identifier: values.identifier,
          password: values.password,
          rememberMe: values.rememberMe,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        const msg = data.error || "Đăng nhập thất bại";
        setErrorMsg(msg);
        toast.error(msg);
        return;
      }
      try {
        if (values.rememberMe) {
          localStorage.setItem(REMEMBER_IDENTIFIER_KEY, values.identifier);
        } else {
          localStorage.removeItem(REMEMBER_IDENTIFIER_KEY);
        }
      } catch {
        // ignore storage errors
      }
      await refreshUser();
      router.refresh();
      toast.success("Đăng nhập thành công!");
      onClose();
    } catch {
      setErrorMsg("Không thể kết nối máy chủ. Vui lòng thử lại.");
    }
  };

  const handleRegisterSubmit = async (values: RegisterValues) => {
    setErrorMsg(null);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: values.name,
          email: values.email,
          phone: values.phone || "",
          password: values.password,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        const msg = data.error || "Đăng ký thất bại";
        setErrorMsg(msg);
        toast.error(msg);
        return;
      }
      await refreshUser();
      router.refresh();
      toast.success("Đăng ký thành công! Chào mừng bạn.");
      onClose();
    } catch {
      setErrorMsg("Không thể kết nối máy chủ. Vui lòng thử lại.");
    }
  };

  const handleForgotSubmit = async (values: ForgotValues) => {
    setErrorMsg(null);
    setForgotResult(null);
    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: values.email }),
      });
      const data = await res.json();
      if (!res.ok) {
        const msg = data.error || "Không thể gửi yêu cầu";
        setErrorMsg(msg);
        toast.error(msg);
        return;
      }
      setForgotResult({
        message:
          data.message ||
          "Nếu email tồn tại trong hệ thống, liên kết đặt lại mật khẩu đã được gửi.",
        devResetUrl: data.devResetUrl,
      });
      toast.success("Đã tiếp nhận yêu cầu đặt lại mật khẩu");
    } catch {
      setErrorMsg("Không thể kết nối máy chủ. Vui lòng thử lại.");
    }
  };

  if (!open) return null;

  const isForgot = mode === "forgot";

  return (
    <div
      className="fixed inset-0 z-[120] flex items-center justify-center p-2.5 sm:p-4 bg-slate-950/75 backdrop-blur-md animate-in fade-in duration-150"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
    >
      <div className="liquid-glass-elevated relative w-full max-w-[460px] lg:max-w-3xl max-h-[92dvh] overflow-y-auto rounded-2xl border border-cyan-400/35">
        {/* Top glowing accent line */}
        <div className="pointer-events-none sticky top-0 z-20 h-[2px] w-full bg-gradient-to-r from-transparent via-[var(--cyan)] to-[var(--amber)] opacity-85" />

        {/* Close button */}
        <button
          type="button"
          onClick={onClose}
          aria-label="Đóng cửa sổ đăng nhập"
          className="absolute right-3 top-3 z-30 flex h-8 w-8 items-center justify-center rounded-full border hairline-border bg-[var(--surface-2)] text-[var(--muted)] hover:border-cyan-400/60 hover:text-[var(--cyan)] transition-colors"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="grid grid-cols-1 lg:grid-cols-12">
          {/* Desktop Left Perks Panel */}
          <div className="hidden lg:flex lg:col-span-5 flex-col justify-between p-6 border-r hairline-border bg-gradient-to-br from-cyan-500/10 via-transparent to-amber-500/10">
            <div className="space-y-4">
              <div className="inline-flex items-center gap-2 rounded-full border border-cyan-400/35 bg-cyan-500/10 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[var(--cyan)]">
                <Sparkles className="w-3.5 h-3.5" />
                Thành viên {brand.storeName}
              </div>

              <div>
                <h2 className="text-xl font-black text-[var(--text)] leading-snug">
                  {mode === "register"
                    ? "Tạo tài khoản nhận ưu đãi ngay"
                    : isForgot
                      ? "Khôi phục quyền truy cập nhanh"
                      : "Đăng nhập theo dõi đơn & bảo hành"}
                </h2>
                <p className="text-xs text-[var(--muted)] mt-1.5 leading-relaxed">
                  Đồng bộ giỏ hàng, tra cứu lịch sử mua máy và nhận thông báo
                  Flash Sale độc quyền.
                </p>
              </div>

              <div className="space-y-2.5 pt-2">
                <div className="flex items-start gap-2.5 rounded-xl border hairline-border bg-[var(--surface-2)] p-3">
                  <Truck className="w-4 h-4 text-[var(--cyan)] shrink-0 mt-0.5" />
                  <div>
                    <div className="text-xs font-bold text-[var(--text)]">
                      Theo dõi đơn hàng trực tuyến
                    </div>
                    <div className="text-[11px] text-[var(--muted)] mt-0.5">
                      Cập nhật trạng thái VietQR & giao máy tức thì.
                    </div>
                  </div>
                </div>

                <div className="flex items-start gap-2.5 rounded-xl border hairline-border bg-[var(--surface-2)] p-3">
                  <ShieldCheck className="w-4 h-4 text-[var(--amber)] shrink-0 mt-0.5" />
                  <div>
                    <div className="text-xs font-bold text-[var(--text)]">
                      Lưu cấu hình & bảo hành điện tử
                    </div>
                    <div className="text-[11px] text-[var(--muted)] mt-0.5">
                      Quản lý máy đã mua và hỗ trợ đổi trả 7 ngày.
                    </div>
                  </div>
                </div>

                <div className="flex items-start gap-2.5 rounded-xl border hairline-border bg-[var(--surface-2)] p-3">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                  <div>
                    <div className="text-xs font-bold text-[var(--text)]">
                      Đặt nhanh không cần nhập lại
                    </div>
                    <div className="text-[11px] text-[var(--muted)] mt-0.5">
                      Tự động điền SĐT & địa chỉ nhận máy của bạn.
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="pt-4 border-t hairline-border text-[11px] text-[var(--muted)] flex items-center justify-between gap-2">
              <span className="truncate">{brand.shortArea}</span>
              <span className="font-mono font-semibold text-[var(--amber)] shrink-0">
                {brand.phone}
              </span>
            </div>
          </div>

          {/* Right Form Panel (All viewports) */}
          <div className="lg:col-span-7 p-4 sm:p-6">
            {/* Compact Mobile Header */}
            <div className="pr-9 mb-4">
              <div className="inline-flex lg:hidden items-center gap-1.5 rounded-full border border-cyan-400/35 bg-cyan-500/10 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[var(--cyan)] mb-2">
                <Sparkles className="w-3 h-3" />
                {brand.storeName}
              </div>
              <h2
                id="auth-modal-title"
                className="text-lg sm:text-xl font-extrabold text-[var(--text)]"
              >
                {mode === "register"
                  ? "Đăng ký tài khoản"
                  : isForgot
                    ? "Quên mật khẩu"
                    : "Đăng nhập tài khoản"}
              </h2>
              <p className="text-xs text-[var(--muted)] mt-0.5">
                {mode === "register"
                  ? "Tạo tài khoản nhanh chỉ trong 30 giây."
                  : isForgot
                    ? "Nhập email đã đăng ký để nhận liên kết đặt lại mật khẩu."
                    : "Đăng nhập để tiếp tục mua sắm & theo dõi đơn hàng."}
              </p>
            </div>

            {/* Segmented Mode Switcher for Login / Register */}
            {!isForgot ? (
              <div className="grid grid-cols-2 rounded-xl bg-[var(--surface-2)] p-1 border hairline-border mb-4">
                <button
                  type="button"
                  onClick={() => switchMode("login")}
                  className={`py-2 px-3 text-xs sm:text-sm font-bold rounded-lg transition-all ${
                    mode === "login"
                      ? "bg-[var(--bg)] text-[var(--text)] shadow-sm border hairline-border"
                      : "text-[var(--muted)] hover:text-[var(--text)]"
                  }`}
                >
                  Đăng nhập
                </button>
                <button
                  type="button"
                  onClick={() => switchMode("register")}
                  className={`py-2 px-3 text-xs sm:text-sm font-bold rounded-lg transition-all ${
                    mode === "register"
                      ? "bg-[var(--bg)] text-[var(--text)] shadow-sm border hairline-border"
                      : "text-[var(--muted)] hover:text-[var(--text)]"
                  }`}
                >
                  Đăng ký tài khoản
                </button>
              </div>
            ) : (
              <div className="mb-4">
                <button
                  type="button"
                  onClick={() => switchMode("login")}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--cyan)] hover:underline"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  Quay lại đăng nhập
                </button>
              </div>
            )}

            {/* Google OAuth for Login / Register */}
            {!isForgot && (
              <>
                <a
                  href="/api/auth/google"
                  onClick={() => onClose()}
                  className="w-full py-2.5 px-4 rounded-xl border hairline-border bg-[var(--surface-2)] hover:border-[var(--cyan)] text-[var(--text)] font-semibold text-xs sm:text-sm flex items-center justify-center gap-2.5 transition-colors"
                >
                  <GoogleIcon />
                  <span>
                    {mode === "register"
                      ? "Đăng ký nhanh với Google"
                      : "Tiếp tục với Google"}
                  </span>
                </a>

                <div className="relative my-4">
                  <div className="absolute inset-0 flex items-center">
                    <div className="w-full border-t hairline-border" />
                  </div>
                  <div className="relative flex justify-center text-[11px] uppercase">
                    <span className="bg-[var(--bg)] px-2.5 rounded text-[var(--muted)] font-medium">
                      Hoặc dùng Email / SĐT
                    </span>
                  </div>
                </div>
              </>
            )}

            {errorMsg && (
              <div className="mb-4 rounded-xl border border-red-500/40 bg-red-500/10 px-3.5 py-2.5 text-xs sm:text-sm text-red-400">
                {errorMsg}
              </div>
            )}

            {/* LOGIN FORM */}
            {mode === "login" && (
              <form
                onSubmit={loginForm.handleSubmit(handleLoginSubmit)}
                className="space-y-3.5"
                noValidate
              >
                <RhfInput
                  control={loginForm.control}
                  name="identifier"
                  label="Email hoặc Số điện thoại"
                  required
                  placeholder="email@example.com hoặc 09xxxxxxxx"
                  autoComplete="username"
                />

                <RhfPassword
                  control={loginForm.control}
                  name="password"
                  label="Mật khẩu"
                  required
                  placeholder="••••••••"
                  autoComplete="current-password"
                />

                <div className="flex items-center justify-between gap-2 pt-0.5 text-xs">
                  <label className="inline-flex items-center gap-2 cursor-pointer select-none text-[var(--muted)]">
                    <input
                      type="checkbox"
                      {...loginForm.register("rememberMe")}
                      className="h-4 w-4 rounded border hairline-border accent-amber-500"
                    />
                    Ghi nhớ 30 ngày
                  </label>
                  <button
                    type="button"
                    onClick={() => switchMode("forgot")}
                    className="text-[var(--amber)] hover:underline font-medium"
                  >
                    Quên mật khẩu?
                  </button>
                </div>

                <button
                  type="submit"
                  disabled={loginForm.formState.isSubmitting}
                  className="w-full py-2.5 sm:py-3 rounded-xl bg-[var(--amber)] hover:brightness-110 disabled:opacity-60 text-slate-950 font-bold text-sm flex items-center justify-center gap-2 transition-all shadow-sm"
                >
                  <LogIn className="w-4 h-4" />
                  {loginForm.formState.isSubmitting
                    ? "Đang đăng nhập..."
                    : "Đăng nhập"}
                </button>
              </form>
            )}

            {/* REGISTER FORM */}
            {mode === "register" && (
              <form
                onSubmit={registerForm.handleSubmit(handleRegisterSubmit)}
                className="space-y-3"
                noValidate
              >
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <RhfInput
                    control={registerForm.control}
                    name="name"
                    label="Họ và tên"
                    required
                    placeholder="Nguyễn Văn A"
                    autoComplete="name"
                  />

                  <RhfInput
                    control={registerForm.control}
                    name="phone"
                    label="Số điện thoại"
                    type="tel"
                    placeholder="09xxxxxxxx"
                    autoComplete="tel"
                  />
                </div>

                <RhfInput
                  control={registerForm.control}
                  name="email"
                  label="Email"
                  type="email"
                  required
                  placeholder="email@example.com"
                  autoComplete="email"
                />

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <RhfPassword
                    control={registerForm.control}
                    name="password"
                    label="Mật khẩu"
                    required
                    placeholder="Tối thiểu 6 ký tự"
                    autoComplete="new-password"
                  />

                  <RhfPassword
                    control={registerForm.control}
                    name="confirmPassword"
                    label="Xác nhận mật khẩu"
                    required
                    placeholder="Nhập lại mật khẩu"
                    autoComplete="new-password"
                  />
                </div>

                <button
                  type="submit"
                  disabled={registerForm.formState.isSubmitting}
                  className="w-full mt-1 py-2.5 sm:py-3 rounded-xl bg-[var(--amber)] hover:brightness-110 disabled:opacity-60 text-slate-950 font-bold text-sm flex items-center justify-center gap-2 transition-all shadow-sm"
                >
                  <UserPlus className="w-4 h-4" />
                  {registerForm.formState.isSubmitting
                    ? "Đang tạo tài khoản..."
                    : "Tạo tài khoản"}
                </button>
              </form>
            )}

            {/* FORGOT PASSWORD FORM */}
            {isForgot && (
              <div className="space-y-4">
                {forgotResult ? (
                  <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-4 space-y-3">
                    <div className="flex items-start gap-2.5 text-emerald-300 text-xs sm:text-sm">
                      <MailCheck className="w-5 h-5 shrink-0 mt-0.5" />
                      <span>{forgotResult.message}</span>
                    </div>
                    {forgotResult.devResetUrl && (
                      <div className="rounded-lg bg-[var(--surface-2)] border hairline-border p-3 text-xs space-y-1">
                        <div className="font-semibold text-[var(--amber)]">
                          Liên kết đặt lại (chế độ phát triển):
                        </div>
                        <Link
                          href={forgotResult.devResetUrl}
                          onClick={onClose}
                          className="text-[var(--cyan)] underline break-all"
                        >
                          {forgotResult.devResetUrl}
                        </Link>
                      </div>
                    )}
                    <button
                      type="button"
                      onClick={() => switchMode("login")}
                      className="w-full py-2.5 rounded-xl bg-[var(--surface-2)] hover:border-[var(--cyan)] border hairline-border text-xs font-bold text-[var(--text)] transition-colors"
                    >
                      Quay lại đăng nhập
                    </button>
                  </div>
                ) : (
                  <form
                    onSubmit={forgotForm.handleSubmit(handleForgotSubmit)}
                    className="space-y-3.5"
                    noValidate
                  >
                    <RhfInput
                      control={forgotForm.control}
                      name="email"
                      label="Email tài khoản"
                      type="email"
                      required
                      placeholder="email@example.com"
                      autoComplete="email"
                    />
                    <button
                      type="submit"
                      disabled={forgotForm.formState.isSubmitting}
                      className="w-full py-2.5 sm:py-3 rounded-xl bg-[var(--amber)] hover:brightness-110 disabled:opacity-60 text-slate-950 font-bold text-sm flex items-center justify-center gap-2 transition-all shadow-sm"
                    >
                      <KeyRound className="w-4 h-4" />
                      {forgotForm.formState.isSubmitting
                        ? "Đang gửi..."
                        : "Gửi liên kết đặt lại"}
                    </button>
                  </form>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

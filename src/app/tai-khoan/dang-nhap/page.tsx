"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { Loader2, Lock, LogIn, Mail } from "lucide-react";
import { useStore } from "@/components/StoreProvider";
import { RhfInput, RhfPassword } from "@/components/FormFields";
import CustomerAuthShell from "@/components/CustomerAuthShell";

const ERROR_MESSAGES: Record<string, string> = {
  google_not_configured:
    "Đăng nhập Google chưa được cấu hình GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET trong .env. Bạn có thể đăng nhập bằng Email/SĐT hoặc thêm key Google OAuth để kích hoạt.",
  google_state_invalid: "Phiên xác thực Google đã hết hạn. Vui lòng thử lại.",
  google_token_failed: "Không lấy được token từ Google. Vui lòng thử lại.",
  google_userinfo_failed: "Không đọc được thông tin tài khoản Google.",
  google_email_unverified: "Email Google chưa được xác minh.",
  google_callback_error: "Có lỗi khi kết nối Google. Vui lòng thử lại.",
};

const REMEMBER_IDENTIFIER_KEY = "tb_remember_customer_identifier";

const loginSchema = z.object({
  identifier: z.string().trim().min(3, "Vui lòng nhập Email hoặc Số điện thoại"),
  password: z.string().min(1, "Vui lòng nhập mật khẩu"),
  rememberMe: z.boolean(),
});

type LoginFormValues = z.infer<typeof loginSchema>;

function LoginFormInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { refreshUser } = useStore();
  const urlError = searchParams.get("error");
  const nextUrl = searchParams.get("next") || "/tai-khoan";

  const [error, setError] = useState(
    urlError ? ERROR_MESSAGES[urlError] || "" : ""
  );

  const form = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { identifier: "", password: "", rememberMe: true },
  });

  useEffect(() => {
    try {
      const saved = localStorage.getItem(REMEMBER_IDENTIFIER_KEY);
      if (saved) {
        form.setValue("identifier", saved);
        form.setValue("rememberMe", true);
      }
    } catch {
      // ignore storage errors
    }
  }, [form]);

  const handleSubmit = form.handleSubmit(async (values) => {
    setError("");
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      const data = await res.json();
      if (!res.ok) {
        const msg = data.error || "Đăng nhập thất bại.";
        setError(msg);
        toast.error(msg);
        return;
      }

      try {
        if (values.rememberMe) {
          localStorage.setItem(
            REMEMBER_IDENTIFIER_KEY,
            values.identifier.trim()
          );
        } else {
          localStorage.removeItem(REMEMBER_IDENTIFIER_KEY);
        }
      } catch {
        // ignore storage errors
      }

      await refreshUser();
      toast.success("Đăng nhập thành công!");
      router.push(nextUrl);
      router.refresh();
    } catch {
      const msg = "Lỗi kết nối máy chủ.";
      setError(msg);
      toast.error(msg);
    }
  });

  return (
    <CustomerAuthShell
      mode="login"
      title="Chào mừng trở lại"
      subtitle="Đăng nhập để theo dõi đơn hàng và đặt mua nhanh hơn."
      error={error}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <RhfInput
          control={form.control}
          name="identifier"
          label="Email hoặc Số điện thoại"
          required
          size="large"
          autoComplete="username"
          prefix={<Mail className="h-4 w-4 text-[var(--muted)] mr-1" />}
          placeholder="email@gmail.com hoặc 09xx xxx xxx"
        />

        <RhfPassword
          control={form.control}
          name="password"
          label="Mật khẩu"
          required
          size="large"
          autoComplete="current-password"
          prefix={<Lock className="h-4 w-4 text-[var(--muted)] mr-1" />}
          placeholder="Nhập mật khẩu của bạn"
        />

        <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
          <Controller
            control={form.control}
            name="rememberMe"
            render={({ field }) => (
              <label className="inline-flex items-center gap-2 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={field.value}
                  onChange={(e) => field.onChange(e.target.checked)}
                  className="h-4 w-4 rounded border border-[var(--border)] accent-[var(--amber)] cursor-pointer"
                />
                <span className="text-xs text-[var(--muted)]">
                  Ghi nhớ đăng nhập (30 ngày)
                </span>
              </label>
            )}
          />
          <span className="text-[11px] text-[var(--muted)]">
            Hỗ trợ đăng nhập bằng Google
          </span>
        </div>

        <button
          type="submit"
          disabled={form.formState.isSubmitting}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-[var(--amber)] px-4 py-3 text-sm font-extrabold text-slate-950 shadow-lg shadow-[var(--amber)]/20 hover:brightness-110 active:scale-[0.99] transition-all disabled:opacity-60"
        >
          {form.formState.isSubmitting ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <LogIn className="h-4 w-4" />
          )}
          {form.formState.isSubmitting ? "Đang xác thực..." : "Đăng nhập ngay"}
        </button>

        <p className="text-center text-xs text-[var(--muted)] pt-1">
          Chưa có tài khoản?{" "}
          <Link
            href="/tai-khoan/dang-ky"
            className="text-[var(--cyan)] font-semibold hover:underline"
          >
            Tạo tài khoản miễn phí
          </Link>
        </p>
      </form>
    </CustomerAuthShell>
  );
}

export default function CustomerLoginPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center hud-hex-bg">
          <Loader2 className="h-6 w-6 animate-spin text-[var(--amber)]" />
        </div>
      }
    >
      <LoginFormInner />
    </Suspense>
  );
}

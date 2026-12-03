"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Checkbox } from "antd";
import { toast } from "sonner";
import { motion } from "framer-motion";
import {
  AlertCircle,
  ArrowLeft,
  Loader2,
  Lock,
  LogIn,
  ShieldCheck,
  UserCheck,
} from "lucide-react";
import { RhfInput, RhfPassword } from "@/components/FormFields";

const REMEMBER_ADMIN_USERNAME_KEY = "tb_remember_admin_username";

const adminLoginSchema = z.object({
  username: z.string().trim().min(1, "Vui lòng nhập tài khoản quản trị"),
  password: z.string().min(1, "Vui lòng nhập mật khẩu"),
  rememberMe: z.boolean(),
});

type AdminLoginValues = z.infer<typeof adminLoginSchema>;

export default function AdminLoginPage() {
  const router = useRouter();
  const [error, setError] = useState("");

  const form = useForm<AdminLoginValues>({
    resolver: zodResolver(adminLoginSchema),
    defaultValues: { username: "admin", password: "", rememberMe: true },
  });

  useEffect(() => {
    try {
      const saved = localStorage.getItem(REMEMBER_ADMIN_USERNAME_KEY);
      if (saved) {
        form.setValue("username", saved);
        form.setValue("rememberMe", true);
      }
    } catch {
      // ignore storage errors
    }
  }, [form]);

  const handleSubmit = form.handleSubmit(async (values) => {
    setError("");
    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      const data = await res.json();
      if (!res.ok) {
        const msg = data.error || "Đăng nhập thất bại";
        setError(msg);
        toast.error(msg);
        return;
      }

      try {
        if (values.rememberMe) {
          localStorage.setItem(
            REMEMBER_ADMIN_USERNAME_KEY,
            values.username.trim()
          );
        } else {
          localStorage.removeItem(REMEMBER_ADMIN_USERNAME_KEY);
        }
      } catch {
        // ignore storage errors
      }

      toast.success("Đăng nhập quản trị thành công!");
      router.push("/admin");
      router.refresh();
    } catch {
      const msg = "Không kết nối được máy chủ.";
      setError(msg);
      toast.error(msg);
    }
  });

  return (
    <div className="relative min-h-screen overflow-hidden flex items-center justify-center p-4 sm:p-6 hud-hex-bg">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 -right-24 h-72 w-72 rounded-full bg-[var(--amber)]/12 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 -left-24 h-72 w-72 rounded-full bg-[var(--teal)]/12 blur-3xl"
      />

      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
        className="relative w-full max-w-md space-y-4"
      >
        <div className="flex items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)]/80 px-3 py-1.5 text-xs font-medium text-[var(--cyan)] hover:border-[var(--cyan)]/60 transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Về trang bán hàng
          </Link>
          <span className="font-hud text-[10px] uppercase tracking-widest text-[var(--muted)]">
            TB COMPUTER // ADMIN
          </span>
        </div>

        <div className="hud-frame hud-chamfer p-6 sm:p-8 shadow-2xl space-y-6">
          <div className="flex items-center gap-3.5">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-[var(--amber)]/35 bg-[var(--amber)]/12 text-[var(--amber)]">
              <ShieldCheck className="h-6 w-6" />
            </div>
            <div>
              <span className="font-hud text-[10px] uppercase tracking-wider text-[var(--teal)]">
                Cổng quản trị nội bộ
              </span>
              <h1 className="text-xl font-extrabold text-[var(--text)]">
                Đăng nhập Admin
              </h1>
              <p className="text-xs text-[var(--muted)]">
                Quản lý kho laptop, đơn hàng và cấu hình cửa hàng
              </p>
            </div>
          </div>

          {error && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-xl border border-red-500/40 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-400"
            >
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <RhfInput
              control={form.control}
              name="username"
              label="Tài khoản quản trị"
              required
              size="large"
              autoComplete="username"
              prefix={<UserCheck className="h-4 w-4 text-[var(--muted)] mr-1" />}
              placeholder="admin"
            />

            <RhfPassword
              control={form.control}
              name="password"
              label="Mật khẩu"
              required
              size="large"
              autoComplete="current-password"
              prefix={<Lock className="h-4 w-4 text-[var(--muted)] mr-1" />}
              placeholder="••••••••"
            />

            <div className="flex items-center justify-between pt-0.5">
              <Controller
                control={form.control}
                name="rememberMe"
                render={({ field }) => (
                  <Checkbox
                    checked={field.value}
                    onChange={(e) => field.onChange(e.target.checked)}
                  >
                    <span className="text-xs text-[var(--muted)]">
                      Ghi nhớ đăng nhập (30 ngày)
                    </span>
                  </Checkbox>
                )}
              />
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
              {form.formState.isSubmitting
                ? "Đang xác thực..."
                : "Truy cập bảng điều khiển"}
            </button>
          </form>
        </div>
      </motion.div>
    </div>
  );
}

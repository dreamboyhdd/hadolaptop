"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, CheckCircle2, Loader2, Lock } from "lucide-react";

function ResetPasswordInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get("token") || "";

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [doneMsg, setDoneMsg] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!token) {
      setError("Thiếu mã xác thực đặt lại mật khẩu.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("Mật khẩu xác nhận không khớp.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, newPassword }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Đặt lại mật khẩu thất bại.");
        return;
      }
      setDoneMsg(data.message);
      setTimeout(() => router.push("/tai-khoan/dang-nhap"), 1800);
    } catch {
      setError("Lỗi kết nối máy chủ.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 hud-hex-bg">
      <div className="w-full max-w-md hud-frame hud-chamfer p-6 sm:p-8 space-y-5">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-extrabold text-[var(--amber)]">
              Đặt Lại Mật Khẩu
            </h1>
            <p className="text-xs text-[var(--muted)] mt-0.5">
              Nhập mật khẩu mới cho tài khoản của bạn
            </p>
          </div>
          <Link
            href="/tai-khoan/dang-nhap"
            className="inline-flex items-center gap-1 text-xs text-cyan-300 hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Đăng nhập
          </Link>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1 block font-hud text-xs text-[var(--muted)]">
              Mật khẩu mới *
            </label>
            <input
              type="password"
              required
              minLength={6}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Ít nhất 6 ký tự"
              className="w-full rounded-lg border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2.5 text-sm text-[var(--text)] outline-none focus:border-cyan-400"
            />
          </div>

          <div>
            <label className="mb-1 block font-hud text-xs text-[var(--muted)]">
              Xác nhận mật khẩu mới *
            </label>
            <input
              type="password"
              required
              minLength={6}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Nhập lại mật khẩu mới"
              className="w-full rounded-lg border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2.5 text-sm text-[var(--text)] outline-none focus:border-cyan-400"
            />
          </div>

          {error && (
            <div className="rounded-lg border border-[var(--red)]/50 bg-[var(--red)]/10 px-3 py-2 text-xs text-[var(--red)]">
              {error}
            </div>
          )}

          {doneMsg && (
            <div className="flex items-center gap-2 rounded-lg border border-[var(--teal)]/50 bg-[var(--teal)]/10 px-3 py-2 text-xs text-[var(--teal)]">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>{doneMsg}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="hud-btn-gold hud-chamfer-sm flex w-full items-center justify-center gap-2 py-3 text-sm uppercase tracking-wider disabled:opacity-60"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" /> Đang lưu...
              </>
            ) : (
              <>
                <Lock className="h-4 w-4" /> Xác Nhận Mật Khẩu Mới
              </>
            )}
          </button>
        </form>
      </div>
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[var(--bg)]" />}>
      <ResetPasswordInner />
    </Suspense>
  );
}

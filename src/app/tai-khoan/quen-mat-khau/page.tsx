"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowLeft, KeyRound, Loader2, CheckCircle2 } from "lucide-react";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [resultMsg, setResultMsg] = useState("");
  const [devResetUrl, setDevResetUrl] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setResultMsg("");
    setDevResetUrl("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Không thể gửi yêu cầu.");
        return;
      }
      setResultMsg(data.message);
      if (data.devResetUrl) {
        setDevResetUrl(data.devResetUrl);
      }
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
              Quên Mật Khẩu
            </h1>
            <p className="text-xs text-[var(--muted)] mt-0.5">
              Nhập email đã đăng ký để nhận link đặt lại mật khẩu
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
              Email tài khoản
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="email@gmail.com"
              className="w-full rounded-lg border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2.5 text-sm text-[var(--text)] outline-none focus:border-cyan-400"
            />
          </div>

          {error && (
            <div className="rounded-lg border border-[var(--red)]/50 bg-[var(--red)]/10 px-3 py-2 text-xs text-[var(--red)]">
              {error}
            </div>
          )}

          {resultMsg && (
            <div className="rounded-lg border border-[var(--teal)]/50 bg-[var(--teal)]/10 p-3 text-xs text-[var(--teal)] space-y-2">
              <div className="flex items-start gap-2">
                <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{resultMsg}</span>
              </div>
              {devResetUrl && (
                <Link
                  href={devResetUrl}
                  className="hud-btn-gold inline-block rounded-lg px-3 py-2 font-hud text-xs text-center w-full"
                >
                  Mở trang Đặt Lại Mật Khẩu →
                </Link>
              )}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="hud-btn-purple hud-chamfer-sm flex w-full items-center justify-center gap-2 py-3 text-sm uppercase tracking-wider disabled:opacity-60"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" /> Đang xử lý...
              </>
            ) : (
              <>
                <KeyRound className="h-4 w-4" /> Gửi Link Đặt Lại Mật Khẩu
              </>
            )}
          </button>
        </form>
      </div>
    </div>
  );
}

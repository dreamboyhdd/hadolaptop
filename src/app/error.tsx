"use client";

import React, { useEffect } from "react";
import Link from "next/link";
import { AlertTriangle, RotateCcw, Home } from "lucide-react";
import { captureSentryException } from "@/lib/sentry";

export default function AppErrorBoundary({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    captureSentryException(error, {
      tags: { boundary: "app-error" },
      extra: { digest: error.digest },
    });
  }, [error]);

  return (
    <div className="min-h-[70vh] flex items-center justify-center px-4 py-12 hud-hex-bg">
      <div className="hud-frame hud-chamfer max-w-md w-full p-6 sm:p-8 text-center space-y-4">
        <span className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-2xl border border-rose-500/40 bg-rose-500/15 text-[var(--red)]">
          <AlertTriangle className="h-6 w-6" />
        </span>
        <h1 className="font-hud text-lg font-extrabold text-[var(--text)]">
          Đã có lỗi tải trang
        </h1>
        <p className="text-xs sm:text-sm text-[var(--muted)] leading-relaxed">
          Hệ thống vừa ghi nhận sự cố tạm thời. Bạn hãy thử tải lại trang hoặc quay về trang chủ nhé.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
          <button
            type="button"
            onClick={reset}
            className="hud-btn-gold hud-chamfer-sm inline-flex items-center gap-1.5 px-4 py-2 font-hud text-xs uppercase cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Thử lại
          </button>
          <Link
            href="/"
            className="liquid-glass-pill inline-flex items-center gap-1.5 rounded-xl px-4 py-2 font-hud text-xs font-bold text-[var(--text)]"
          >
            <Home className="h-3.5 w-3.5" />
            Trang chủ
          </Link>
        </div>
      </div>
    </div>
  );
}

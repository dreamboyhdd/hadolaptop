import React from "react";
import Link from "next/link";
import { ArrowLeft, Search, Wrench } from "lucide-react";

export default function NotFoundPage() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center hud-hex-bg px-4 py-12 text-center">
      <div className="hud-frame hud-chamfer max-w-lg w-full p-6 sm:p-8 space-y-5">
        <div className="font-hud text-5xl sm:text-6xl font-black hud-gradient-text">
          404
        </div>
        <div className="space-y-2">
          <h1 className="font-hud text-lg sm:text-xl font-bold text-[var(--text)]">
            Trang bạn tìm không tồn tại hoặc đã được chuyển địa chỉ
          </h1>
          <p className="text-xs sm:text-sm text-[var(--muted)] leading-relaxed">
            Có thể sản phẩm đã bán hoặc đường dẫn đã thay đổi. Bạn có thể quay về trang chủ hoặc tìm máy khác trong kho.
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
          <Link
            href="/"
            className="hud-btn-gold hud-chamfer-sm inline-flex items-center gap-1.5 px-4 py-2 font-hud text-xs font-bold uppercase"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Về trang chủ
          </Link>
          <Link
            href="/laptop"
            className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-400/45 bg-cyan-500/12 px-4 py-2 font-hud text-xs font-bold text-[var(--cyan)] hover:bg-cyan-500/20"
          >
            <Search className="h-3.5 w-3.5" />
            Xem kho laptop
          </Link>
          <Link
            href="/test"
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface-2)] px-4 py-2 font-hud text-xs font-bold text-[var(--text)] hover:border-[var(--amber)]"
          >
            <Wrench className="h-3.5 w-3.5 text-[var(--amber)]" />
            Test Laptop Online
          </Link>
        </div>
      </div>
    </div>
  );
}

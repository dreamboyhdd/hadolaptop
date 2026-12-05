"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Input, Modal, Pagination } from "antd";
import { Check, FolderOpen, Loader2, RefreshCw, Search } from "lucide-react";
import { SmartMedia } from "../SmartMedia";

interface MediaAssetItem {
  id: string;
  filename: string;
  url: string;
  provider: string;
  sizeBytes: number;
  altText?: string | null;
  createdAt: string;
}

interface CdnImagePickerModalProps {
  open: boolean;
  currentUrl?: string;
  onClose: () => void;
  onSelect: (url: string) => void;
}

export function CdnImagePickerModal({
  open,
  currentUrl,
  onClose,
  onSelect,
}: CdnImagePickerModalProps) {
  const [assets, setAssets] = useState<MediaAssetItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(12);

  const loadAssets = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/media", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setAssets(data.assets || []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (open) {
      setPage(1);
      loadAssets();
    }
  }, [open, loadAssets]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return assets;
    return assets.filter((a) =>
      `${a.filename} ${a.url} ${a.altText || ""} ${a.provider}`
        .toLowerCase()
        .includes(q)
    );
  }, [assets, search]);

  const safePage = Math.min(page, Math.max(1, Math.ceil(filtered.length / pageSize)));
  const paged = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return filtered.slice(start, start + pageSize);
  }, [filtered, safePage, pageSize]);

  const formatKb = (bytes: number) =>
    bytes >= 1024 * 1024
      ? `${(bytes / (1024 * 1024)).toFixed(1)} MB`
      : `${Math.max(1, Math.round(bytes / 1024))} KB`;

  return (
    <Modal
      open={open}
      onCancel={onClose}
      footer={null}
      width={860}
      destroyOnHidden
      title={
        <span className="font-hud text-sm font-bold text-[var(--cyan)] flex items-center gap-2">
          <FolderOpen className="h-4 w-4" />
          Chọn ảnh từ Thư viện CDN ({filtered.length} ảnh)
        </span>
      }
    >
      <div className="space-y-4 pt-2">
        <div className="flex flex-wrap items-center gap-2">
          <Input
            allowClear
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            prefix={<Search className="h-3.5 w-3.5 text-[var(--muted)]" />}
            placeholder="Tìm theo tên file, URL hoặc alt text..."
            className="flex-1 min-w-[220px]"
          />
          <button
            type="button"
            onClick={loadAssets}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface-2)] px-3 py-1.5 font-hud text-xs font-bold text-[var(--text)] hover:border-[var(--cyan)]/60"
          >
            {loading ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <RefreshCw className="h-3.5 w-3.5" />
            )}
            Làm mới
          </button>
        </div>

        {loading && assets.length === 0 ? (
          <div className="py-12 text-center text-sm text-[var(--muted)]">
            <Loader2 className="mx-auto mb-2 h-6 w-6 animate-spin text-[var(--cyan)]" />
            Đang tải danh sách ảnh CDN...
          </div>
        ) : paged.length === 0 ? (
          <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-2)]/50 py-12 text-center text-sm text-[var(--muted)]">
            {assets.length === 0
              ? "Thư viện CDN chưa có ảnh nào. Hãy upload ảnh trước!"
              : "Không tìm thấy ảnh nào khớp từ khoá."}
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 max-h-[56vh] overflow-y-auto pr-1">
            {paged.map((asset) => {
              const isSelected = Boolean(currentUrl && currentUrl === asset.url);
              return (
                <button
                  key={asset.id}
                  type="button"
                  onClick={() => {
                    onSelect(asset.url);
                    onClose();
                  }}
                  className={`group text-left rounded-xl border overflow-hidden bg-[var(--surface-2)] transition-all hover:border-[var(--cyan)] ${
                    isSelected
                      ? "border-[var(--cyan)] ring-2 ring-cyan-400/35"
                      : "border-[var(--border)]"
                  }`}
                >
                  <div className="relative aspect-video w-full bg-black/40 overflow-hidden">
                    <SmartMedia
                      src={asset.url}
                      alt={asset.altText || asset.filename}
                      compact
                      className="h-full w-full transition-transform duration-300 group-hover:scale-105"
                    />
                    {isSelected && (
                      <span className="absolute right-1.5 top-1.5 inline-flex items-center gap-0.5 rounded-full bg-cyan-500 px-1.5 py-0.5 text-[10px] font-bold text-slate-950">
                        <Check className="h-3 w-3" /> Đang chọn
                      </span>
                    )}
                  </div>
                  <div className="p-2 space-y-0.5">
                    <div className="truncate text-xs font-semibold text-[var(--text)] group-hover:text-[var(--cyan)]">
                      {asset.filename}
                    </div>
                    <div className="flex items-center justify-between text-[10px] text-[var(--muted)]">
                      <span>{asset.provider}</span>
                      <span>{formatKb(asset.sizeBytes)}</span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        )}

        {filtered.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border)] pt-3">
            <span className="text-xs text-[var(--muted)]">
              Hiển thị {(safePage - 1) * pageSize + 1}–
              {Math.min(safePage * pageSize, filtered.length)} / {filtered.length} ảnh
            </span>
            <Pagination
              current={safePage}
              pageSize={pageSize}
              total={filtered.length}
              showSizeChanger
              pageSizeOptions={[12, 24, 48]}
              onChange={(nextPage, nextSize) => {
                setPage(nextPage);
                setPageSize(nextSize);
              }}
              size="small"
            />
          </div>
        )}
      </div>
    </Modal>
  );
}

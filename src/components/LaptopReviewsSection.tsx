"use client";

import React, { useState } from "react";
import {
  CheckCircle2,
  ImagePlus,
  Loader2,
  MessageSquarePlus,
  Send,
  Star,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { formatDateTimeVi, parseJsonSafe } from "@/lib/format";
import { ChatImageBubble } from "./ChatImageBubble";
import { useStore } from "./StoreProvider";
import { TurnstileWidget, useTurnstileEnabled } from "./TurnstileWidget";

export interface LaptopReviewItem {
  id: string;
  reviewerName: string;
  orderCode: string;
  rating: number;
  comment: string;
  photoUrls: string;
  isVerified: boolean;
  createdAt: Date | string;
}

interface LaptopReviewsSectionProps {
  laptopId: string;
  laptopTitle: string;
  initialReviews: LaptopReviewItem[];
}

export function LaptopReviewsSection({
  laptopId,
  laptopTitle,
  initialReviews,
}: LaptopReviewsSectionProps) {
  const { user } = useStore();
  const [reviews, setReviews] = useState<LaptopReviewItem[]>(initialReviews);
  const [showForm, setShowForm] = useState(false);

  const [reviewerName, setReviewerName] = useState(user?.name || "");
  const [orderCode, setOrderCode] = useState("");
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [photoUrls, setPhotoUrls] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const turnstileEnabled = useTurnstileEnabled();
  const [turnstileToken, setTurnstileToken] = useState("");
  const [turnstileReset, setTurnstileReset] = useState(0);

  const avgRating =
    reviews.length > 0
      ? (
          reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length
        ).toFixed(1)
      : "5.0";

  const handleUploadPhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (photoUrls.length >= 4) {
      toast.error("Tối đa 4 ảnh cho mỗi đánh giá.");
      return;
    }

    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/chat/upload", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Tải ảnh thất bại");
        return;
      }
      if (data.url) {
        setPhotoUrls((prev) => [...prev, data.url]);
      }
    } catch {
      toast.error("Lỗi kết nối khi tải ảnh.");
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const name = (reviewerName || user?.name || "").trim();
    if (name.length < 2) {
      toast.error("Vui lòng nhập tên của bạn.");
      return;
    }
    if (comment.trim().length < 5) {
      toast.error("Vui lòng nhập nhận xét tối thiểu 5 ký tự.");
      return;
    }

    if (turnstileEnabled && !turnstileToken) {
      toast.error("Vui lòng hoàn tất xác minh bảo mật trước khi gửi.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          laptopId,
          reviewerName: name,
          orderCode: orderCode.trim(),
          rating,
          comment: comment.trim(),
          photoUrls,
          turnstileToken,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Không gửi được đánh giá.");
        return;
      }
      setReviews((prev) => [data.review, ...prev]);
      setComment("");
      setOrderCode("");
      setPhotoUrls([]);
      setShowForm(false);
      toast.success("Cảm ơn bạn đã gửi đánh giá thực tế!");
    } catch {
      toast.error("Lỗi kết nối máy chủ.");
    } finally {
      setSubmitting(false);
      setTurnstileReset((v) => v + 1);
    }
  };

  return (
    <section className="hud-frame hud-chamfer p-5 sm:p-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border)] pb-3.5">
        <div>
          <h2 className="font-hud text-base sm:text-lg font-bold text-[var(--amber)] flex items-center gap-2">
            <Star className="h-5 w-5 fill-[var(--amber)] text-[var(--amber)]" />
            ĐÁNH GIÁ & ẢNH THỰC TẾ TỪ KHÁCH HÀNG
          </h2>
          <p className="mt-1 text-xs text-[var(--muted)]">
            {reviews.length > 0
              ? `Trung bình ${avgRating}/5 sao từ ${reviews.length} đánh giá cho ${laptopTitle}`
              : "Chưa có đánh giá nào — Hãy chia sẻ trải nghiệm sử dụng thực tế của bạn!"}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowForm((v) => !v)}
          className="liquid-glass-pill-active hud-chamfer-sm inline-flex items-center gap-1.5 px-3.5 py-2 font-hud text-xs font-bold"
        >
          <MessageSquarePlus className="h-4 w-4" />
          {showForm ? "Đóng form" : "Viết đánh giá"}
        </button>
      </div>

      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="liquid-glass-elevated rounded-2xl p-4 space-y-3.5"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="font-hud text-xs font-bold text-[var(--text)]">
              Chấm điểm chất lượng máy:
            </span>
            <div className="flex items-center gap-1">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setRating(star)}
                  className="p-0.5 transition-transform hover:scale-110"
                  aria-label={`${star} sao`}
                >
                  <Star
                    className={`h-5 w-5 ${
                      star <= rating
                        ? "fill-[var(--amber)] text-[var(--amber)]"
                        : "text-[var(--muted)]"
                    }`}
                  />
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              type="text"
              value={reviewerName}
              onChange={(e) => setReviewerName(e.target.value)}
              placeholder="Họ tên của bạn *"
              required
              className="rounded-xl border border-[var(--border)] bg-[var(--input-bg)] px-3 py-2 text-xs text-[var(--text)] outline-none focus:border-[var(--cyan)]"
            />
            <input
              type="text"
              value={orderCode}
              onChange={(e) => setOrderCode(e.target.value.toUpperCase())}
              placeholder="Mã đơn hàng (nếu có để gắn huy hiệu Đã mua)"
              className="rounded-xl border border-[var(--border)] bg-[var(--input-bg)] px-3 py-2 text-xs text-[var(--text)] outline-none focus:border-[var(--cyan)]"
            />
          </div>

          <textarea
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            rows={3}
            required
            placeholder="Chia sẻ cảm nhận về ngoại hình máy, hiệu năng, pin, dịch vụ tư vấn..."
            className="w-full rounded-xl border border-[var(--border)] bg-[var(--input-bg)] px-3 py-2 text-xs text-[var(--text)] outline-none focus:border-[var(--cyan)]"
          />

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-xs font-semibold text-[var(--cyan)] hover:border-cyan-400">
                {uploading ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <ImagePlus className="h-3.5 w-3.5" />
                )}
                Thêm ảnh thực tế ({photoUrls.length}/4)
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handleUploadPhoto}
                />
              </label>

              {photoUrls.map((url, idx) => (
                <div key={url} className="relative h-10 w-10">
                  <img
                    src={url}
                    alt={`Preview ${idx + 1}`}
                    className="h-full w-full rounded border border-[var(--border)] object-cover"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setPhotoUrls((prev) => prev.filter((_, i) => i !== idx))
                    }
                    className="absolute -right-1.5 -top-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-red-500 text-white"
                  >
                    <Trash2 className="h-2.5 w-2.5" />
                  </button>
                </div>
              ))}
            </div>

            <TurnstileWidget
              action="review"
              onTokenChange={setTurnstileToken}
              resetSignal={turnstileReset}
              className="w-full"
            />

            <button
              type="submit"
              disabled={submitting || (turnstileEnabled && !turnstileToken)}
              className="hud-btn-gold hud-chamfer-sm inline-flex items-center gap-1.5 px-4 py-2 text-xs font-extrabold disabled:opacity-50"
            >
              {submitting ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Send className="h-3.5 w-3.5" />
              )}
              Gửi đánh giá
            </button>
          </div>
        </form>
      )}

      {reviews.length === 0 ? (
        <div className="rounded-xl border border-dashed border-[var(--border)] p-6 text-center text-xs text-[var(--muted)]">
          Chưa có nhận xét nào cho mẫu máy này. Bạn đã mua máy? Bấm{" "}
          <strong className="text-[var(--cyan)]">Viết đánh giá</strong> để chia sẻ ảnh thật ngay!
        </div>
      ) : (
        <div className="space-y-3">
          {reviews.map((rev) => {
            const photos = parseJsonSafe<string[]>(rev.photoUrls, []);
            return (
              <div
                key={rev.id}
                className="liquid-glass rounded-2xl p-4 space-y-2.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-hud text-xs font-bold text-[var(--text)]">
                      {rev.reviewerName}
                    </span>
                    {rev.isVerified && (
                      <span className="inline-flex items-center gap-1 rounded-full border border-[var(--teal)]/45 bg-[var(--teal)]/15 px-2 py-0.5 text-[10px] font-bold text-[var(--teal)]">
                        <CheckCircle2 className="h-3 w-3" /> Đã mua tại shop
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    <div className="flex items-center gap-0.5">
                      {Array.from({ length: 5 }).map((_, i) => (
                        <Star
                          key={i}
                          className={`h-3.5 w-3.5 ${
                            i < rev.rating
                              ? "fill-[var(--amber)] text-[var(--amber)]"
                              : "text-[var(--border)]"
                          }`}
                        />
                      ))}
                    </div>
                    <span className="text-[11px] text-[var(--muted)]">
                      {formatDateTimeVi(rev.createdAt)}
                    </span>
                  </div>
                </div>

                <p className="text-xs sm:text-sm leading-relaxed text-[var(--text)] whitespace-pre-line">
                  {rev.comment}
                </p>

                {photos.length > 0 && (
                  <div className="flex flex-wrap gap-2 pt-1">
                    {photos.map((url, idx) => (
                      <div key={idx} className="w-28">
                        <ChatImageBubble src={url} alt={`Ảnh thực tế ${idx + 1}`} />
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}

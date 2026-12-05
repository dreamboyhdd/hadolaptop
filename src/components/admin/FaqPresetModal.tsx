"use client";

import React, { useEffect, useState } from "react";
import { Input, Modal, Popconfirm } from "antd";
import {
  ArrowLeft,
  Check,
  Edit3,
  FolderCog,
  Loader2,
  Plus,
  Save,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { parseJsonSafe } from "@/lib/format";

export interface FaqPair {
  question: string;
  answer: string;
}

interface FaqPresetRow {
  id: string;
  name: string;
  faqs: string;
  createdAt: string;
  updatedAt: string;
}

interface FaqPresetModalProps {
  open: boolean;
  onClose: () => void;
  onApplyPreset: (faqs: FaqPair[]) => void;
}

export function FaqPresetModal({
  open,
  onClose,
  onApplyPreset,
}: FaqPresetModalProps) {
  const [presets, setPresets] = useState<FaqPresetRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  // Form view: null = list view, "create" = create new, string id = editing
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [presetName, setPresetName] = useState("");
  const [items, setItems] = useState<FaqPair[]>([{ question: "", answer: "" }]);

  const loadPresets = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/faq-presets", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setPresets(Array.isArray(data.presets) ? data.presets : []);
      }
    } catch {
      toast.error("Không tải được danh sách bộ câu hỏi FAQ.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (open) {
      setFormOpen(false);
      setEditingId(null);
      loadPresets();
    }
  }, [open]);

  const openCreate = () => {
    setEditingId(null);
    setPresetName("");
    setItems([{ question: "", answer: "" }]);
    setFormOpen(true);
  };

  const openEdit = (preset: FaqPresetRow) => {
    const parsed = parseJsonSafe<FaqPair[]>(preset.faqs, []);
    setEditingId(preset.id);
    setPresetName(preset.name);
    setItems(parsed.length > 0 ? parsed : [{ question: "", answer: "" }]);
    setFormOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = presetName.trim();
    const cleanFaqs = items
      .map((i) => ({ question: i.question.trim(), answer: i.answer.trim() }))
      .filter((i) => i.question && i.answer);

    if (cleanName.length < 2) {
      toast.error("Vui lòng nhập tên bộ câu hỏi (tối thiểu 2 ký tự).");
      return;
    }
    if (cleanFaqs.length === 0) {
      toast.error("Vui lòng nhập ít nhất 1 cặp câu hỏi & câu trả lời đầy đủ.");
      return;
    }

    setSaving(true);
    try {
      const url = editingId
        ? `/api/admin/faq-presets/${editingId}`
        : "/api/admin/faq-presets";
      const method = editingId ? "PATCH" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: cleanName, faqs: cleanFaqs }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error(data.error || "Lưu bộ câu hỏi thất bại.");
        return;
      }

      if (editingId) {
        setPresets((prev) =>
          prev.map((p) => (p.id === editingId ? data.preset : p))
        );
        toast.success("Đã cập nhật bộ câu hỏi FAQ!");
      } else {
        setPresets((prev) => [...prev, data.preset]);
        toast.success("Đã thêm bộ câu hỏi FAQ mới!");
      }
      setFormOpen(false);
    } catch {
      toast.error("Lỗi kết nối máy chủ.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      const res = await fetch(`/api/admin/faq-presets/${id}`, {
        method: "DELETE",
      });
      if (res.ok) {
        setPresets((prev) => prev.filter((p) => p.id !== id));
        toast.success("Đã xóa bộ câu hỏi.");
      } else {
        toast.error("Không thể xóa bộ câu hỏi.");
      }
    } catch {
      toast.error("Lỗi kết nối khi xóa.");
    }
  };

  return (
    <Modal
      open={open}
      onCancel={onClose}
      footer={null}
      width={760}
      centered
      destroyOnHidden
      title={
        <div className="flex items-center gap-2 font-hud text-sm font-bold text-[var(--amber)]">
          <FolderCog className="h-4 w-4 text-[var(--cyan)]" />
          <span>Quản Lý Bộ Câu Hỏi Thường Gặp (FAQ)</span>
        </div>
      }
    >
      {formOpen ? (
        <form onSubmit={handleSave} className="space-y-4 pt-2">
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] px-3 py-1.5 text-xs text-[var(--muted)] hover:text-[var(--text)]"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> Quay lại danh sách
            </button>
            <span className="font-hud text-xs font-bold text-[var(--cyan)]">
              {editingId ? "Chỉnh sửa bộ câu hỏi" : "Tạo bộ câu hỏi mới"}
            </span>
          </div>

          <div>
            <label className="mb-1.5 block font-hud text-xs text-[var(--muted)]">
              Tên bộ câu hỏi *
            </label>
            <Input
              value={presetName}
              onChange={(e) => setPresetName(e.target.value)}
              placeholder="Ví dụ: Bộ FAQ MacBook / Ultrabook..."
            />
          </div>

          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="font-hud text-xs font-bold text-[var(--text)]">
                Danh sách câu hỏi ({items.length})
              </span>
              <button
                type="button"
                onClick={() =>
                  setItems((prev) => [...prev, { question: "", answer: "" }])
                }
                className="inline-flex items-center gap-1 rounded-lg border border-cyan-400/50 bg-cyan-500/10 px-2.5 py-1 font-hud text-[11px] text-[var(--cyan)]"
              >
                <Plus className="h-3 w-3" /> Thêm câu
              </button>
            </div>

            <div className="max-h-[45vh] space-y-2.5 overflow-y-auto pr-1">
              {items.map((item, idx) => (
                <div
                  key={idx}
                  className="rounded-xl border border-[var(--border)] bg-[var(--surface-2)]/70 p-3 space-y-2"
                >
                  <div className="flex items-center gap-2">
                    <Input
                      value={item.question}
                      onChange={(e) =>
                        setItems((prev) =>
                          prev.map((row, i) =>
                            i === idx ? { ...row, question: e.target.value } : row
                          )
                        )
                      }
                      placeholder={`Câu hỏi #${idx + 1}`}
                    />
                    {items.length > 1 && (
                      <button
                        type="button"
                        onClick={() =>
                          setItems((prev) => prev.filter((_, i) => i !== idx))
                        }
                        className="rounded p-1.5 text-[var(--red)] hover:bg-[var(--red)]/10"
                        title="Xóa câu này"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                  <Input.TextArea
                    rows={2}
                    value={item.answer}
                    onChange={(e) =>
                      setItems((prev) =>
                        prev.map((row, i) =>
                          i === idx ? { ...row, answer: e.target.value } : row
                        )
                      )
                    }
                    placeholder="Câu trả lời chi tiết..."
                  />
                </div>
              ))}
            </div>
          </div>

          <div className="flex justify-end gap-2 border-t border-[var(--border)] pt-3">
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="rounded-lg border border-[var(--border)] px-4 py-2 text-xs text-[var(--muted)]"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={saving}
              className="hud-btn-gold inline-flex items-center gap-1.5 rounded-lg px-5 py-2 font-hud text-xs uppercase disabled:opacity-50"
            >
              {saving ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Save className="h-3.5 w-3.5" />
              )}
              Lưu bộ câu hỏi
            </button>
          </div>
        </form>
      ) : (
        <div className="space-y-4 pt-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs text-[var(--muted)]">
              Chọn bộ câu hỏi để nạp nhanh vào bài viết đang đăng, hoặc thêm/sửa/xóa bộ mẫu.
            </p>
            <button
              type="button"
              onClick={openCreate}
              className="hud-btn-gold inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 font-hud text-xs uppercase"
            >
              <Plus className="h-3.5 w-3.5" /> Thêm bộ câu hỏi
            </button>
          </div>

          {loading ? (
            <div className="flex items-center justify-center py-10 text-xs text-[var(--muted)] gap-2">
              <Loader2 className="h-4 w-4 animate-spin text-[var(--cyan)]" />
              Đang tải danh sách bộ câu hỏi...
            </div>
          ) : presets.length === 0 ? (
            <div className="rounded-xl border border-[var(--border)] p-8 text-center text-xs text-[var(--muted)]">
              Chưa có bộ câu hỏi nào. Hãy bấm &ldquo;Thêm bộ câu hỏi&rdquo; để tạo mới.
            </div>
          ) : (
            <div className="max-h-[55vh] space-y-3 overflow-y-auto pr-1">
              {presets.map((preset) => {
                const parsedFaqs = parseJsonSafe<FaqPair[]>(preset.faqs, []);
                return (
                  <div
                    key={preset.id}
                    className="rounded-xl border border-[var(--border)] bg-[var(--surface-2)]/65 p-3.5 space-y-2.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <h3 className="font-hud text-sm font-bold text-[var(--text)] truncate">
                          {preset.name}
                        </h3>
                        <span className="rounded-full border border-cyan-400/40 bg-cyan-500/12 px-2 py-0.5 font-hud text-[10px] font-bold text-[var(--cyan)]">
                          {parsedFaqs.length} câu
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            onApplyPreset(parsedFaqs);
                            onClose();
                          }}
                          className="inline-flex items-center gap-1 rounded-lg border border-emerald-400/50 bg-emerald-500/15 px-3 py-1 font-hud text-[11px] font-bold text-[var(--teal)] hover:bg-emerald-500/25"
                        >
                          <Check className="h-3.5 w-3.5" /> Áp dụng vào bài
                        </button>
                        <button
                          type="button"
                          onClick={() => openEdit(preset)}
                          className="inline-flex items-center gap-1 rounded-lg border border-[var(--amber)]/50 bg-[var(--amber)]/10 px-2.5 py-1 font-hud text-[11px] text-[var(--amber)]"
                        >
                          <Edit3 className="h-3 w-3" /> Sửa
                        </button>
                        <Popconfirm
                          title="Xóa bộ câu hỏi này?"
                          okText="Xóa"
                          cancelText="Hủy"
                          okButtonProps={{ danger: true }}
                          onConfirm={() => handleDelete(preset.id)}
                        >
                          <button
                            type="button"
                            className="rounded-lg border border-[var(--red)]/40 bg-[var(--red)]/10 p-1.5 text-[var(--red)] hover:bg-[var(--red)]/20"
                            title="Xóa bộ câu hỏi"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </Popconfirm>
                      </div>
                    </div>

                    <div className="space-y-1 text-xs text-[var(--muted)]">
                      {parsedFaqs.slice(0, 4).map((q, i) => (
                        <div key={i} className="truncate">
                          <span className="font-semibold text-[var(--text)]">
                            {i + 1}. {q.question}
                          </span>
                        </div>
                      ))}
                      {parsedFaqs.length > 4 && (
                        <div className="text-[11px] italic">
                          ...và {parsedFaqs.length - 4} câu hỏi khác
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </Modal>
  );
}

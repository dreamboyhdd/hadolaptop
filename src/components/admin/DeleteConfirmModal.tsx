"use client";

import React from "react";
import { Modal } from "antd";
import { AlertTriangle } from "lucide-react";

interface DeleteConfirmModalProps {
  open: boolean;
  title: string;
  description: string;
  loading?: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

export function DeleteConfirmModal({
  open,
  title,
  description,
  loading = false,
  onCancel,
  onConfirm,
}: DeleteConfirmModalProps) {
  return (
    <Modal
      open={open}
      centered
      destroyOnHidden
      mask={{ closable: !loading }}
      closable={!loading}
      onCancel={onCancel}
      onOk={onConfirm}
      confirmLoading={loading}
      okText="Xác nhận xóa"
      cancelText="Hủy bỏ"
      okButtonProps={{ danger: true }}
      title={
        <div className="flex items-center gap-2.5 text-[var(--red)]">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-red-500/40 bg-red-500/15">
            <AlertTriangle className="h-4 w-4" />
          </span>
          <span className="font-hud text-sm font-bold text-[var(--text)]">
            {title}
          </span>
        </div>
      }
    >
      <p className="py-2 text-xs sm:text-sm leading-relaxed text-[var(--muted)]">
        {description}
      </p>
    </Modal>
  );
}

"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Input, Modal, Select, Switch, Table, Tag } from "antd";
import type { ColumnsType } from "antd/es/table";
import {
  History,
  KeyRound,
  Plus,
  RefreshCw,
  ShieldCheck,
  Trash2,
  UserCheck,
  UserPlus,
  Users,
} from "lucide-react";
import {
  ADMIN_ROLE_META,
  normalizeAdminRole,
  type AdminRole,
} from "@/lib/admin-rbac";
import { formatDateTimeVi } from "@/lib/format";

interface StaffRow {
  id: string;
  username: string;
  displayName: string;
  role: string;
  isActive: boolean;
  lastLoginAt: string | null;
  createdAt: string;
}

interface AuditLogRow {
  id: string;
  adminId: string;
  adminUsername: string;
  adminRole: string;
  action: string;
  target: string;
  detail: string;
  createdAt: string;
}

export function AdminStaffPanel({
  currentUsername,
  notify,
}: {
  currentUsername: string;
  notify: (type: "ok" | "err", msg: string) => void;
}) {
  const [staff, setStaff] = useState<StaffRow[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [createOpen, setCreateOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const [newForm, setNewForm] = useState({
    username: "",
    password: "",
    displayName: "",
    role: "SALES" as AdminRole,
  });
  const [resetTarget, setResetTarget] = useState<StaffRow | null>(null);
  const [resetPassword, setResetPassword] = useState("");
  const [savingId, setSavingId] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/staff");
      const data = await res.json();
      if (!res.ok) {
        notify("err", data.error || "Không thể tải danh sách nhân viên.");
      } else {
        setStaff(data.staff || []);
        setAuditLogs(data.auditLogs || []);
      }
    } catch {
      notify("err", "Lỗi kết nối máy chủ.");
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleCreateStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    try {
      const res = await fetch("/api/admin/staff", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newForm),
      });
      const data = await res.json();
      if (!res.ok) {
        notify("err", data.error || "Không thể tạo tài khoản.");
      } else {
        notify("ok", `Đã tạo tài khoản ${data.staff.username} (${data.staff.role})!`);
        setCreateOpen(false);
        setNewForm({ username: "", password: "", displayName: "", role: "SALES" });
        await loadData();
      }
    } catch {
      notify("err", "Lỗi kết nối máy chủ.");
    } finally {
      setCreating(false);
    }
  };

  const handleUpdateStaff = async (
    id: string,
    payload: { role?: AdminRole; isActive?: boolean; newPassword?: string }
  ) => {
    setSavingId(id);
    try {
      const res = await fetch(`/api/admin/staff/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        notify("err", data.error || "Không thể cập nhật.");
      } else {
        notify("ok", "Đã cập nhật quyền nhân viên!");
        await loadData();
      }
    } catch {
      notify("err", "Lỗi kết nối.");
    } finally {
      setSavingId(null);
    }
  };

  const handleDeleteStaff = async (row: StaffRow) => {
    if (!confirm(`Xóa vĩnh viễn tài khoản "${row.username}"?`)) return;
    setSavingId(row.id);
    try {
      const res = await fetch(`/api/admin/staff/${row.id}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok) {
        notify("err", data.error || "Không thể xóa tài khoản.");
      } else {
        notify("ok", `Đã xóa tài khoản ${row.username}`);
        await loadData();
      }
    } catch {
      notify("err", "Lỗi kết nối.");
    } finally {
      setSavingId(null);
    }
  };

  const staffColumns: ColumnsType<StaffRow> = [
    {
      title: "Tài khoản",
      key: "username",
      render: (_, row) => (
        <div>
          <div className="font-hud text-xs font-bold text-[var(--text)] flex items-center gap-1.5">
            {row.displayName}
            {row.username === currentUsername && (
              <Tag color="gold" className="!m-0 !text-[10px]">Bạn</Tag>
            )}
          </div>
          <div className="text-[11px] text-[var(--cyan)]">@{row.username}</div>
        </div>
      ),
    },
    {
      title: "Vai trò phân quyền",
      key: "role",
      width: 210,
      render: (_, row) => (
        <Select
          size="small"
          className="!w-full"
          disabled={savingId === row.id || row.username === currentUsername}
          value={normalizeAdminRole(row.role)}
          onChange={(val) => handleUpdateStaff(row.id, { role: val })}
          options={[
            { value: "OWNER", label: "Chủ shop (Toàn quyền)" },
            { value: "SALES", label: "Bán hàng & CSKH" },
            { value: "TECH", label: "Kỹ thuật viên" },
            { value: "CONTENT", label: "Content & SEO" },
          ]}
        />
      ),
    },
    {
      title: "Trạng thái",
      key: "isActive",
      width: 130,
      render: (_, row) => (
        <div className="flex items-center gap-2">
          <Switch
            size="small"
            checked={row.isActive}
            disabled={savingId === row.id || row.username === currentUsername}
            onChange={(checked) => handleUpdateStaff(row.id, { isActive: checked })}
          />
          <span className={`text-xs font-semibold ${row.isActive ? "text-emerald-400" : "text-rose-400"}`}>
            {row.isActive ? "Hoạt động" : "Đã khóa"}
          </span>
        </div>
      ),
    },
    {
      title: "Đăng nhập gần nhất",
      key: "lastLoginAt",
      render: (_, row) => (
        <span className="text-xs text-[var(--muted)]">
          {row.lastLoginAt ? formatDateTimeVi(row.lastLoginAt) : "Chưa đăng nhập"}
        </span>
      ),
    },
    {
      title: "Thao tác",
      key: "actions",
      align: "right",
      render: (_, row) => (
        <div className="flex items-center justify-end gap-1.5">
          <button
            type="button"
            onClick={() => {
              setResetTarget(row);
              setResetPassword("");
            }}
            className="inline-flex items-center gap-1 rounded-lg border border-cyan-400/45 bg-cyan-500/10 px-2.5 py-1 font-hud text-[11px] font-bold text-[var(--cyan)] hover:bg-cyan-500/20 cursor-pointer"
          >
            <KeyRound className="h-3 w-3" /> Đổi MK
          </button>
          {row.username !== currentUsername && (
            <button
              type="button"
              onClick={() => handleDeleteStaff(row)}
              aria-label={`Xóa ${row.username}`}
              className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-red-500/40 bg-red-500/10 text-red-400 hover:bg-red-500/20 cursor-pointer"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      ),
    },
  ];

  const auditColumns: ColumnsType<AuditLogRow> = [
    {
      title: "Thời gian",
      dataIndex: "createdAt",
      width: 150,
      render: (val: string) => (
        <span className="text-[11px] text-[var(--muted)]">{formatDateTimeVi(val)}</span>
      ),
    },
    {
      title: "Nhân viên",
      key: "admin",
      width: 160,
      render: (_, r) => (
        <div className="text-xs">
          <strong className="text-[var(--text)]">@{r.adminUsername}</strong>{" "}
          <Tag className="!m-0 !text-[10px]">{r.adminRole}</Tag>
        </div>
      ),
    },
    {
      title: "Hành động",
      dataIndex: "action",
      width: 150,
      render: (val: string) => <Tag color="cyan">{val}</Tag>,
    },
    {
      title: "Đối tượng & Chi tiết",
      key: "detail",
      render: (_, r) => (
        <div className="text-xs text-[var(--muted)]">
          {r.target && <strong className="text-[var(--amber)] mr-1.5">{r.target}</strong>}
          <span>{r.detail}</span>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-hud text-lg font-bold text-[var(--text)] flex items-center gap-2">
            <Users className="h-5 w-5 text-[var(--amber)]" />
            Quản lý Nhân viên &amp; Phân quyền (RBAC)
          </h2>
          <p className="text-xs text-[var(--muted)] mt-0.5">
            Tạo tài khoản admin riêng cho từng nhân viên, giới hạn tab truy cập và theo dõi nhật ký thao tác.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="hud-btn-gold hud-chamfer-sm inline-flex items-center gap-1.5 px-3.5 py-2 font-hud text-xs font-bold uppercase cursor-pointer"
          >
            <UserPlus className="h-4 w-4" />
            Thêm nhân viên
          </button>
          <button
            type="button"
            onClick={loadData}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-400/45 bg-cyan-500/12 px-3 py-1.5 font-hud text-xs font-bold text-[var(--cyan)] hover:bg-cyan-500/20 cursor-pointer"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
            Tải lại
          </button>
        </div>
      </div>

      {/* Role Matrix */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
        {(Object.keys(ADMIN_ROLE_META) as AdminRole[]).map((roleKey) => {
          const meta = ADMIN_ROLE_META[roleKey];
          return (
            <div key={roleKey} className="hud-frame hud-chamfer p-3.5 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="font-hud text-xs font-bold text-[var(--amber)] flex items-center gap-1.5">
                  <ShieldCheck className="h-4 w-4 text-[var(--cyan)]" />
                  {meta.label}
                </span>
                <Tag color={meta.badgeColor} className="!m-0 !text-[10px]">
                  {meta.role}
                </Tag>
              </div>
              <p className="text-[11px] text-[var(--muted)] leading-relaxed">
                {meta.description}
              </p>
              <div className="flex flex-wrap gap-1 pt-1 text-[10px]">
                <Tag color={meta.canViewProfit ? "green" : "default"}>
                  {meta.canViewProfit ? "✓ Xem lãi" : "✗ Ẩn giá vốn/lãi"}
                </Tag>
                <Tag color={meta.canDeleteCritical ? "green" : "default"}>
                  {meta.canDeleteCritical ? "✓ Xóa đơn" : "✗ Không xóa đơn"}
                </Tag>
              </div>
            </div>
          );
        })}
      </div>

      {/* Staff Table */}
      <div className="hud-frame hud-chamfer p-4 space-y-3">
        <div className="font-hud text-xs font-bold uppercase text-[var(--cyan)] flex items-center gap-1.5">
          <UserCheck className="h-4 w-4" />
          Danh sách tài khoản quản trị ({staff.length})
        </div>
        <Table<StaffRow>
          rowKey="id"
          loading={loading}
          columns={staffColumns}
          dataSource={staff}
          pagination={false}
          scroll={{ x: 680 }}
        />
      </div>

      {/* Audit Log Table */}
      <div className="hud-frame hud-chamfer p-4 space-y-3">
        <div className="font-hud text-xs font-bold uppercase text-[var(--amber)] flex items-center gap-1.5">
          <History className="h-4 w-4" />
          Nhật ký thao tác gần nhất ({auditLogs.length})
        </div>
        <Table<AuditLogRow>
          rowKey="id"
          loading={loading}
          columns={auditColumns}
          dataSource={auditLogs}
          pagination={{ pageSize: 10 }}
          scroll={{ x: 680 }}
        />
      </div>

      {/* Create Staff Modal */}
      <Modal
        open={createOpen}
        onCancel={() => setCreateOpen(false)}
        footer={null}
        title={
          <span className="font-hud text-sm font-bold text-[var(--amber)]">
            Tạo tài khoản nhân viên Admin
          </span>
        }
      >
        <form onSubmit={handleCreateStaff} className="space-y-3 pt-2 text-xs">
          <div className="space-y-1">
            <label className="font-bold text-[var(--text)]">Tên hiển thị *</label>
            <Input
              required
              value={newForm.displayName}
              onChange={(e) => setNewForm((p) => ({ ...p, displayName: e.target.value }))}
              placeholder="VD: Minh (Bán hàng)"
            />
          </div>
          <div className="space-y-1">
            <label className="font-bold text-[var(--text)]">Tên đăng nhập *</label>
            <Input
              required
              value={newForm.username}
              onChange={(e) => setNewForm((p) => ({ ...p, username: e.target.value }))}
              placeholder="VD: minh.sales"
            />
          </div>
          <div className="space-y-1">
            <label className="font-bold text-[var(--text)]">Mật khẩu khởi tạo *</label>
            <Input.Password
              required
              value={newForm.password}
              onChange={(e) => setNewForm((p) => ({ ...p, password: e.target.value }))}
              placeholder="Tối thiểu 6 ký tự"
            />
          </div>
          <div className="space-y-1">
            <label className="font-bold text-[var(--text)]">Vai trò phân quyền *</label>
            <Select
              className="!w-full"
              value={newForm.role}
              onChange={(val) => setNewForm((p) => ({ ...p, role: val }))}
              options={[
                { value: "SALES", label: "Bán hàng & CSKH (SALES)" },
                { value: "TECH", label: "Kỹ thuật viên (TECH)" },
                { value: "CONTENT", label: "Content & SEO (CONTENT)" },
                { value: "OWNER", label: "Chủ shop — Toàn quyền (OWNER)" },
              ]}
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setCreateOpen(false)}
              className="rounded-lg border border-[var(--border)] px-4 py-2 font-hud text-xs font-bold text-[var(--muted)]"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={creating}
              className="hud-btn-gold hud-chamfer-sm inline-flex items-center gap-1.5 px-4 py-2 font-hud text-xs font-bold uppercase disabled:opacity-60"
            >
              <Plus className="h-3.5 w-3.5" />
              {creating ? "Đang tạo..." : "Tạo tài khoản"}
            </button>
          </div>
        </form>
      </Modal>

      {/* Reset Password Modal */}
      <Modal
        open={Boolean(resetTarget)}
        onCancel={() => setResetTarget(null)}
        footer={null}
        title={
          <span className="font-hud text-sm font-bold text-[var(--cyan)]">
            Đặt lại mật khẩu cho @{resetTarget?.username}
          </span>
        }
      >
        <div className="space-y-3 pt-2 text-xs">
          <Input.Password
            value={resetPassword}
            onChange={(e) => setResetPassword(e.target.value)}
            placeholder="Nhập mật khẩu mới (tối thiểu 6 ký tự)"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setResetTarget(null)}
              className="rounded-lg border border-[var(--border)] px-4 py-2 font-hud text-xs font-bold text-[var(--muted)]"
            >
              Hủy
            </button>
            <button
              type="button"
              onClick={async () => {
                if (!resetTarget || resetPassword.length < 6) {
                  notify("err", "Mật khẩu mới tối thiểu 6 ký tự.");
                  return;
                }
                await handleUpdateStaff(resetTarget.id, { newPassword: resetPassword });
                setResetTarget(null);
              }}
              className="hud-btn-gold hud-chamfer-sm px-4 py-2 font-hud text-xs font-bold uppercase"
            >
              Lưu mật khẩu mới
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

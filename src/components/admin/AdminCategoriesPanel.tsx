"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { Input, Table, Tag } from "antd";
import type { ColumnsType } from "antd/es/table";
import {
  Edit3,
  ExternalLink,
  FolderTree,
  Laptop,
  Plus,
  Search,
  Trash2,
} from "lucide-react";
import { BulkSelectionBar } from "./BulkSelectionBar";
import { DeleteConfirmModal } from "./DeleteConfirmModal";

export interface AdminCategoryRow {
  id: string;
  name: string;
  slug: string;
  badgeLabel: string;
  description?: string;
  sortOrder?: number;
  _count?: { laptops: number };
}

export function AdminCategoriesPanel({
  categories,
  onNewCategory,
  onEditCategory,
  onDeleteCategory,
  onCategoriesDeleted,
  notify,
}: {
  categories: AdminCategoryRow[];
  onNewCategory: () => void;
  onEditCategory: (cat: AdminCategoryRow) => void;
  onDeleteCategory: (id: string) => void;
  onCategoriesDeleted: (deletedIds: string[]) => void;
  notify: (type: "ok" | "err", msg: string) => void;
}) {
  const [search, setSearch] = useState("");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [bulkDeleteOpen, setBulkDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const filteredCategories = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = q
      ? categories.filter((c) =>
          `${c.name} ${c.slug} ${c.badgeLabel} ${c.description || ""}`
            .toLowerCase()
            .includes(q)
        )
      : categories;
    return [...list].sort(
      (a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0)
    );
  }, [categories, search]);

  const totalAssignedLaptops = useMemo(
    () => categories.reduce((sum, c) => sum + (c._count?.laptops ?? 0), 0),
    [categories]
  );

  const handleConfirmBulkDelete = async () => {
    if (selectedIds.length === 0) return;
    setDeleting(true);
    try {
      const res = await fetch("/api/admin/categories/bulk-delete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ ids: selectedIds }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        notify("err", data?.error || "Không thể xóa hàng loạt danh mục.");
        return;
      }
      notify(
        "ok",
        `Đã xóa ${data?.deletedCount ?? selectedIds.length} danh mục trống.`
      );
      onCategoriesDeleted(selectedIds);
      setSelectedIds([]);
      setBulkDeleteOpen(false);
    } catch {
      notify("err", "Lỗi kết nối khi xóa hàng loạt danh mục.");
    } finally {
      setDeleting(false);
    }
  };

  const [tablePage, setTablePage] = useState(1);
  const [tablePageSize, setTablePageSize] = useState(15);

  const columns: ColumnsType<AdminCategoryRow> = [
    {
      title: "STT",
      key: "stt",
      width: 24,
      align: "center",
      className: "admin-stt-col",
      render: (_, __, idx) => (
        <span className="font-hud text-xs font-semibold text-[var(--muted)]">
          {(tablePage - 1) * tablePageSize + idx + 1}
        </span>
      ),
    },
    {
      title: "Thứ tự",
      dataIndex: "sortOrder",
      key: "sortOrder",
      width: 90,
      align: "center",
      sorter: (a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0),
      render: (val?: number) => (
        <span className="font-hud text-xs font-bold text-[var(--muted)]">
          #{val ?? 0}
        </span>
      ),
    },
    {
      title: "Danh mục & Slug",
      key: "name",
      width: 260,
      sorter: (a, b) => a.name.localeCompare(b.name, "vi"),
      render: (_, cat) => (
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Tag color="cyan" className="!m-0 font-hud text-[10px] font-bold">
              {cat.badgeLabel}
            </Tag>
            <span className="font-bold text-sm text-[var(--text)]">
              {cat.name}
            </span>
          </div>
          <div className="font-mono text-[11px] text-[var(--cyan)]">
            /{cat.slug}
          </div>
        </div>
      ),
    },
    {
      title: "Mô tả",
      dataIndex: "description",
      key: "description",
      render: (val?: string) => (
        <span className="text-xs text-[var(--muted)] line-clamp-2">
          {val || "—"}
        </span>
      ),
    },
    {
      title: "Số lượng máy",
      key: "count",
      width: 130,
      align: "center",
      sorter: (a, b) => (a._count?.laptops ?? 0) - (b._count?.laptops ?? 0),
      render: (_, cat) => {
        const count = cat._count?.laptops ?? 0;
        return (
          <Tag
            color={count > 0 ? "gold" : "default"}
            className="!m-0 font-hud text-xs font-bold"
          >
            {count} máy
          </Tag>
        );
      },
    },
    {
      title: "Thao tác",
      key: "actions",
      width: 210,
      align: "right",
      render: (_, cat) => (
        <div className="flex items-center justify-end gap-1.5 whitespace-nowrap">
          <Link
            href={`/laptop?category=${cat.slug}`}
            target="_blank"
            className="inline-flex h-7 shrink-0 items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--surface-2)] px-2.5 font-hud text-[11px] text-[var(--cyan)] hover:border-cyan-400 whitespace-nowrap"
          >
            <ExternalLink className="h-3 w-3 shrink-0" /> Shop
          </Link>
          <button
            type="button"
            onClick={() => onEditCategory(cat)}
            className="inline-flex h-7 shrink-0 items-center gap-1 rounded-lg border border-amber-400/50 bg-amber-500/10 px-2.5 font-hud text-[11px] font-bold text-[var(--amber)] hover:bg-amber-500/20 cursor-pointer whitespace-nowrap"
          >
            <Edit3 className="h-3 w-3 shrink-0" /> Sửa
          </button>
          <button
            type="button"
            onClick={() => onDeleteCategory(cat.id)}
            title={
              (cat._count?.laptops ?? 0) > 0
                ? "Chỉ xóa được danh mục chưa có laptop"
                : "Xóa danh mục"
            }
            className="inline-flex items-center justify-center rounded-lg border border-red-500/40 bg-red-500/10 p-1.5 text-red-400 hover:bg-red-500/20 cursor-pointer"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-hud text-lg font-bold text-[var(--text)] flex items-center gap-2">
            <FolderTree className="h-5 w-5 text-[var(--cyan)]" />
            Quản Lý Danh Mục Laptop ({categories.length})
          </h2>
          <p className="text-xs text-[var(--muted)] mt-0.5">
            Quản lý các nhóm sản phẩm hiển thị trên thanh lọc và kệ trang chủ.
          </p>
        </div>
        <button
          type="button"
          onClick={onNewCategory}
          className="hud-btn-gold hud-chamfer-sm inline-flex items-center gap-2 px-4 py-2 font-hud text-xs uppercase cursor-pointer"
        >
          <Plus className="h-4 w-4" /> Thêm Danh Mục
        </button>
      </div>

      {/* KPI Summary */}
      <div className="grid grid-cols-2 lg:grid-cols-3 gap-3.5">
        <div className="hud-frame hud-chamfer p-3.5">
          <div className="font-hud text-xs text-[var(--muted)] flex items-center gap-1.5">
            <FolderTree className="h-3.5 w-3.5 text-[var(--cyan)]" /> Tổng danh mục
          </div>
          <div className="mt-1 font-hud text-2xl font-bold text-[var(--cyan)]">
            {categories.length}
          </div>
        </div>
        <div className="hud-frame hud-chamfer p-3.5">
          <div className="font-hud text-xs text-[var(--muted)] flex items-center gap-1.5">
            <Laptop className="h-3.5 w-3.5 text-[var(--amber)]" /> Tổng máy đã phân nhóm
          </div>
          <div className="mt-1 font-hud text-2xl font-bold text-[var(--amber)]">
            {totalAssignedLaptops}
          </div>
        </div>
        <div className="hud-frame hud-chamfer p-3.5 col-span-2 lg:col-span-1">
          <div className="font-hud text-xs text-[var(--muted)]">
            Danh mục trống (có thể xóa)
          </div>
          <div className="mt-1 font-hud text-2xl font-bold text-[var(--teal)]">
            {categories.filter((c) => (c._count?.laptops ?? 0) === 0).length}
          </div>
        </div>
      </div>

      {/* Search */}
      <div className="hud-frame rounded-xl p-3">
        <Input
          allowClear
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          prefix={<Search className="h-3.5 w-3.5 text-[var(--muted)]" />}
          placeholder="Tìm theo tên danh mục, slug, nhãn badge hoặc mô tả..."
        />
      </div>

      <BulkSelectionBar
        selectedCount={selectedIds.length}
        itemLabel="danh mục trống"
        onClear={() => setSelectedIds([])}
        onBulkDelete={() => setBulkDeleteOpen(true)}
        deleting={deleting}
      />

      {/* Table */}
      <div className="hud-frame rounded-xl overflow-hidden p-2 sm:p-3">
        <Table<AdminCategoryRow>
          rowKey="id"
          size="middle"
          columns={columns}
          dataSource={filteredCategories}
          rowSelection={{
            selectedRowKeys: selectedIds,
            onChange: (keys) => setSelectedIds(keys.map(String)),
            getCheckboxProps: (record) => ({
              disabled: (record._count?.laptops ?? 0) > 0,
            }),
          }}
          scroll={{ x: 820 }}
          pagination={{
            current: tablePage,
            pageSize: tablePageSize,
            showSizeChanger: true,
            pageSizeOptions: ["15", "30", "50"],
            showTotal: (total, range) =>
              `Hiển thị ${range[0]}–${range[1]} trong ${total} danh mục`,
            onChange: (page, size) => {
              setTablePage(page);
              if (size && size !== tablePageSize) {
                setTablePageSize(size);
                setTablePage(1);
              }
            },
          }}
          locale={{
            emptyText:
              categories.length === 0
                ? "Chưa có danh mục nào."
                : "Không tìm thấy danh mục phù hợp.",
          }}
        />
      </div>

      <DeleteConfirmModal
        open={bulkDeleteOpen}
        title={`Xóa ${selectedIds.length} danh mục trống đã chọn?`}
        description="Các danh mục trống đã chọn sẽ bị xóa vĩnh viễn."
        loading={deleting}
        onCancel={() => setBulkDeleteOpen(false)}
        onConfirm={handleConfirmBulkDelete}
      />
    </div>
  );
}

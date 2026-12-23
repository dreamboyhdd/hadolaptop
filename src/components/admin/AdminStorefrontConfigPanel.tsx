"use client";

import React, { useEffect, useState } from "react";
import { Input, Select, Switch } from "antd";
import {
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  FolderTree,
  Plus,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import {
  CatalogConditionType,
  CatalogCustomFilter,
  CatalogFilterSectionsConfig,
  CatalogPriceBucket,
  DEFAULT_CATALOG_FILTER_SECTIONS,
  DEFAULT_HOME_QUICK_PICKS,
  DEFAULT_PRICE_BUCKETS,
  parseCatalogFiltersConfig,
  parseHomeQuickPicks,
  parsePopularCategoriesConfig,
  PopularCategoriesConfig,
  QuickPickItem,
} from "@/lib/storefront-config";
import {
  DEFAULT_UPGRADE_GROUPS,
  DEFAULT_WARRANTY_POLICY,
  parseUpgradeGroupsJson,
  parseWarrantyPolicyJson,
} from "@/lib/upgrade-warranty-config";

interface CategoryMinimal {
  id: string;
  name: string;
  slug: string;
}

interface AdminStorefrontConfigPanelProps {
  categories: CategoryMinimal[];
  initialHomeQuickPicksJson?: string | null;
  initialHomePopularCategoriesJson?: string | null;
  initialCatalogFiltersJson?: string | null;
  onSaved?: (updated: {
    homeQuickPicksJson: string;
    homePopularCategoriesJson: string;
    catalogFiltersJson: string;
  }) => void;
}

const CONDITION_TYPE_OPTIONS: Array<{ value: CatalogConditionType; label: string }> = [
  { value: "brand", label: "Hãng máy (brand)" },
  { value: "ram", label: "Dung lượng RAM (ram)" },
  { value: "gpu", label: "Card đồ họa (gpu)" },
  { value: "useCase", label: "Nhu cầu sử dụng (useCase)" },
  { value: "weight", label: "Trọng lượng (weight)" },
  { value: "screenSize", label: "Kích thước màn (screenSize)" },
  { value: "panel", label: "Tấm nền màn (panel)" },
  { value: "price", label: "Khoảng giá (minPrice - maxPrice)" },
  { value: "q", label: "Từ khóa tìm kiếm (q)" },
  { value: "inStock", label: "Chỉ xem còn hàng (inStock=1)" },
];

export function AdminStorefrontConfigPanel({
  categories,
  initialHomeQuickPicksJson,
  initialHomePopularCategoriesJson,
  initialCatalogFiltersJson,
  onSaved,
}: AdminStorefrontConfigPanelProps) {
  const [quickPicks, setQuickPicks] = useState<QuickPickItem[]>(() =>
    parseHomeQuickPicks(initialHomeQuickPicksJson)
  );
  const [popularCfg, setPopularCfg] = useState<PopularCategoriesConfig>(() =>
    parsePopularCategoriesConfig(initialHomePopularCategoriesJson)
  );
  const [catalogCfg, setCatalogCfg] = useState(() =>
    parseCatalogFiltersConfig(initialCatalogFiltersJson)
  );
  const [saving, setSaving] = useState(false);

  // Add Quick Pick inputs
  const [newQpLabel, setNewQpLabel] = useState("");
  const [newQpHref, setNewQpHref] = useState("/laptop?ram=16GB");

  // Add Price Bucket inputs
  const [newPriceLabel, setNewPriceLabel] = useState("");
  const [newPriceMin, setNewPriceMin] = useState("");
  const [newPriceMax, setNewPriceMax] = useState("");

  // Add Custom Filter inputs
  const [upgradeJsonText, setUpgradeJsonText] = useState(() =>
    JSON.stringify(DEFAULT_UPGRADE_GROUPS, null, 2)
  );
  const [warrantyJsonText, setWarrantyJsonText] = useState(() =>
    JSON.stringify(DEFAULT_WARRANTY_POLICY, null, 2)
  );
  const [savingPolicy, setSavingPolicy] = useState(false);

  useEffect(() => {
    fetch("/api/settings")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        const s = d?.setting;
        if (!s) return;
        setUpgradeJsonText(
          JSON.stringify(parseUpgradeGroupsJson(s.upgradePricingJson), null, 2)
        );
        setWarrantyJsonText(
          JSON.stringify(parseWarrantyPolicyJson(s.warrantyPolicyJson), null, 2)
        );
      })
      .catch(() => undefined);
  }, []);

  const handleSaveUpgradeAndWarranty = async () => {
    try {
      JSON.parse(upgradeJsonText);
      JSON.parse(warrantyJsonText);
    } catch {
      toast.error("JSON Bảng giá hoặc Chính sách bảo hành chưa đúng định dạng.");
      return;
    }
    setSavingPolicy(true);
    try {
      const res = await fetch("/api/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          upgradePricingJson: upgradeJsonText,
          warrantyPolicyJson: warrantyJsonText,
        }),
      });
      if (res.ok) {
        toast.success("Đã lưu Bảng giá nâng cấp & Chính sách bảo hành!");
      } else {
        toast.error("Không thể lưu cấu hình.");
      }
    } catch {
      toast.error("Lỗi kết nối máy chủ.");
    } finally {
      setSavingPolicy(false);
    }
  };
  const [newCfLabel, setNewCfLabel] = useState("");
  const [newCfType, setNewCfType] = useState<CatalogConditionType>("brand");
  const [newCfValue, setNewCfValue] = useState("");
  const [newCfMinPrice, setNewCfMinPrice] = useState("");
  const [newCfMaxPrice, setNewCfMaxPrice] = useState("");

  const moveItem = <T,>(arr: T[], idx: number, dir: -1 | 1): T[] => {
    const target = idx + dir;
    if (target < 0 || target >= arr.length) return arr;
    const copy = [...arr];
    [copy[idx], copy[target]] = [copy[target], copy[idx]];
    return copy;
  };

  const handleAddQuickPick = () => {
    if (!newQpLabel.trim() || !newQpHref.trim()) {
      toast.error("Vui lòng nhập tên nút và đường dẫn lọc.");
      return;
    }
    setQuickPicks((prev) => [
      ...prev,
      {
        id: `qp-${Date.now()}`,
        label: newQpLabel.trim(),
        href: newQpHref.trim(),
        enabled: true,
      },
    ]);
    setNewQpLabel("");
  };

  const togglePopularSlug = (slug: string) => {
    setPopularCfg((prev) => {
      const exists = prev.slugs.includes(slug);
      return {
        ...prev,
        slugs: exists ? prev.slugs.filter((s) => s !== slug) : [...prev.slugs, slug],
      };
    });
  };

  const handleAddPriceBucket = () => {
    if (!newPriceLabel.trim()) {
      toast.error("Vui lòng nhập tên khoảng giá.");
      return;
    }
    const item: CatalogPriceBucket = {
      id: `pb-${Date.now()}`,
      label: newPriceLabel.trim(),
      min: newPriceMin.trim(),
      max: newPriceMax.trim(),
      enabled: true,
    };
    setCatalogCfg((prev) => ({
      ...prev,
      priceBuckets: [...prev.priceBuckets, item],
    }));
    setNewPriceLabel("");
    setNewPriceMin("");
    setNewPriceMax("");
  };

  const handleAddCustomFilter = () => {
    if (!newCfLabel.trim()) {
      toast.error("Vui lòng nhập tên bộ lọc.");
      return;
    }
    if (newCfType !== "inStock" && newCfType !== "price" && !newCfValue.trim()) {
      toast.error("Vui lòng nhập giá trị điều kiện lọc.");
      return;
    }
    const item: CatalogCustomFilter = {
      id: `cf-${Date.now()}`,
      label: newCfLabel.trim(),
      conditionType: newCfType,
      value: newCfType === "inStock" ? "1" : newCfValue.trim(),
      minPrice: newCfType === "price" ? newCfMinPrice.trim() : "",
      maxPrice: newCfType === "price" ? newCfMaxPrice.trim() : "",
      enabled: true,
    };
    setCatalogCfg((prev) => ({
      ...prev,
      customFilters: [...prev.customFilters, item],
    }));
    setNewCfLabel("");
    setNewCfValue("");
    setNewCfMinPrice("");
    setNewCfMaxPrice("");
  };

  const handleSaveAll = async () => {
    setSaving(true);
    try {
      const payload = {
        homeQuickPicksJson: JSON.stringify(quickPicks),
        homePopularCategoriesJson: JSON.stringify(popularCfg),
        catalogFiltersJson: JSON.stringify(catalogCfg),
      };
      const res = await fetch("/api/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        const d = await res.json().catch(() => null);
        toast.error(d?.error || "Không thể lưu cấu hình hiển thị");
        return;
      }
      onSaved?.(payload);
      toast.success("Đã lưu cấu hình Chọn nhanh, Danh mục phổ biến & Bộ lọc Kho máy!");
    } catch {
      toast.error("Lỗi kết nối khi lưu cấu hình");
    } finally {
      setSaving(false);
    }
  };

  const orderedPopularCategories = [
    ...popularCfg.slugs
      .map((s) => categories.find((c) => c.slug === s))
      .filter((c): c is CategoryMinimal => Boolean(c)),
    ...categories.filter((c) => !popularCfg.slugs.includes(c.slug)),
  ];

  return (
    <div className="space-y-5">
      {/* 1. Chọn nhanh ở Trang chủ */}
      <div className="hud-frame p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-hud text-sm font-bold text-[var(--amber)] flex items-center gap-2">
              <Sparkles className="h-4 w-4" />
              Quản lý mục &ldquo;Chọn nhanh:&rdquo; ở Trang chủ ({quickPicks.length})
            </h3>
            <p className="text-xs text-[var(--muted)] mt-0.5">
              Thêm, sửa, bật/tắt hoặc sắp xếp thứ tự các nút lọc nhanh ngay dưới lưới Laptop trang chủ.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setQuickPicks(DEFAULT_HOME_QUICK_PICKS)}
            className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] px-2.5 py-1 text-xs text-[var(--muted)] hover:text-[var(--cyan)]"
          >
            <RotateCcw className="h-3 w-3" /> Khôi phục mặc định
          </button>
        </div>

        <div className="space-y-2">
          {quickPicks.map((item, idx) => (
            <div
              key={item.id}
              className="grid grid-cols-1 md:grid-cols-12 gap-2 items-center rounded-xl border border-[var(--border)] bg-[var(--surface-2)]/70 p-2.5"
            >
              <div className="md:col-span-4">
                <Input
                  size="small"
                  value={item.label}
                  onChange={(e) =>
                    setQuickPicks((prev) =>
                      prev.map((q) => (q.id === item.id ? { ...q, label: e.target.value } : q))
                    )
                  }
                  placeholder="Tên nút..."
                />
              </div>
              <div className="md:col-span-5">
                <Input
                  size="small"
                  value={item.href}
                  onChange={(e) =>
                    setQuickPicks((prev) =>
                      prev.map((q) => (q.id === item.id ? { ...q, href: e.target.value } : q))
                    )
                  }
                  placeholder="/laptop?..."
                />
              </div>
              <div className="md:col-span-3 flex items-center justify-end gap-1.5">
                <Switch
                  size="small"
                  checked={item.enabled}
                  onChange={(checked) =>
                    setQuickPicks((prev) =>
                      prev.map((q) => (q.id === item.id ? { ...q, enabled: checked } : q))
                    )
                  }
                />
                <button
                  type="button"
                  disabled={idx === 0}
                  onClick={() => setQuickPicks((prev) => moveItem(prev, idx, -1))}
                  className="rounded border border-[var(--border)] p-1 text-[var(--muted)] hover:text-[var(--cyan)] disabled:opacity-35"
                >
                  <ArrowUp className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  disabled={idx === quickPicks.length - 1}
                  onClick={() => setQuickPicks((prev) => moveItem(prev, idx, 1))}
                  className="rounded border border-[var(--border)] p-1 text-[var(--muted)] hover:text-[var(--cyan)] disabled:opacity-35"
                >
                  <ArrowDown className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setQuickPicks((prev) => prev.filter((q) => q.id !== item.id))
                  }
                  className="rounded border border-red-500/40 bg-red-500/10 p-1 text-red-400"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-2 pt-1">
          <div className="md:col-span-4">
            <Input
              value={newQpLabel}
              onChange={(e) => setNewQpLabel(e.target.value)}
              placeholder="Tên nút mới (vd: ThinkPad giá tốt)"
            />
          </div>
          <div className="md:col-span-6">
            <Input
              value={newQpHref}
              onChange={(e) => setNewQpHref(e.target.value)}
              placeholder="Đường dẫn lọc (vd: /laptop?brand=Lenovo)"
            />
          </div>
          <div className="md:col-span-2">
            <button
              type="button"
              onClick={handleAddQuickPick}
              className="w-full inline-flex items-center justify-center gap-1 rounded-lg border border-cyan-400/50 bg-cyan-500/15 px-3 py-1.5 font-hud text-xs font-bold text-[var(--cyan)] hover:bg-cyan-500/25"
            >
              <Plus className="h-3.5 w-3.5" /> Thêm nút
            </button>
          </div>
        </div>
      </div>

      {/* 2. Danh mục phổ biến ở Trang chủ */}
      <div className="hud-frame p-4 sm:p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-hud text-sm font-bold text-[var(--cyan)] flex items-center gap-2">
              <FolderTree className="h-4 w-4" />
              Quản lý hiển thị &ldquo;Danh mục phổ biến&rdquo; ở Trang chủ
            </h3>
            <p className="text-xs text-[var(--muted)] mt-0.5">
              Bật/tắt khối Danh mục phổ biến và chọn những danh mục hiển thị (nếu không tick mục nào sẽ tự lấy 6 danh mục đầu).
            </p>
          </div>
          <label className="flex items-center gap-2 text-xs font-hud text-[var(--text)]">
            <span>Hiển thị ở trang chủ:</span>
            <Switch
              checked={popularCfg.showSection}
              onChange={(checked) =>
                setPopularCfg((prev) => ({ ...prev, showSection: checked }))
              }
            />
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
          {orderedPopularCategories.map((cat) => {
            const isChecked = popularCfg.slugs.includes(cat.slug);
            const selectedIdx = popularCfg.slugs.indexOf(cat.slug);
            return (
              <div
                key={cat.id}
                className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs ${
                  isChecked
                    ? "border-cyan-400/60 bg-cyan-500/10 text-[var(--text)]"
                    : "border-[var(--border)] bg-[var(--surface-2)]/60 text-[var(--muted)]"
                }`}
              >
                <label className="flex items-center gap-2 cursor-pointer flex-1 min-w-0">
                  <input
                    type="checkbox"
                    checked={isChecked}
                    onChange={() => togglePopularSlug(cat.slug)}
                    className="h-4 w-4 accent-cyan-400"
                  />
                  <span className="truncate font-semibold">{cat.name}</span>
                </label>
                {isChecked && (
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      disabled={selectedIdx <= 0}
                      onClick={() =>
                        setPopularCfg((prev) => ({
                          ...prev,
                          slugs: moveItem(prev.slugs, selectedIdx, -1),
                        }))
                      }
                      className="rounded border border-[var(--border)] p-0.5 hover:text-[var(--cyan)] disabled:opacity-35"
                    >
                      <ArrowUp className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      disabled={selectedIdx >= popularCfg.slugs.length - 1}
                      onClick={() =>
                        setPopularCfg((prev) => ({
                          ...prev,
                          slugs: moveItem(prev.slugs, selectedIdx, 1),
                        }))
                      }
                      className="rounded border border-[var(--border)] p-0.5 hover:text-[var(--cyan)] disabled:opacity-35"
                    >
                      <ArrowDown className="h-3 w-3" />
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* 3. Bộ lọc Kho Laptop Đang Bán */}
      <div className="hud-frame p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-hud text-sm font-bold text-emerald-300 flex items-center gap-2">
              <SlidersHorizontal className="h-4 w-4" />
              Quản lý Bộ lọc &ldquo;Kho Laptop Đang Bán&rdquo; (/laptop)
            </h3>
            <p className="text-xs text-[var(--muted)] mt-0.5">
              Thêm mới, chỉnh sửa hoặc bật/tắt các khoảng giá &amp; bộ lọc điều kiện hiển thị trên trang Kho Laptop.
            </p>
          </div>
          <button
            type="button"
            onClick={() =>
              setCatalogCfg({
                priceBuckets: DEFAULT_PRICE_BUCKETS,
                customFilters: [],
                sections: { ...DEFAULT_CATALOG_FILTER_SECTIONS },
              })
            }
            className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] px-2.5 py-1 text-xs text-[var(--muted)] hover:text-[var(--cyan)]"
          >
            <RotateCcw className="h-3 w-3" /> Mặc định bộ lọc
          </button>
        </div>

        {/* Tùy chỉnh bật/tắt các nhóm bộ lọc */}
        <div className="space-y-2.5 rounded-xl border border-[var(--border)] bg-[var(--surface-2)]/40 p-3.5">
          <div className="font-hud text-xs font-bold text-[var(--cyan)]">
            0. Bật / Tắt các nhóm bộ lọc trên trang /laptop (Tối giản giao diện)
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
            {(
              [
                { key: "showCategories", label: "Hiện dải Danh mục" },
                { key: "hideEmptyCategories", label: "Ẩn danh mục 0 máy" },
                { key: "showPriceBuckets", label: "Hiện dải Tầm giá" },
                { key: "showQuickSpecs", label: "Hiện RAM 16GB / RTX / Sale" },
                { key: "showBrandRow", label: "Hiện dải lọc Hãng" },
                { key: "showUseCases", label: "Hiện 4 thẻ Tác vụ sử dụng" },
                { key: "showAdvancedRow", label: "Hiện Bộ lọc Nâng cao (Nặng/Màn)" },
              ] as Array<{ key: keyof CatalogFilterSectionsConfig; label: string }>
            ).map((item) => (
              <label
                key={item.key}
                className="flex items-center justify-between gap-2 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-xs text-[var(--text)] cursor-pointer"
              >
                <span className="truncate">{item.label}</span>
                <Switch
                  size="small"
                  checked={Boolean(catalogCfg.sections?.[item.key])}
                  onChange={(checked) =>
                    setCatalogCfg((prev) => ({
                      ...prev,
                      sections: {
                        ...DEFAULT_CATALOG_FILTER_SECTIONS,
                        ...(prev.sections || {}),
                        [item.key]: checked,
                      },
                    }))
                  }
                />
              </label>
            ))}
          </div>
        </div>

        {/* Khoảng giá */}
        <div className="space-y-2">
          <div className="font-hud text-xs font-bold text-[var(--amber)]">
            A. Bộ lọc Khoảng giá ({catalogCfg.priceBuckets.length})
          </div>
          {catalogCfg.priceBuckets.map((pb) => (
            <div
              key={pb.id}
              className="grid grid-cols-1 md:grid-cols-12 gap-2 items-center rounded-xl border border-[var(--border)] bg-[var(--surface-2)]/70 p-2.5"
            >
              <div className="md:col-span-4">
                <Input
                  size="small"
                  value={pb.label}
                  onChange={(e) =>
                    setCatalogCfg((prev) => ({
                      ...prev,
                      priceBuckets: prev.priceBuckets.map((x) =>
                        x.id === pb.id ? { ...x, label: e.target.value } : x
                      ),
                    }))
                  }
                  placeholder="Nhãn khoảng giá"
                />
              </div>
              <div className="md:col-span-3">
                <Input
                  size="small"
                  value={pb.min}
                  onChange={(e) =>
                    setCatalogCfg((prev) => ({
                      ...prev,
                      priceBuckets: prev.priceBuckets.map((x) =>
                        x.id === pb.id ? { ...x, min: e.target.value } : x
                      ),
                    }))
                  }
                  placeholder="Giá từ (VNĐ)"
                />
              </div>
              <div className="md:col-span-3">
                <Input
                  size="small"
                  value={pb.max}
                  onChange={(e) =>
                    setCatalogCfg((prev) => ({
                      ...prev,
                      priceBuckets: prev.priceBuckets.map((x) =>
                        x.id === pb.id ? { ...x, max: e.target.value } : x
                      ),
                    }))
                  }
                  placeholder="Giá đến (VNĐ)"
                />
              </div>
              <div className="md:col-span-2 flex items-center justify-end gap-1.5">
                <Switch
                  size="small"
                  checked={pb.enabled}
                  onChange={(checked) =>
                    setCatalogCfg((prev) => ({
                      ...prev,
                      priceBuckets: prev.priceBuckets.map((x) =>
                        x.id === pb.id ? { ...x, enabled: checked } : x
                      ),
                    }))
                  }
                />
                <button
                  type="button"
                  onClick={() =>
                    setCatalogCfg((prev) => ({
                      ...prev,
                      priceBuckets: prev.priceBuckets.filter((x) => x.id !== pb.id),
                    }))
                  }
                  className="rounded border border-red-500/40 bg-red-500/10 p-1 text-red-400"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}

          <div className="grid grid-cols-1 md:grid-cols-12 gap-2">
            <div className="md:col-span-4">
              <Input
                value={newPriceLabel}
                onChange={(e) => setNewPriceLabel(e.target.value)}
                placeholder="Tên khoảng giá (vd: 20 – 30 triệu)"
              />
            </div>
            <div className="md:col-span-3">
              <Input
                value={newPriceMin}
                onChange={(e) => setNewPriceMin(e.target.value)}
                placeholder="Giá tối thiểu (vd: 20000000)"
              />
            </div>
            <div className="md:col-span-3">
              <Input
                value={newPriceMax}
                onChange={(e) => setNewPriceMax(e.target.value)}
                placeholder="Giá tối đa (để trống = không giới hạn)"
              />
            </div>
            <div className="md:col-span-2">
              <button
                type="button"
                onClick={handleAddPriceBucket}
                className="w-full inline-flex items-center justify-center gap-1 rounded-lg border border-amber-400/50 bg-amber-500/15 px-3 py-1.5 font-hud text-xs font-bold text-amber-300 hover:bg-amber-500/25"
              >
                <Plus className="h-3.5 w-3.5" /> Thêm giá
              </button>
            </div>
          </div>
        </div>

        {/* Bộ lọc theo điều kiện tùy chỉnh */}
        <div className="space-y-2 pt-2 border-t border-[var(--border)]/60">
          <div className="font-hud text-xs font-bold text-[var(--cyan)]">
            B. Bộ lọc theo điều kiện tùy chỉnh ({catalogCfg.customFilters.length})
          </div>
          {catalogCfg.customFilters.map((cf) => (
            <div
              key={cf.id}
              className="grid grid-cols-1 md:grid-cols-12 gap-2 items-center rounded-xl border border-[var(--border)] bg-[var(--surface-2)]/70 p-2.5"
            >
              <div className="md:col-span-3">
                <Input
                  size="small"
                  value={cf.label}
                  onChange={(e) =>
                    setCatalogCfg((prev) => ({
                      ...prev,
                      customFilters: prev.customFilters.map((x) =>
                        x.id === cf.id ? { ...x, label: e.target.value } : x
                      ),
                    }))
                  }
                  placeholder="Nhãn hiển thị"
                />
              </div>
              <div className="md:col-span-3">
                <Select
                  size="small"
                  value={cf.conditionType}
                  onChange={(val) =>
                    setCatalogCfg((prev) => ({
                      ...prev,
                      customFilters: prev.customFilters.map((x) =>
                        x.id === cf.id ? { ...x, conditionType: val } : x
                      ),
                    }))
                  }
                  className="!w-full"
                  options={CONDITION_TYPE_OPTIONS}
                />
              </div>
              <div className="md:col-span-4">
                {cf.conditionType === "price" ? (
                  <div className="flex gap-1.5">
                    <Input
                      size="small"
                      value={cf.minPrice || ""}
                      onChange={(e) =>
                        setCatalogCfg((prev) => ({
                          ...prev,
                          customFilters: prev.customFilters.map((x) =>
                            x.id === cf.id ? { ...x, minPrice: e.target.value } : x
                          ),
                        }))
                      }
                      placeholder="Từ VNĐ"
                    />
                    <Input
                      size="small"
                      value={cf.maxPrice || ""}
                      onChange={(e) =>
                        setCatalogCfg((prev) => ({
                          ...prev,
                          customFilters: prev.customFilters.map((x) =>
                            x.id === cf.id ? { ...x, maxPrice: e.target.value } : x
                          ),
                        }))
                      }
                      placeholder="Đến VNĐ"
                    />
                  </div>
                ) : (
                  <Input
                    size="small"
                    disabled={cf.conditionType === "inStock"}
                    value={cf.conditionType === "inStock" ? "inStock=1" : cf.value}
                    onChange={(e) =>
                      setCatalogCfg((prev) => ({
                        ...prev,
                        customFilters: prev.customFilters.map((x) =>
                          x.id === cf.id ? { ...x, value: e.target.value } : x
                        ),
                      }))
                    }
                    placeholder="Giá trị điều kiện (vd: Dell, 32GB, RTX 3060)"
                  />
                )}
              </div>
              <div className="md:col-span-2 flex items-center justify-end gap-1.5">
                <Switch
                  size="small"
                  checked={cf.enabled}
                  onChange={(checked) =>
                    setCatalogCfg((prev) => ({
                      ...prev,
                      customFilters: prev.customFilters.map((x) =>
                        x.id === cf.id ? { ...x, enabled: checked } : x
                      ),
                    }))
                  }
                />
                <button
                  type="button"
                  onClick={() =>
                    setCatalogCfg((prev) => ({
                      ...prev,
                      customFilters: prev.customFilters.filter((x) => x.id !== cf.id),
                    }))
                  }
                  className="rounded border border-red-500/40 bg-red-500/10 p-1 text-red-400"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}

          <div className="grid grid-cols-1 md:grid-cols-12 gap-2">
            <div className="md:col-span-3">
              <Input
                value={newCfLabel}
                onChange={(e) => setNewCfLabel(e.target.value)}
                placeholder="Tên nút lọc (vd: ThinkPad X1)"
              />
            </div>
            <div className="md:col-span-3">
              <Select
                value={newCfType}
                onChange={(val) => setNewCfType(val)}
                className="!w-full"
                options={CONDITION_TYPE_OPTIONS}
              />
            </div>
            <div className="md:col-span-4">
              {newCfType === "price" ? (
                <div className="flex gap-1.5">
                  <Input
                    value={newCfMinPrice}
                    onChange={(e) => setNewCfMinPrice(e.target.value)}
                    placeholder="Từ VNĐ"
                  />
                  <Input
                    value={newCfMaxPrice}
                    onChange={(e) => setNewCfMaxPrice(e.target.value)}
                    placeholder="Đến VNĐ"
                  />
                </div>
              ) : (
                <Input
                  disabled={newCfType === "inStock"}
                  value={newCfType === "inStock" ? "inStock=1" : newCfValue}
                  onChange={(e) => setNewCfValue(e.target.value)}
                  placeholder="Giá trị (vd: Lenovo, 16GB, RTX...)"
                />
              )}
            </div>
            <div className="md:col-span-2">
              <button
                type="button"
                onClick={handleAddCustomFilter}
                className="w-full inline-flex items-center justify-center gap-1 rounded-lg border border-emerald-400/50 bg-emerald-500/15 px-3 py-1.5 font-hud text-xs font-bold text-emerald-300 hover:bg-emerald-500/25"
              >
                <Plus className="h-3.5 w-3.5" /> Thêm lọc
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="flex justify-end pt-2">
        <button
          type="button"
          onClick={handleSaveAll}
          disabled={saving}
          className="hud-btn-gold hud-chamfer-sm inline-flex h-10 items-center justify-center gap-2 px-5 font-hud text-xs font-bold uppercase tracking-wide disabled:opacity-60 cursor-pointer"
        >
          <CheckCircle2 className="h-4 w-4" />
          {saving ? "Đang lưu..." : "Lưu Cấu Hình Trang Chủ & Bộ Lọc"}
        </button>
      </div>

      {/* Upgrade Pricing & Warranty Policy Config */}
      <div className="hud-frame hud-chamfer p-4 sm:p-5 space-y-4">
        <div>
          <h3 className="font-hud text-sm font-bold text-[var(--amber)]">
            Cấu hình Bảng giá nâng cấp &amp; Chính sách bảo hành
          </h3>
          <p className="text-xs text-[var(--muted)] mt-0.5">
            Chỉnh trực tiếp dữ liệu hiển thị trên trang <code>/bang-gia-nang-cap</code> và <code>/chinh-sach-bao-hanh</code> mà không cần sửa code.
          </p>
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="font-hud text-xs font-bold text-[var(--cyan)]">
              Bảng giá nâng cấp RAM / SSD / Vệ sinh (JSON)
            </label>
            <Input.TextArea
              rows={8}
              value={upgradeJsonText}
              onChange={(e) => setUpgradeJsonText(e.target.value)}
              className="font-mono text-xs"
            />
          </div>
          <div className="space-y-1.5">
            <label className="font-hud text-xs font-bold text-[var(--cyan)]">
              Chính sách bảo hành 7 ngày &amp; FAQ (JSON)
            </label>
            <Input.TextArea
              rows={8}
              value={warrantyJsonText}
              onChange={(e) => setWarrantyJsonText(e.target.value)}
              className="font-mono text-xs"
            />
          </div>
        </div>
        <div className="flex justify-end">
          <button
            type="button"
            onClick={handleSaveUpgradeAndWarranty}
            disabled={savingPolicy}
            className="inline-flex items-center gap-2 rounded-lg border border-cyan-400/50 bg-cyan-500/15 px-4 py-2 font-hud text-xs font-bold text-[var(--cyan)] hover:bg-cyan-500/25 disabled:opacity-60 cursor-pointer"
          >
            <CheckCircle2 className="h-4 w-4" />
            {savingPolicy ? "Đang lưu..." : "Lưu Bảng Giá & Chính Sách BH"}
          </button>
        </div>
      </div>
    </div>
  );
}

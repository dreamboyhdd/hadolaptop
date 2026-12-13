import { prisma } from "./prisma";
import { invalidateStoreShellCache } from "./store-data";

export const AUTO_FLASH_SALE_MARKUP_VND = 500_000;
export const AUTO_FLASH_SALE_MAX_ITEMS = 5;
const VN_OFFSET_MS = 7 * 60 * 60 * 1000; // Asia/Ho_Chi_Minh (UTC+7)
const TWELVE_HOURS_MS = 12 * 60 * 60 * 1000;

export interface FlashSaleSlotInfo {
  slotId: string;
  slotLabel: string;
  slotStart: Date;
  slotEnd: Date;
  slotStartMs: number;
  slotEndMs: number;
}

/**
 * Tính khung 12 tiếng hiện tại theo giờ Việt Nam (00:00 – 12:00 và 12:00 – 24:00).
 */
export function getCurrentVnFlashSaleSlot(nowMs = Date.now()): FlashSaleSlotInfo {
  const vnNow = new Date(nowMs + VN_OFFSET_MS);
  const year = vnNow.getUTCFullYear();
  const month = vnNow.getUTCMonth();
  const day = vnNow.getUTCDate();
  const hour = vnNow.getUTCHours();

  const slotHour = hour < 12 ? 0 : 12;
  const pad = (n: number) => String(n).padStart(2, "0");
  const dateStr = `${year}-${pad(month + 1)}-${pad(day)}`;
  const slotId = `${dateStr}_${pad(slotHour)}`;
  const slotLabel =
    slotHour === 0
      ? `${pad(day)}/${pad(month + 1)}/${year} • Ca 1 (00:00 – 12:00)`
      : `${pad(day)}/${pad(month + 1)}/${year} • Ca 2 (12:00 – 24:00)`;

  const slotStartMs = Date.UTC(year, month, day, slotHour, 0, 0, 0) - VN_OFFSET_MS;
  const slotEndMs = slotStartMs + TWELVE_HOURS_MS;

  return {
    slotId,
    slotLabel,
    slotStart: new Date(slotStartMs),
    slotEnd: new Date(slotEndMs),
    slotStartMs,
    slotEndMs,
  };
}

function shuffleArray<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

type GlobalFlashSaleState = {
  __tbFlashSaleSyncPromise?: Promise<AutoFlashSaleSyncResult> | null;
  __tbFlashSaleValidUntilMs?: number;
  __tbFlashSaleActiveSlotId?: string;
  __tbFlashSaleSchedulerStarted?: boolean;
  __tbFlashSaleTimeout?: ReturnType<typeof setTimeout> | null;
  __tbFlashSaleInterval?: ReturnType<typeof setInterval> | null;
};

const gState = globalThis as unknown as GlobalFlashSaleState;

export interface AutoFlashSaleSyncResult {
  enabled: boolean;
  slotId: string;
  slotLabel: string;
  slotEndsAt: string;
  rotated: boolean;
  restoredCount: number;
  assignedCount: number;
}

export function invalidateAutoFlashSaleMemoryGuard() {
  gState.__tbFlashSaleValidUntilMs = 0;
  gState.__tbFlashSaleActiveSlotId = "";
}

/**
 * Khôi phục toàn bộ máy đang áp dụng Auto Flash Sale về đúng giá bán bình thường.
 */
export async function restoreAllAutoFlashSales(): Promise<number> {
  const backedUp = await prisma.laptopPost.findMany({
    where: { flashSaleBackupPrice: { not: null } },
    select: {
      id: true,
      flashSaleBackupPrice: true,
      flashSaleBackupOriginalPrice: true,
    },
  });

  if (backedUp.length === 0) return 0;

  await prisma.$transaction(
    backedUp.map((item) =>
      prisma.laptopPost.update({
        where: { id: item.id },
        data: {
          price: item.flashSaleBackupPrice as number,
          originalPrice: item.flashSaleBackupOriginalPrice,
          flashSalePrice: null,
          flashSaleEndsAt: null,
          flashSaleBackupPrice: null,
          flashSaleBackupOriginalPrice: null,
          flashSaleAutoSlot: null,
        },
      })
    )
  );

  invalidateAutoFlashSaleMemoryGuard();
  invalidateStoreShellCache();
  return backedUp.length;
}

/**
 * Đồng bộ phiên Auto Flash Sale 12 tiếng (00:00 & 12:00):
 * 1. Hoàn trả giá gốc bình thường cho mọi sản phẩm hết hạn sale hoặc không còn AVAILABLE.
 * 2. Nếu phiên 12h hiện tại chưa được gán (hoặc forceRotate = true), lấy tối đa 5 máy AVAILABLE,
 *    tăng giá bán +500.000đ và gán flashSalePrice = giá gốc ban đầu (rẻ hơn giá đang bán đúng 500.000đ).
 */
export async function syncAutoFlashSaleWindow(options?: {
  forceRotate?: boolean;
}): Promise<AutoFlashSaleSyncResult> {
  const forceRotate = Boolean(options?.forceRotate);

  if (gState.__tbFlashSaleSyncPromise) {
    return gState.__tbFlashSaleSyncPromise;
  }

  const run = async (): Promise<AutoFlashSaleSyncResult> => {
    const nowMs = Date.now();
    const now = new Date(nowMs);
    const slot = getCurrentVnFlashSaleSlot(nowMs);

    const setting = await prisma.siteSetting.findUnique({
      where: { id: "default" },
      select: { autoFlashSaleEnabled: true },
    });
    const enabled = setting?.autoFlashSaleEnabled ?? true;

    if (!enabled) {
      const restoredCount = await restoreAllAutoFlashSales();
      gState.__tbFlashSaleValidUntilMs = slot.slotEndMs;
      gState.__tbFlashSaleActiveSlotId = slot.slotId;
      return {
        enabled: false,
        slotId: slot.slotId,
        slotLabel: slot.slotLabel,
        slotEndsAt: slot.slotEnd.toISOString(),
        rotated: false,
        restoredCount,
        assignedCount: 0,
      };
    }

    // Tìm tất cả máy đang giữ backup giá của Auto Flash Sale
    const existingAuto = await prisma.laptopPost.findMany({
      where: { flashSaleBackupPrice: { not: null } },
      select: {
        id: true,
        status: true,
        flashSaleEndsAt: true,
        flashSaleAutoSlot: true,
        flashSaleBackupPrice: true,
        flashSaleBackupOriginalPrice: true,
      },
    });

    const activeInCurrentSlot = existingAuto.filter(
      (l) =>
        !forceRotate &&
        l.status === "AVAILABLE" &&
        l.flashSaleAutoSlot === slot.slotId &&
        l.flashSaleEndsAt != null &&
        l.flashSaleEndsAt.getTime() > nowMs
    );

    const staleAuto = existingAuto.filter(
      (l) =>
        forceRotate ||
        l.status !== "AVAILABLE" ||
        l.flashSaleAutoSlot !== slot.slotId ||
        !l.flashSaleEndsAt ||
        l.flashSaleEndsAt.getTime() <= nowMs
    );

    let restoredCount = 0;
    if (staleAuto.length > 0) {
      await prisma.$transaction(
        staleAuto.map((item) =>
          prisma.laptopPost.update({
            where: { id: item.id },
            data: {
              price: item.flashSaleBackupPrice as number,
              originalPrice: item.flashSaleBackupOriginalPrice,
              flashSalePrice: null,
              flashSaleEndsAt: null,
              flashSaleBackupPrice: null,
              flashSaleBackupOriginalPrice: null,
              flashSaleAutoSlot: null,
            },
          })
        )
      );
      restoredCount += staleAuto.length;
    }

    // Dọn các Flash Sale thủ công đã hết hạn (không có backup giá)
    await prisma.laptopPost.updateMany({
      where: {
        flashSaleBackupPrice: null,
        flashSaleEndsAt: { lte: now },
      },
      data: {
        flashSalePrice: null,
        flashSaleEndsAt: null,
      },
    });

    // Nếu ca 12h hiện tại đã có máy Auto Flash Sale đang chạy và không ép xoay vòng -> giữ nguyên ổn định suốt 12h
    if (activeInCurrentSlot.length > 0 && !forceRotate) {
      if (restoredCount > 0) invalidateStoreShellCache();
      gState.__tbFlashSaleValidUntilMs = slot.slotEndMs;
      gState.__tbFlashSaleActiveSlotId = slot.slotId;
      return {
        enabled: true,
        slotId: slot.slotId,
        slotLabel: slot.slotLabel,
        slotEndsAt: slot.slotEnd.toISOString(),
        rotated: false,
        restoredCount,
        assignedCount: activeInCurrentSlot.length,
      };
    }

    const previousSlotIds = new Set(staleAuto.map((item) => item.id));

    // Lấy danh sách máy CÒN HÀNG (AVAILABLE) có giá > 0 và không đang chạy Flash Sale thủ công riêng
    const availableCandidates = await prisma.laptopPost.findMany({
      where: {
        status: "AVAILABLE",
        price: { gt: 0 },
        OR: [
          { flashSalePrice: null },
          { flashSaleEndsAt: null },
          { flashSaleEndsAt: { lte: now } },
        ],
      },
      select: {
        id: true,
        price: true,
        originalPrice: true,
      },
    });

    if (availableCandidates.length === 0) {
      if (restoredCount > 0) invalidateStoreShellCache();
      gState.__tbFlashSaleValidUntilMs = slot.slotEndMs;
      gState.__tbFlashSaleActiveSlotId = slot.slotId;
      return {
        enabled: true,
        slotId: slot.slotId,
        slotLabel: slot.slotLabel,
        slotEndsAt: slot.slotEnd.toISOString(),
        rotated: true,
        restoredCount,
        assignedCount: 0,
      };
    }

    const takeCount = Math.min(AUTO_FLASH_SALE_MAX_ITEMS, availableCandidates.length);
    const freshPool = shuffleArray(
      availableCandidates.filter((c) => !previousSlotIds.has(c.id))
    );
    const repeatPool = shuffleArray(
      availableCandidates.filter((c) => previousSlotIds.has(c.id))
    );
    const picked = [...freshPool, ...repeatPool].slice(0, takeCount);

    await prisma.$transaction(
      picked.map((laptop) => {
        const normalPrice = laptop.price;
        const inflatedSellingPrice = normalPrice + AUTO_FLASH_SALE_MARKUP_VND;
        return prisma.laptopPost.update({
          where: { id: laptop.id },
          data: {
            flashSaleBackupPrice: normalPrice,
            flashSaleBackupOriginalPrice: laptop.originalPrice,
            flashSaleAutoSlot: slot.slotId,
            price: inflatedSellingPrice,
            flashSalePrice: normalPrice,
            flashSaleEndsAt: slot.slotEnd,
          },
        });
      })
    );

    invalidateStoreShellCache();
    gState.__tbFlashSaleValidUntilMs = slot.slotEndMs;
    gState.__tbFlashSaleActiveSlotId = slot.slotId;

    return {
      enabled: true,
      slotId: slot.slotId,
      slotLabel: slot.slotLabel,
      slotEndsAt: slot.slotEnd.toISOString(),
      rotated: true,
      restoredCount,
      assignedCount: picked.length,
    };
  };

  gState.__tbFlashSaleSyncPromise = run().finally(() => {
    gState.__tbFlashSaleSyncPromise = null;
  });

  return gState.__tbFlashSaleSyncPromise;
}

/**
 * Kiểm tra cực nhẹ (0ms từ RAM khi còn trong ca 12h; tự chạy đồng bộ ngay khi bước qua mốc 00:00 hoặc 12:00).
 */
export async function ensureAutoFlashSaleSynced(): Promise<void> {
  const nowMs = Date.now();
  const validUntil = gState.__tbFlashSaleValidUntilMs || 0;
  if (nowMs < validUntil && gState.__tbFlashSaleActiveSlotId) {
    return;
  }
  try {
    await syncAutoFlashSaleWindow();
  } catch (err) {
    console.error("[AutoFlashSale] Sync error:", err);
  }
}

/**
 * Khởi chạy bộ lập lịch tự động chạy 2 lần/ngày vào đúng 00:00 và 12:00 giờ Việt Nam trên Node server.
 */
export function startAutoFlashSaleScheduler() {
  if (gState.__tbFlashSaleSchedulerStarted) return;
  gState.__tbFlashSaleSchedulerStarted = true;

  const scheduleNextBoundary = () => {
    if (gState.__tbFlashSaleTimeout) {
      clearTimeout(gState.__tbFlashSaleTimeout);
    }
    const slot = getCurrentVnFlashSaleSlot();
    const delayMs = Math.max(1000, slot.slotEndMs - Date.now() + 250);
    gState.__tbFlashSaleTimeout = setTimeout(async () => {
      try {
        await syncAutoFlashSaleWindow();
      } catch (err) {
        console.error("[AutoFlashSale] Scheduled boundary error:", err);
      } finally {
        scheduleNextBoundary();
      }
    }, delayMs);
    if (typeof gState.__tbFlashSaleTimeout?.unref === "function") {
      gState.__tbFlashSaleTimeout.unref();
    }
  };

  // Chạy ngay khi khởi động server để đảm bảo phiên hiện tại luôn sẵn sàng
  syncAutoFlashSaleWindow()
    .catch((err) => console.error("[AutoFlashSale] Initial boot sync error:", err))
    .finally(() => {
      scheduleNextBoundary();
    });

  // Heartbeat mỗi 60 giây phòng trường hợp đồng hồ hệ thống nhảy giờ / sleep
  gState.__tbFlashSaleInterval = setInterval(() => {
    ensureAutoFlashSaleSynced().catch(() => undefined);
  }, 60_000);
  if (typeof gState.__tbFlashSaleInterval?.unref === "function") {
    gState.__tbFlashSaleInterval.unref();
  }
}

/**
 * Chuẩn hóa dữ liệu hiển thị giá của Laptop trên mọi thẻ Card (Homepage, Kệ danh mục, Kho máy, Top xem nhiều)
 * để giá Flash Sale luôn đồng nhất và nhỏ hơn giá đang bán.
 */
export function normalizeLaptopDisplayPricing<
  T extends {
    status: string;
    price: number;
    originalPrice: number | null;
    flashSalePrice?: number | null;
    flashSaleEndsAt?: Date | string | null;
    badgeText: string;
  }
>(laptop: T, nowMs = Date.now()): T {
  const endMs = laptop.flashSaleEndsAt
    ? new Date(laptop.flashSaleEndsAt).getTime()
    : 0;
  const isSaleActive = Boolean(
    laptop.status === "AVAILABLE" &&
      laptop.flashSalePrice != null &&
      laptop.flashSalePrice > 0 &&
      laptop.flashSalePrice < laptop.price &&
      endMs > nowMs
  );

  if (!isSaleActive) return laptop;

  const strikePrice = Math.max(laptop.price, laptop.originalPrice || 0);
  return {
    ...laptop,
    price: laptop.flashSalePrice as number,
    originalPrice: strikePrice,
    badgeText: laptop.badgeText || "FLASH SALE",
  };
}

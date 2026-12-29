/**
 * Pure client-safe helper to normalize Flash Sale display pricing across cards and shelves.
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

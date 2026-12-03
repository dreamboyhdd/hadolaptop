import { prisma } from "@/lib/prisma";

export interface NormalizedCartItem {
  laptopId: string;
  title: string;
  slug: string;
  price: number;
  placeholderColor: string;
  coverImageUrl: string | null;
  quantity: number;
}

/**
 * Fetch and normalize a logged-in customer's persisted cart items from SQLite.
 * Automatically purges items referencing deleted, hidden, or sold laptops so prices
 * and availability always reflect the latest catalog state.
 */
export async function getUserCartItems(userId: string): Promise<NormalizedCartItem[]> {
  const rows = await prisma.cartItem.findMany({
    where: { userId },
    include: {
      laptop: {
        select: {
          id: true,
          title: true,
          slug: true,
          price: true,
          status: true,
          placeholderColor: true,
          coverImageUrl: true,
        },
      },
    },
    orderBy: { createdAt: "asc" },
  });

  const staleIds = rows
    .filter((r) => !r.laptop || r.laptop.status === "HIDDEN" || r.laptop.status === "SOLD")
    .map((r) => r.id);

  if (staleIds.length > 0) {
    await prisma.cartItem.deleteMany({
      where: { id: { in: staleIds }, userId },
    });
  }

  return rows
    .filter((r) => r.laptop && r.laptop.status !== "HIDDEN" && r.laptop.status !== "SOLD")
    .map((r) => ({
      laptopId: r.laptop.id,
      title: r.laptop.title,
      slug: r.laptop.slug,
      price: r.laptop.price,
      placeholderColor: r.laptop.placeholderColor,
      coverImageUrl: r.laptop.coverImageUrl,
      quantity: Math.min(Math.max(r.quantity, 1), 10),
    }));
}

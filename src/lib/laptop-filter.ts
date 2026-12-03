import type { Prisma } from "@prisma/client";

export interface LaptopFilterInput {
  category?: string | null;
  brand?: string | null;
  q?: string | null;
  status?: string | null;
  inStock?: boolean;
  featured?: boolean;
  minPrice?: number | null;
  maxPrice?: number | null;
  ram?: string | null;
  gpu?: string | null;
  sort?: string | null;
  canViewHidden?: boolean;
}

export function buildLaptopQueryArgs(input: LaptopFilterInput): {
  where: Prisma.LaptopPostWhereInput;
  orderBy: Prisma.LaptopPostOrderByWithRelationInput[];
} {
  const andClauses: Prisma.LaptopPostWhereInput[] = [];
  const where: Prisma.LaptopPostWhereInput = {};

  if (input.inStock) {
    where.status = "AVAILABLE";
  } else if (!input.canViewHidden) {
    where.status =
      input.status && input.status !== "HIDDEN" ? input.status : { not: "HIDDEN" };
  } else if (input.status) {
    where.status = input.status;
  }

  if (input.category) {
    where.category = { slug: input.category };
  }

  if (input.brand) {
    const cleanBrand = input.brand.trim();
    if (cleanBrand) {
      // SQLite LIKE is case-insensitive for ASCII brand names (e.g. Asus / ASUS)
      where.brand = { contains: cleanBrand };
    }
  }

  if (input.featured) {
    where.featured = true;
  }

  if (input.minPrice != null || input.maxPrice != null) {
    where.price = {
      ...(input.minPrice != null ? { gte: input.minPrice } : {}),
      ...(input.maxPrice != null ? { lte: input.maxPrice } : {}),
    };
  }

  if (input.ram) {
    const cleanRam = input.ram.trim();
    const numMatch = cleanRam.match(/^(\d+)\s*GB$/i);
    if (numMatch) {
      const size = numMatch[1];
      andClauses.push({
        OR: [
          { ram: { contains: `${size}GB` } },
          { ram: { contains: `${size} GB` } },
        ],
      });
    } else if (cleanRam) {
      where.ram = { contains: cleanRam };
    }
  }

  if (input.gpu) {
    where.gpu = { contains: input.gpu.trim() };
  }

  if (input.q) {
    const tokens = input.q.trim().split(/\s+/).filter(Boolean).slice(0, 6);
    for (const token of tokens) {
      andClauses.push({
        OR: [
          { title: { contains: token } },
          { brand: { contains: token } },
          { modelCode: { contains: token } },
          { cpu: { contains: token } },
          { ram: { contains: token } },
          { ssd: { contains: token } },
          { gpu: { contains: token } },
          { shortSummary: { contains: token } },
        ],
      });
    }
  }

  if (andClauses.length > 0) {
    where.AND = andClauses;
  }

  const sort = input.sort || "newest";
  const orderBy: Prisma.LaptopPostOrderByWithRelationInput[] =
    sort === "price_asc"
      ? [{ price: "asc" }]
      : sort === "price_desc"
      ? [{ price: "desc" }]
      : sort === "views"
      ? [{ views: "desc" }]
      : sort === "orders"
      ? [{ ordersCount: "desc" }]
      : [{ featured: "desc" }, { createdAt: "desc" }];

  return { where, orderBy };
}

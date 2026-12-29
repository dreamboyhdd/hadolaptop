import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getAdminSession } from "@/lib/auth";
import { slugifyVi, sanitizeStringsDeep, truncateSafe } from "@/lib/format";
import { resolveUniqueSlug } from "@/lib/slug";
import {
  buildLaptopQueryArgs,
  filterAndSortLaptopsClient,
  filterLaptopsBySpecs,
  hasAdvancedPostFilter,
} from "@/lib/laptop-filter";
import {
  getCachedStorefrontLaptops,
  invalidateStoreShellCache,
} from "@/lib/store-data";
import {
  ensureAutoFlashSaleSynced,
  normalizeLaptopDisplayPricing,
} from "@/lib/auto-flash-sale";
import { DEFAULT_BRAND } from "@/lib/brand-defaults";
import { enqueueJob } from "@/lib/job-queue";
import { DEFAULT_SLOT_IMAGE_MAP } from "@/lib/default-media";

const laptopInputSchema = z.object({
  title: z.string().min(3).max(200),
  slug: z.string().optional(),
  brand: z.string().min(1).max(60),
  modelCode: z.string().max(80).default(""),
  categoryId: z.string().min(1),
  price: z.number().int().min(0),
  costPrice: z.number().int().min(0).optional().default(0),
  serialNumber: z.string().max(120).optional().default(""),
  originalPrice: z.number().int().min(0).nullable().optional(),
  status: z.enum(["AVAILABLE", "SOLD", "PREORDER", "HIDDEN"]).default("AVAILABLE"),
  featured: z.boolean().default(false),
  condition: z.string().min(1).max(100).default("Like New 99%"),
  warranty: z.string().min(1).max(100).default("12 tháng phần cứng"),
  badgeText: z.string().max(30).default("BẢO HÀNH 12T"),
  cpu: z.string().min(1),
  ram: z.string().min(1),
  ssd: z.string().min(1),
  gpu: z.string().default("Onboard"),
  screen: z.string().min(1),
  battery: z.string().default("Tốt (3-5 giờ)"),
  weight: z.string().default("~1.4 kg"),
  ports: z.string().default("USB-C, USB-A, HDMI"),
  os: z.string().default("Windows 11 Pro"),
  shortSummary: z.string().min(5),
  content: z.string().min(10),
  richDescription: z.string().max(1_000_000).optional().default(""),
  faqs: z
    .array(z.object({ question: z.string(), answer: z.string() }))
    .optional(),
  gifts: z.string().default("Balo chống sốc, Chuột không dây"),
  upgradeOptions: z
    .array(
      z.object({
        id: z.string(),
        label: z.string(),
        price: z.number().int().min(0),
      })
    )
    .optional(),
  coverImageUrl: z.string().nullable().optional(),
  galleryImages: z.array(z.string()).optional(),
  placeholderColor: z.string().default("#112847"),
  metaTitle: z.string().nullable().optional(),
  metaDescription: z.string().nullable().optional(),
});

export async function GET(req: NextRequest) {
  await ensureAutoFlashSaleSynced();
  const { searchParams } = new URL(req.url);
  const category = searchParams.get("category");
  const brand = searchParams.get("brand");
  const q = searchParams.get("q")?.trim();
  const status = searchParams.get("status");
  const inStock = searchParams.get("inStock") === "1";
  const includeHidden = searchParams.get("includeHidden") === "1";
  const featured = searchParams.get("featured");
  const minPriceRaw = searchParams.get("minPrice");
  const maxPriceRaw = searchParams.get("maxPrice");
  const ram = searchParams.get("ram")?.trim();
  const gpu = searchParams.get("gpu")?.trim();
  const useCase = searchParams.get("useCase")?.trim();
  const weight = searchParams.get("weight")?.trim();
  const screenSize = searchParams.get("screenSize")?.trim();
  const panel = searchParams.get("panel")?.trim();
  const sort = searchParams.get("sort") || "newest";
  const pageParam = Number(searchParams.get("page") || "1");
  const page = Number.isFinite(pageParam) && pageParam >= 1 ? Math.floor(pageParam) : 1;
  const limitParam = Number(searchParams.get("limit") || "50");
  const limit = Number.isFinite(limitParam) ? Math.min(Math.max(limitParam, 1), 100) : 50;

  let canViewHidden = false;
  if (includeHidden) {
    const session = await getAdminSession();
    canViewHidden = Boolean(session);
  }

  if (canViewHidden && searchParams.get("all") === "1") {
    const allLaptops = await prisma.laptopPost.findMany({
      include: { category: true },
      orderBy: { createdAt: "desc" },
    });
    return NextResponse.json({
      laptops: allLaptops,
      total: allLaptops.length,
      page: 1,
      totalPages: 1,
    });
  }

  const minPrice = minPriceRaw && Number.isFinite(Number(minPriceRaw)) ? Number(minPriceRaw) : null;
  const maxPrice = maxPriceRaw && Number.isFinite(Number(maxPriceRaw)) ? Number(maxPriceRaw) : null;

  // Fast cached path with Fuse.js Vietnamese fuzzy search for public storefront queries
  if (!canViewHidden) {
    const cachedAll = await getCachedStorefrontLaptops();
    const nowMs = Date.now();
    const matched = filterAndSortLaptopsClient(
      cachedAll,
      {
        category,
        brand,
        q,
        status,
        inStock,
        featured: featured === "1" || featured === "true",
        minPrice,
        maxPrice,
        ram,
        gpu,
        useCase,
        weight,
        screenSize,
        panel,
        sort,
      },
      nowMs
    );
    const total = matched.length;
    const laptops = matched
      .slice((page - 1) * limit, page * limit)
      .map((item) => normalizeLaptopDisplayPricing(item, nowMs));
    return NextResponse.json(
      {
        laptops,
        total,
        page,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
      {
        headers: {
          "Cache-Control": "public, s-maxage=30, stale-while-revalidate=120",
        },
      }
    );
  }

  const { where, orderBy } = buildLaptopQueryArgs({
    category,
    brand,
    q,
    status,
    inStock,
    featured: featured === "1" || featured === "true",
    minPrice,
    maxPrice,
    ram,
    gpu,
    sort,
    canViewHidden,
  });

  const useAdvancedSpecs = hasAdvancedPostFilter({
    useCase,
    weight,
    screenSize,
    panel,
  });

  if (useAdvancedSpecs) {
    const matchedAll = await prisma.laptopPost.findMany({
      where,
      include: { category: true },
      orderBy,
    });
    const filtered = filterLaptopsBySpecs(matchedAll, {
      useCase,
      weight,
      screenSize,
      panel,
    });
    const total = filtered.length;
    const laptops = filtered.slice((page - 1) * limit, page * limit);
    return NextResponse.json({
      laptops,
      total,
      page,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    });
  }

  const [total, laptops] = await Promise.all([
    prisma.laptopPost.count({ where }),
    prisma.laptopPost.findMany({
      where,
      include: { category: true },
      orderBy,
      skip: (page - 1) * limit,
      take: limit,
    }),
  ]);

  return NextResponse.json({
    laptops,
    total,
    page,
    totalPages: Math.max(1, Math.ceil(total / limit)),
  });
}

export async function POST(req: NextRequest) {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json().catch(() => null);
  const parsed = laptopInputSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Dữ liệu bài viết laptop không hợp lệ", issues: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const data = sanitizeStringsDeep(parsed.data);
  const slugRes = await resolveUniqueSlug({
    model: "laptop",
    rawSlug: data.slug,
    fallbackText: data.title,
  });
  if ("error" in slugRes) {
    return NextResponse.json({ error: slugRes.error }, { status: slugRes.status });
  }
  const finalSlug = slugRes.slug;

  try {
    const setting = await prisma.siteSetting.findUnique({
      where: { id: "default" },
      select: { storeName: true },
    });
    const storeName = setting?.storeName || DEFAULT_BRAND.storeName;

    const laptop = await prisma.laptopPost.create({
      data: {
        title: data.title,
        slug: finalSlug,
        brand: data.brand,
        modelCode: data.modelCode,
        categoryId: data.categoryId,
        price: data.price,
        costPrice: data.costPrice,
        serialNumber: data.serialNumber,
        originalPrice:
          data.originalPrice && data.originalPrice > 0
            ? data.originalPrice
            : null,
        status: data.status,
        featured: data.featured,
        condition: data.condition,
        warranty: data.warranty,
        badgeText: data.badgeText,
        cpu: data.cpu,
        ram: data.ram,
        ssd: data.ssd,
        gpu: data.gpu,
        screen: data.screen,
        battery: data.battery,
        weight: data.weight,
        ports: data.ports,
        os: data.os,
        shortSummary: data.shortSummary,
        content: data.content,
        richDescription: data.richDescription || "",
        faqs: JSON.stringify(data.faqs ?? []),
        gifts: data.gifts,
        upgradeOptions: JSON.stringify(data.upgradeOptions ?? []),
        coverImageUrl:
          data.coverImageUrl?.trim() ||
          data.galleryImages?.[0]?.trim() ||
          DEFAULT_SLOT_IMAGE_MAP.hero_banner,
        galleryImages: JSON.stringify(data.galleryImages ?? []),
        placeholderColor: data.placeholderColor,
        metaTitle: data.metaTitle || `${data.title} | ${storeName}`,
        metaDescription:
          data.metaDescription || truncateSafe(data.shortSummary, 155),
      },
      include: { category: true },
    });

    invalidateStoreShellCache();
    if (laptop.status !== "HIDDEN") {
      prisma.siteSetting
        .findUnique({ where: { id: "default" }, select: { siteUrl: true } })
        .then((s) =>
          enqueueJob("seo.ping_indexnow", {
            paths: [`/laptop/${laptop.slug}`, "/laptop"],
            siteUrl: s?.siteUrl,
          })
        )
        .catch(() => undefined);
    }
    return NextResponse.json({ laptop }, { status: 201 });
  } catch (err) {
    console.error("POST /api/laptops error:", err);
    return NextResponse.json(
      { error: "Không thể lưu bài viết laptop vào cơ sở dữ liệu." },
      { status: 500 }
    );
  }
}

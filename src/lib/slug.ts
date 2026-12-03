import { prisma } from "@/lib/prisma";
import { slugifyVi } from "@/lib/format";

type SlugModel = "laptop" | "category";

async function slugExists(
  model: SlugModel,
  slug: string,
  excludeId?: string
): Promise<boolean> {
  if (model === "laptop") {
    const found = await prisma.laptopPost.findFirst({
      where: {
        slug,
        ...(excludeId ? { id: { not: excludeId } } : {}),
      },
      select: { id: true },
    });
    return Boolean(found);
  }
  const found = await prisma.category.findFirst({
    where: {
      slug,
      ...(excludeId ? { id: { not: excludeId } } : {}),
    },
    select: { id: true },
  });
  return Boolean(found);
}

/**
 * Resolve and validate a unique slug for laptops and categories.
 * - If rawSlug is non-empty: normalize with slugifyVi and reject duplicates with 409.
 * - If rawSlug is empty/null/undefined: auto-generate from fallbackText and append -2, -3... on collision.
 */
export async function resolveUniqueSlug(options: {
  model: SlugModel;
  rawSlug?: string | null;
  fallbackText: string;
  excludeId?: string;
}): Promise<{ slug: string } | { error: string; status: number }> {
  const trimmed = (options.rawSlug ?? "").trim();

  if (trimmed.length > 0) {
    const normalized = slugifyVi(trimmed);
    if (!normalized) {
      return {
        error: "Đường dẫn URL (Slug) không hợp lệ.",
        status: 400,
      };
    }
    const taken = await slugExists(options.model, normalized, options.excludeId);
    if (taken) {
      return {
        error:
          options.model === "category"
            ? "Slug danh mục này đã tồn tại. Vui lòng nhập slug khác hoặc để trống để tự tạo."
            : "Đường dẫn URL (Slug) này đã tồn tại. Vui lòng nhập slug khác hoặc để trống để tự tạo.",
        status: 409,
      };
    }
    return { slug: normalized };
  }

  const base =
    slugifyVi(options.fallbackText) ||
    (options.model === "laptop" ? "laptop" : "danh-muc");

  if (!(await slugExists(options.model, base, options.excludeId))) {
    return { slug: base };
  }

  for (let i = 2; i <= 50; i++) {
    const candidate = `${base}-${i}`;
    if (!(await slugExists(options.model, candidate, options.excludeId))) {
      return { slug: candidate };
    }
  }

  return { slug: `${base}-${Date.now().toString().slice(-4)}` };
}

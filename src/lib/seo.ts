import type { Metadata } from "next";
import { DEFAULT_BRAND, deriveShortArea } from "./brand-defaults";

export interface SeoBreadcrumbItem {
  name: string;
  path: string;
}

export interface SeoFaqItem {
  question: string;
  answer: string;
}

export interface SeoReviewItem {
  reviewerName: string;
  rating: number;
  comment: string;
  createdAt: Date;
}

export interface SeoStoreSetting {
  storeName: string;
  shortArea?: string;
  regionName?: string;
  tagline: string;
  phone: string;
  zaloUrl: string;
  facebookUrl?: string;
  address: string;
  googleMapUrl: string;
  workingHours: string;
  siteUrl?: string;
}

export function getSiteUrl(overrideSiteUrl?: string | null): string {
  const custom = overrideSiteUrl?.trim();
  const normalizedCustom =
    custom && /^https?:\/\//i.test(custom)
      ? custom
      : custom
      ? `https://${custom}`
      : "";
  const raw =
    normalizedCustom ||
    process.env.NEXT_PUBLIC_SITE_URL ||
    (process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : "") ||
    (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "") ||
    "http://localhost:3000";
  return raw.replace(/\/+$/, "");
}

export function toAbsoluteUrl(
  pathOrUrl?: string | null,
  overrideSiteUrl?: string | null
): string | undefined {
  if (!pathOrUrl) return undefined;
  const trimmed = pathOrUrl.trim();
  if (!trimmed) return undefined;
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  const base = getSiteUrl(overrideSiteUrl);
  return trimmed.startsWith("/") ? `${base}${trimmed}` : `${base}/${trimmed}`;
}

export function resolveOgImageUrl(
  imageUrl?: string | null,
  fallbackUrl: string | null = "/defaults/og-image.png",
  overrideSiteUrl?: string | null
): string | undefined {
  const candidate = imageUrl?.trim();
  const chosen =
    candidate && !candidate.startsWith("data:")
      ? candidate
      : fallbackUrl?.trim() && !fallbackUrl.trim().startsWith("data:")
      ? fallbackUrl.trim()
      : "/defaults/og-image.png";

  const cleanNoQuery = chosen.split("?")[0].split("#")[0];
  if (/\.webp$/i.test(cleanNoQuery)) {
    const base = getSiteUrl(overrideSiteUrl);
    return `${base}/og-image.jpg?src=${encodeURIComponent(chosen)}`;
  }

  return toAbsoluteUrl(chosen, overrideSiteUrl);
}

export function inferOgImageMimeType(ogImage: string): "image/jpeg" | "image/png" {
  return ogImage.includes("/og-image.jpg") ||
    ogImage.includes("/api/og-image") ||
    /\.jpe?g(\?|#|$)/i.test(ogImage)
    ? "image/jpeg"
    : "image/png";
}

export function buildShareMetadata(params: {
  title: string;
  shareTitle?: string;
  description: string;
  canonicalPath: string;
  siteUrl: string;
  storeName: string;
  imageUrl?: string | null;
  defaultImageUrl?: string | null;
  type?: "website" | "article";
  publishedTime?: string;
  modifiedTime?: string;
  robots?: Metadata["robots"];
}): Metadata {
  const ogTitle = (params.shareTitle || params.title).trim();
  const ogImage = resolveOgImageUrl(
    params.imageUrl,
    params.defaultImageUrl || "/defaults/og-image.png",
    params.siteUrl
  );
  const url = toAbsoluteUrl(params.canonicalPath, params.siteUrl);

  return {
    title: params.title,
    description: params.description,
    robots: params.robots,
    alternates: { canonical: url },
    openGraph: {
      title: ogTitle,
      description: params.description,
      type: params.type || "website",
      locale: "vi_VN",
      siteName: params.storeName,
      url,
      ...(params.publishedTime ? { publishedTime: params.publishedTime } : {}),
      ...(params.modifiedTime ? { modifiedTime: params.modifiedTime } : {}),
      images: ogImage
        ? [
            {
              url: ogImage,
              width: 1200,
              height: 630,
              alt: ogTitle,
              type: inferOgImageMimeType(ogImage),
            },
          ]
        : undefined,
    },
    twitter: {
      card: "summary_large_image",
      title: ogTitle,
      description: params.description,
      images: ogImage ? [ogImage] : undefined,
    },
  };
}

export function serializeJsonLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}

function parseWorkingHoursRange(workingHours: string): {
  opens: string;
  closes: string;
} {
  const matches = workingHours.match(/\b(\d{1,2}:\d{2})\b/g);
  if (matches && matches.length >= 2) {
    return {
      opens: matches[0].padStart(5, "0"),
      closes: matches[1].padStart(5, "0"),
    };
  }
  return { opens: "08:30", closes: "21:00" };
}

function resolveAvailability(status: string): string {
  if (status === "SOLD") return "https://schema.org/OutOfStock";
  if (status === "PREORDER") return "https://schema.org/PreOrder";
  return "https://schema.org/InStock";
}

function resolveItemCondition(condition: string): string {
  if (/(mới\s*100%|new\s*seal|brand\s*new)/i.test(condition)) {
    return "https://schema.org/NewCondition";
  }
  return "https://schema.org/UsedCondition";
}

function resolveEffectivePrice(
  price: number,
  flashSalePrice?: number | null,
  flashSaleEndsAt?: Date | null
): { effectivePrice: number; isFlashSaleActive: boolean } {
  const now = new Date();
  const isFlashSaleActive =
    flashSalePrice != null &&
    flashSalePrice > 0 &&
    flashSalePrice < price &&
    flashSaleEndsAt != null &&
    flashSaleEndsAt > now;

  return {
    effectivePrice: isFlashSaleActive ? (flashSalePrice as number) : price,
    isFlashSaleActive,
  };
}

export function buildBreadcrumbJsonLd(
  items: SeoBreadcrumbItem[],
  overrideSiteUrl?: string | null
) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, idx) => ({
      "@type": "ListItem",
      position: idx + 1,
      name: item.name,
      item: toAbsoluteUrl(item.path, overrideSiteUrl),
    })),
  };
}

export function buildComputerStoreJsonLd(
  setting: SeoStoreSetting,
  options?: { logoUrl?: string | null; heroImageUrl?: string | null }
) {
  const siteUrl = getSiteUrl(setting.siteUrl);
  const { opens, closes } = parseWorkingHoursRange(setting.workingHours);
  const locality = deriveShortArea(
    setting.shortArea,
    setting.address,
    setting.storeName
  );
  const region = setting.regionName?.trim() || DEFAULT_BRAND.regionName;
  const images = Array.from(
    new Set(
      [
        toAbsoluteUrl(options?.logoUrl, setting.siteUrl),
        toAbsoluteUrl(options?.heroImageUrl, setting.siteUrl),
      ].filter((img): img is string => Boolean(img))
    )
  );

  return {
    "@context": "https://schema.org",
    "@type": "ComputerStore",
    "@id": `${siteUrl}/#store`,
    name: setting.storeName,
    description: setting.tagline,
    url: siteUrl,
    telephone: setting.phone,
    priceRange: "$$",
    image: images.length > 0 ? images : undefined,
    address: {
      "@type": "PostalAddress",
      streetAddress: setting.address,
      addressLocality: locality,
      addressRegion: region,
      addressCountry: "VN",
    },
    openingHoursSpecification: [
      {
        "@type": "OpeningHoursSpecification",
        dayOfWeek: [
          "Monday",
          "Tuesday",
          "Wednesday",
          "Thursday",
          "Friday",
          "Saturday",
          "Sunday",
        ],
        opens,
        closes,
      },
    ],
    hasMap: setting.googleMapUrl || undefined,
    sameAs: (() => {
      const links = [setting.zaloUrl, setting.facebookUrl]
        .map((v) => v?.trim())
        .filter((v): v is string => Boolean(v));
      return links.length > 0 ? links : undefined;
    })(),
  };
}

export function buildWebSiteJsonLd(
  setting: Pick<SeoStoreSetting, "storeName" | "tagline" | "siteUrl">
) {
  const siteUrl = getSiteUrl(setting.siteUrl);
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": `${siteUrl}/#website`,
    name: setting.storeName,
    description: setting.tagline,
    url: siteUrl,
    potentialAction: {
      "@type": "SearchAction",
      target: {
        "@type": "EntryPoint",
        urlTemplate: `${siteUrl}/laptop?q={search_term_string}`,
      },
      "query-input": "required name=search_term_string",
    },
  };
}

export function buildProductJsonLd(input: {
  id: string;
  title: string;
  slug: string;
  brand: string;
  modelCode: string;
  categoryName: string;
  price: number;
  flashSalePrice: number | null;
  flashSaleEndsAt: Date | null;
  status: string;
  condition: string;
  warranty: string;
  shortSummary: string;
  cpu: string;
  ram: string;
  ssd: string;
  gpu: string;
  screen: string;
  coverImageUrl: string | null;
  galleryImages: string[];
  storeName: string;
  siteUrl?: string | null;
  reviews: SeoReviewItem[];
}) {
  const siteUrl = getSiteUrl(input.siteUrl);
  const productUrl = `${siteUrl}/laptop/${input.slug}`;
  const { effectivePrice, isFlashSaleActive } = resolveEffectivePrice(
    input.price,
    input.flashSalePrice,
    input.flashSaleEndsAt
  );
  const priceValidUntil = isFlashSaleActive && input.flashSaleEndsAt
    ? input.flashSaleEndsAt.toISOString().split("T")[0]
    : new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split("T")[0];

  const rawImages = Array.from(
    new Set(
      [input.coverImageUrl, ...input.galleryImages]
        .map((url) => toAbsoluteUrl(url, input.siteUrl))
        .filter((url): url is string => Boolean(url))
    )
  );
  const fallbackProductImage = toAbsoluteUrl("/defaults/og-image.png", input.siteUrl);
  const images =
    rawImages.length > 0
      ? rawImages
      : fallbackProductImage
      ? [fallbackProductImage]
      : [];

  const additionalProperty = [
    { name: "CPU", value: input.cpu },
    { name: "RAM", value: input.ram },
    { name: "Ổ cứng SSD", value: input.ssd },
    { name: "Card đồ họa", value: input.gpu },
    { name: "Màn hình", value: input.screen },
    { name: "Tình trạng", value: input.condition },
    { name: "Bảo hành", value: input.warranty },
  ]
    .filter((prop) => prop.value && prop.value.trim() && prop.value.trim() !== "-")
    .map((prop) => ({
      "@type": "PropertyValue",
      name: prop.name,
      value: prop.value.trim(),
    }));

  const ratingSummary =
    input.reviews.length > 0
      ? {
          aggregateRating: {
            "@type": "AggregateRating",
            ratingValue:
              Math.round(
                (input.reviews.reduce((sum, r) => sum + r.rating, 0) /
                  input.reviews.length) *
                  10
              ) / 10,
            reviewCount: input.reviews.length,
            bestRating: 5,
            worstRating: 1,
          },
          review: input.reviews.slice(0, 5).map((r) => ({
            "@type": "Review",
            author: {
              "@type": "Person",
              name: r.reviewerName,
            },
            datePublished: r.createdAt.toISOString().split("T")[0],
            reviewBody: r.comment,
            reviewRating: {
              "@type": "Rating",
              ratingValue: r.rating,
              bestRating: 5,
              worstRating: 1,
            },
          })),
        }
      : {};

  return {
    "@context": "https://schema.org",
    "@type": "Product",
    "@id": `${productUrl}#product`,
    name: input.title,
    description: input.shortSummary,
    sku: input.modelCode.trim() || input.id,
    mpn: input.modelCode.trim() || undefined,
    category: input.categoryName,
    brand: {
      "@type": "Brand",
      name: input.brand,
    },
    image: images.length > 0 ? images : undefined,
    additionalProperty:
      additionalProperty.length > 0 ? additionalProperty : undefined,
    offers: {
      "@type": "Offer",
      url: productUrl,
      priceCurrency: "VND",
      price: effectivePrice,
      priceValidUntil,
      itemCondition: resolveItemCondition(input.condition),
      availability: resolveAvailability(input.status),
      hasMerchantReturnPolicy: {
        "@type": "MerchantReturnPolicy",
        applicableCountry: "VN",
        returnPolicyCategory:
          "https://schema.org/MerchantReturnFiniteReturnWindow",
        merchantReturnDays: 7,
        returnMethod: "https://schema.org/ReturnInStore",
        returnFees: "https://schema.org/FreeReturn",
      },
      shippingDetails: {
        "@type": "OfferShippingDetails",
        shippingRate: {
          "@type": "MonetaryAmount",
          value: "0",
          currency: "VND",
        },
        shippingDestination: {
          "@type": "DefinedRegion",
          addressCountry: "VN",
        },
      },
      seller: {
        "@type": "Organization",
        name: input.storeName,
        url: siteUrl,
      },
    },
    ...ratingSummary,
  };
}

export function buildFaqJsonLd(faqs: SeoFaqItem[]) {
  const validFaqs = faqs.filter(
    (f) => f.question && f.question.trim() && f.answer && f.answer.trim()
  );
  if (validFaqs.length === 0) return null;

  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: validFaqs.map((f) => ({
      "@type": "Question",
      name: f.question.trim(),
      acceptedAnswer: {
        "@type": "Answer",
        text: f.answer.trim(),
      },
    })),
  };
}

export function buildCatalogItemListJsonLd(input: {
  pageTitle: string;
  pageDescription: string;
  pagePath: string;
  siteUrl?: string | null;
  items: Array<{
    title: string;
    slug: string;
    price: number;
    flashSalePrice?: number | null;
    flashSaleEndsAt?: Date | null;
    status: string;
    coverImageUrl: string | null;
  }>;
}) {
  const pageUrl =
    toAbsoluteUrl(input.pagePath, input.siteUrl) || getSiteUrl(input.siteUrl);
  return {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: input.pageTitle,
    description: input.pageDescription,
    url: pageUrl,
    mainEntity: {
      "@type": "ItemList",
      numberOfItems: input.items.length,
      itemListElement: input.items.map((item, idx) => {
        const { effectivePrice } = resolveEffectivePrice(
          item.price,
          item.flashSalePrice,
          item.flashSaleEndsAt
        );
        return {
          "@type": "ListItem",
          position: idx + 1,
          url: toAbsoluteUrl(`/laptop/${item.slug}`, input.siteUrl),
          name: item.title,
          image: toAbsoluteUrl(item.coverImageUrl, input.siteUrl),
          item: {
            "@type": "Product",
            name: item.title,
            url: toAbsoluteUrl(`/laptop/${item.slug}`, input.siteUrl),
            image: toAbsoluteUrl(item.coverImageUrl, input.siteUrl),
            offers: {
              "@type": "Offer",
              priceCurrency: "VND",
              price: effectivePrice,
              availability: resolveAvailability(item.status),
            },
          },
        };
      }),
    },
  };
}

export function buildBlogPostingJsonLd(input: {
  title: string;
  slug: string;
  description: string;
  coverImageUrl: string | null;
  tags: string[];
  createdAt: Date;
  updatedAt: Date;
  storeName: string;
  siteUrl?: string | null;
  logoUrl?: string | null;
}) {
  const siteUrl = getSiteUrl(input.siteUrl);
  const articleUrl = `${siteUrl}/tin-tuc/${input.slug}`;
  const imageUrl =
    toAbsoluteUrl(input.coverImageUrl, input.siteUrl) ||
    toAbsoluteUrl("/defaults/og-image.png", input.siteUrl);
  const publisherLogoUrl = toAbsoluteUrl(input.logoUrl, input.siteUrl);

  return {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    "@id": `${articleUrl}#article`,
    headline: input.title,
    description: input.description,
    url: articleUrl,
    image: imageUrl ? [imageUrl] : undefined,
    datePublished: input.createdAt.toISOString(),
    dateModified: input.updatedAt.toISOString(),
    keywords: input.tags.length > 0 ? input.tags.join(", ") : undefined,
    author: {
      "@type": "Organization",
      name: input.storeName,
      url: siteUrl,
    },
    publisher: {
      "@type": "Organization",
      name: input.storeName,
      url: siteUrl,
      logo: publisherLogoUrl
        ? {
            "@type": "ImageObject",
            url: publisherLogoUrl,
          }
        : undefined,
    },
    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": articleUrl,
    },
  };
}

/**
 * Sinh Meta Title & Meta Description tối ưu tỷ lệ click (CTR) cho trang sản phẩm laptop
 * khi admin chưa nhập metaTitle / metaDescription thủ công.
 */
export function buildCtrLaptopMeta(
  laptop: {
    title: string;
    price: number;
    flashSalePrice?: number | null;
    flashSaleEndsAt?: Date | null;
    status: string;
    condition: string;
    warranty: string;
    cpu: string;
    ram: string;
    ssd: string;
    gpu: string;
    shortSummary?: string | null;
  },
  setting: {
    storeName: string;
    shortArea?: string | null;
    address: string;
  }
): { title: string; description: string } {
  const { effectivePrice, isFlashSaleActive } = resolveEffectivePrice(
    laptop.price,
    laptop.flashSalePrice ?? null,
    laptop.flashSaleEndsAt ?? null
  );
  const priceText = `${(effectivePrice / 1_000_000).toFixed(effectivePrice % 1_000_000 === 0 ? 0 : 1).replace(".", ",")}tr`;
  const shortArea = deriveShortArea(setting.shortArea, setting.address, setting.storeName);
  const prefix =
    laptop.status === "SOLD"
      ? "[Đã bán]"
      : isFlashSaleActive
      ? "[Flash Sale]"
      : "[Sẵn kho]";

  const rawTitle = `${prefix} ${laptop.title} • Chỉ ${priceText} | ${shortArea}`;
  const title =
    rawTitle.length <= 68
      ? rawTitle
      : `${prefix} ${laptop.title.slice(0, 42).trim()} • ${priceText} | ${shortArea}`;

  const specs = [
    laptop.cpu?.split("(")[0].trim(),
    laptop.ram?.split("(")[0].trim(),
    laptop.gpu && /(RTX|GTX|Radeon|Quadro)/i.test(laptop.gpu)
      ? laptop.gpu.split("(")[0].trim()
      : "",
    laptop.ssd?.split("(")[0].trim(),
  ]
    .filter(Boolean)
    .join(" • ");

  const rawDesc = [
    `${laptop.title}`,
    specs ? `(${specs})` : "",
    `giá ${effectivePrice.toLocaleString("vi-VN")}đ.`,
    `${laptop.condition || "Nguyên zin"}, bao test 7 ngày, ${laptop.warranty || "BH 12 tháng"} tại ${setting.storeName} (${setting.address}).`,
  ]
    .filter(Boolean)
    .join(" ");

  const description =
    rawDesc.length <= 160 ? rawDesc : `${rawDesc.slice(0, 157).trim()}...`;

  return { title, description };
}

/**
 * Trích xuất các cặp câu hỏi/trả lời dạng <h3>...?</h3><p>...</p> trong bài blog
 * để xuất thêm Schema FAQPage JSON-LD tăng hiển thị SERP.
 */
export function extractFaqsFromHtml(html: string): SeoFaqItem[] {
  if (!html) return [];
  const results: SeoFaqItem[] = [];
  const regex = /<h[23][^>]*>([\s\S]*?)<\/h[23]>\s*<p[^>]*>([\s\S]*?)<\/p>/gi;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(html)) !== null) {
    const q = match[1].replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
    const a = match[2].replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
    if (q.length >= 12 && (q.endsWith("?") || /^(có nên|tại sao|làm sao|giá|cách|nên mua|bao nhiêu)/i.test(q)) && a.length >= 25) {
      results.push({ question: q, answer: a.slice(0, 400) });
    }
    if (results.length >= 5) break;
  }
  return results;
}

export function buildWebApplicationJsonLd(input: {
  name: string;
  description: string;
  path: string;
  storeName: string;
  siteUrl?: string | null;
}) {
  const siteUrl = getSiteUrl(input.siteUrl);
  const url = toAbsoluteUrl(input.path, input.siteUrl) || siteUrl;
  return {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: input.name,
    description: input.description,
    url,
    applicationCategory: "UtilitiesApplication",
    operatingSystem: "Any",
    offers: {
      "@type": "Offer",
      price: "0",
      priceCurrency: "VND",
    },
    provider: {
      "@type": "Organization",
      name: input.storeName,
      url: siteUrl,
    },
  };
}

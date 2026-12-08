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
  tagline: string;
  phone: string;
  zaloUrl: string;
  address: string;
  googleMapUrl: string;
  workingHours: string;
}

export function getSiteUrl(): string {
  const raw =
    process.env.NEXT_PUBLIC_SITE_URL ||
    (process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : "") ||
    (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "") ||
    "http://localhost:3000";
  return raw.replace(/\/+$/, "");
}

export function toAbsoluteUrl(pathOrUrl?: string | null): string | undefined {
  if (!pathOrUrl) return undefined;
  const trimmed = pathOrUrl.trim();
  if (!trimmed) return undefined;
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  const base = getSiteUrl();
  return trimmed.startsWith("/") ? `${base}${trimmed}` : `${base}/${trimmed}`;
}

export function resolveOgImageUrl(
  imageUrl?: string | null,
  fallbackUrl: string | null = "/defaults/og-image.png"
): string | undefined {
  const candidate = imageUrl?.trim();
  if (candidate && !candidate.startsWith("data:")) {
    return toAbsoluteUrl(candidate);
  }
  const fallback = fallbackUrl?.trim();
  if (fallback && !fallback.startsWith("data:")) {
    return toAbsoluteUrl(fallback);
  }
  return toAbsoluteUrl("/defaults/og-image.png");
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

export function buildBreadcrumbJsonLd(items: SeoBreadcrumbItem[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, idx) => ({
      "@type": "ListItem",
      position: idx + 1,
      name: item.name,
      item: toAbsoluteUrl(item.path),
    })),
  };
}

export function buildComputerStoreJsonLd(
  setting: SeoStoreSetting,
  options?: { logoUrl?: string | null; heroImageUrl?: string | null }
) {
  const siteUrl = getSiteUrl();
  const { opens, closes } = parseWorkingHoursRange(setting.workingHours);
  const images = Array.from(
    new Set(
      [
        toAbsoluteUrl(options?.logoUrl),
        toAbsoluteUrl(options?.heroImageUrl),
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
      addressLocality: "Quận Tân Bình",
      addressRegion: "TP. Hồ Chí Minh",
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
    sameAs: setting.zaloUrl ? [setting.zaloUrl] : undefined,
  };
}

export function buildWebSiteJsonLd(setting: Pick<SeoStoreSetting, "storeName" | "tagline">) {
  const siteUrl = getSiteUrl();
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
  reviews: SeoReviewItem[];
}) {
  const siteUrl = getSiteUrl();
  const productUrl = `${siteUrl}/laptop/${input.slug}`;
  const { effectivePrice, isFlashSaleActive } = resolveEffectivePrice(
    input.price,
    input.flashSalePrice,
    input.flashSaleEndsAt
  );
  const priceValidUntil = isFlashSaleActive && input.flashSaleEndsAt
    ? input.flashSaleEndsAt.toISOString().split("T")[0]
    : new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split("T")[0];

  const images = Array.from(
    new Set(
      [input.coverImageUrl, ...input.galleryImages]
        .map((url) => toAbsoluteUrl(url))
        .filter((url): url is string => Boolean(url))
    )
  );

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
  const pageUrl = toAbsoluteUrl(input.pagePath) || getSiteUrl();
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
          url: toAbsoluteUrl(`/laptop/${item.slug}`),
          name: item.title,
          image: toAbsoluteUrl(item.coverImageUrl),
          item: {
            "@type": "Product",
            name: item.title,
            url: toAbsoluteUrl(`/laptop/${item.slug}`),
            image: toAbsoluteUrl(item.coverImageUrl),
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
  logoUrl?: string | null;
}) {
  const siteUrl = getSiteUrl();
  const articleUrl = `${siteUrl}/tin-tuc/${input.slug}`;
  const imageUrl = toAbsoluteUrl(input.coverImageUrl);
  const publisherLogoUrl = toAbsoluteUrl(input.logoUrl);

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

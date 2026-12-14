import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getAdminSession } from "@/lib/auth";
import {
  formatVnd,
  parseJsonSafe,
  sanitizeStringsDeep,
  slugifyVi,
  truncateSafe,
} from "@/lib/format";
import { sanitizeRichHtml, stripHtmlAndBase64ToText } from "@/lib/html-content";
import { DEFAULT_BRAND } from "@/lib/brand-defaults";
import { pingIndexNow } from "@/lib/indexnow";
import {
  allocateUniqueImagesForPost,
  analyzeHardwareIntelligence,
  buildBlogImageUsageTracker,
  buildDeepExpertLongFormArticle,
  callGeminiJsonWithFallback,
  collectCandidateImagesForLaptops,
  countVietnameseWords,
  extractCleanImageUrlsFromHtml,
  weaveVividFiguresIntoHtml,
  type BlogEngineLaptopRow,
} from "@/lib/ai-blog-engine";

const TARGET_POSTS_PER_LAPTOP = 5;

const postBodySchema = z.object({
  laptopId: z.string().trim().min(1),
});

interface WebSearchSource {
  url: string;
  domain: string;
  title: string;
  snippet: string;
  extractedText: string;
  imageUrls: string[];
}

const ARTICLE_ANGLES = [
  {
    key: "design-overview" as const,
    label: "Đánh giá tổng quan, Thiết kế & Giá trị đầu tư",
    titleTemplates: [
      "Đánh giá chi tiết {title}: Thiết kế, độ hoàn thiện và giá trị thực ở mức {price}",
      "Review {title} ({cpu}): Có đáng mua trong tầm giá {price}?",
    ],
  },
  {
    key: "performance-thermal" as const,
    label: "Hiệu năng thực chiến, Đồ họa & Tản nhiệt khi Stress Test",
    titleTemplates: [
      "Test hiệu năng & tản nhiệt {title}: {cpu} và {gpu} mạnh cỡ nào?",
      "Sức mạnh thực tế của {title} với {ram}, {ssd} khi xử lý công việc nặng",
    ],
  },
  {
    key: "display-battery" as const,
    label: "Trải nghiệm Màn hình, Bàn phím & Thời lượng Pin",
    titleTemplates: [
      "Trải nghiệm màn hình {screen}, bàn phím & pin {battery} trên {title}",
      "{title} dùng cả ngày có ổn không? Đánh giá chi tiết màn hình, phím và pin",
    ],
  },
  {
    key: "buying-guide-check" as const,
    label: "Kinh nghiệm chọn mua nguyên zin & Checklist 15 bước kiểm tra",
    titleTemplates: [
      "Kinh nghiệm chọn mua {title} nguyên zin & Checklist 15 bước kiểm tra thực tế",
      "Trước khi xuống tiền mua {title} giá {price}, cần kiểm tra kỹ những gì?",
    ],
  },
  {
    key: "audience-upgrade" as const,
    label: "Đối tượng phù hợp, So sánh phân khúc & Lộ trình nâng cấp",
    titleTemplates: [
      "{title} phù hợp với ai? Lộ trình nâng cấp {ram} & {ssd} tối ưu nhất",
      "Sinh viên, dân văn phòng hay kỹ thuật có nên chọn {title} không?",
    ],
  },
];

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, " ");
}

function stripTags(html: string): string {
  return decodeHtmlEntities(
    html
      .replace(/<script[\s\S]*?<\/script>/gi, " ")
      .replace(/<style[\s\S]*?<\/style>/gi, " ")
      .replace(/<[^>]+>/g, " ")
  )
    .replace(/\s+/g, " ")
    .trim();
}

function getHostname(rawUrl: string): string {
  try {
    return new URL(rawUrl).hostname.replace(/^www\./, "").toLowerCase();
  } catch {
    return "";
  }
}

function isUsefulArticleUrl(url: string): boolean {
  if (!url.startsWith("http")) return false;
  const host = getHostname(url);
  if (!host) return false;
  const blocked = [
    "google.com",
    "google.com.vn",
    "youtube.com",
    "youtu.be",
    "facebook.com",
    "tiktok.com",
    "instagram.com",
    "shopee.vn",
    "lazada.vn",
    "tiki.vn",
    "duckduckgo.com",
    "bing.com",
  ];
  return !blocked.some((b) => host === b || host.endsWith(`.${b}`));
}

async function searchGoogleUrls(query: string): Promise<WebSearchSource[]> {
  const results: WebSearchSource[] = [];
  const seenDomains = new Set<string>();

  try {
    const res = await fetch(
      `https://www.google.com/search?q=${encodeURIComponent(query)}&hl=vi&gl=vn&num=15`,
      {
        headers: {
          "User-Agent":
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
          "Accept-Language": "vi-VN,vi;q=0.9,en-US;q=0.8,en;q=0.7",
        },
        signal: AbortSignal.timeout(5500),
      }
    );

    if (res.ok) {
      const html = await res.text();
      const anchorRegex =
        /<a[^>]+href="(?:\/url\?q=)?(https?:\/\/[^"&]+)[^"]*"[^>]*>([\s\S]*?)<\/a>/gi;
      let match: RegExpExecArray | null;
      while ((match = anchorRegex.exec(html)) !== null) {
        let rawUrl = match[1];
        try {
          rawUrl = decodeURIComponent(rawUrl);
        } catch {
          // keep raw
        }
        if (!isUsefulArticleUrl(rawUrl)) continue;
        const domain = getHostname(rawUrl);
        if (!domain || seenDomains.has(domain)) continue;

        const inner = match[2];
        const h3Match = inner.match(/<h3[^>]*>([\s\S]*?)<\/h3>/i);
        const title = stripTags(h3Match ? h3Match[1] : inner);
        if (title.length < 12) continue;

        seenDomains.add(domain);
        results.push({
          url: rawUrl,
          domain,
          title,
          snippet: "",
          extractedText: "",
          imageUrls: [],
        });
        if (results.length >= 6) break;
      }
    }
  } catch {
    // Fallback below
  }

  if (results.length < 5) {
    try {
      const res = await fetch(
        `https://html.duckduckgo.com/html/?q=${encodeURIComponent(query)}`,
        {
          headers: {
            "User-Agent":
              "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
          },
          signal: AbortSignal.timeout(5500),
        }
      );
      if (res.ok) {
        const html = await res.text();
        const itemRegex =
          /<a[^>]+class="result__a"[^>]+href="([^"]+)"[^>]*>([\s\S]*?)<\/a>[\s\S]*?(?:<a[^>]+class="result__snippet"[^>]*>([\s\S]*?)<\/a>)?/gi;
        let m: RegExpExecArray | null;
        while ((m = itemRegex.exec(html)) !== null) {
          let href = decodeHtmlEntities(m[1]);
          if (href.includes("uddg=")) {
            const u = new URL(href, "https://html.duckduckgo.com").searchParams.get("uddg");
            if (u) href = u;
          }
          if (!isUsefulArticleUrl(href)) continue;
          const domain = getHostname(href);
          if (!domain || seenDomains.has(domain)) continue;
          const title = stripTags(m[2]);
          const snippet = stripTags(m[3] || "");
          if (title.length < 10) continue;

          seenDomains.add(domain);
          results.push({
            url: href,
            domain,
            title,
            snippet,
            extractedText: snippet,
            imageUrls: [],
          });
          if (results.length >= 6) break;
        }
      }
    } catch {
      // Continue with what we have
    }
  }

  return results.slice(0, 5);
}

async function enrichSourceContent(source: WebSearchSource): Promise<WebSearchSource> {
  try {
    const res = await fetch(source.url, {
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
        Accept: "text/html,application/xhtml+xml",
      },
      signal: AbortSignal.timeout(4500),
    });
    if (!res.ok) return source;
    const html = await res.text();

    const imageUrls = extractCleanImageUrlsFromHtml(html, {
      allowExternalOnlyHttps: true,
    }).slice(0, 3);

    const chunks: string[] = [];
    const blockRegex = /<(p|h2|h3|li)[^>]*>([\s\S]*?)<\/\1>/gi;
    let m: RegExpExecArray | null;
    while ((m = blockRegex.exec(html)) !== null) {
      const text = stripTags(m[2]);
      if (text.length >= 35 && !/cookie|đăng nhập|đăng ký|chính sách bảo mật/i.test(text)) {
        chunks.push(text);
      }
      if (chunks.join(" ").length > 2400) break;
    }

    return {
      ...source,
      extractedText: truncateSafe(chunks.join(" "), 2400) || source.snippet,
      imageUrls,
    };
  } catch {
    return source;
  }
}

async function fetchTop5DistinctWebSources(
  laptop: BlogEngineLaptopRow
): Promise<WebSearchSource[]> {
  const query = `đánh giá ${laptop.title} ${laptop.cpu}`.trim();
  const initial = await searchGoogleUrls(query);
  if (initial.length === 0) return [];
  const enriched = await Promise.all(initial.map((s) => enrichSourceContent(s)));
  return enriched.slice(0, 5);
}

interface GeneratedArticle {
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  tags: string;
  metaTitle: string;
  metaDescription: string;
}

function fillTemplate(tpl: string, laptop: BlogEngineLaptopRow): string {
  return tpl
    .replace(/\{title\}/g, laptop.title)
    .replace(/\{brand\}/g, laptop.brand)
    .replace(/\{cpu\}/g, laptop.cpu)
    .replace(/\{ram\}/g, laptop.ram)
    .replace(/\{ssd\}/g, laptop.ssd)
    .replace(/\{gpu\}/g, laptop.gpu || "VGA tích hợp")
    .replace(/\{screen\}/g, laptop.screen)
    .replace(/\{battery\}/g, laptop.battery || "pin ổn định")
    .replace(/\{price\}/g, formatVnd(laptop.price));
}

async function generateArticlesWithGemini(
  laptop: BlogEngineLaptopRow,
  angles: typeof ARTICLE_ANGLES,
  sources: WebSearchSource[],
  competitor: BlogEngineLaptopRow | null,
  brand: { storeName: string; address: string; phone: string; shortArea: string }
): Promise<GeneratedArticle[] | null> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;

  const hw = analyzeHardwareIntelligence(laptop);
  const sourcesText =
    sources.length > 0
      ? sources
          .map(
            (s, i) =>
              `Nguồn ${i + 1} (${s.domain} - ${s.title}):\n${truncateSafe(
                s.extractedText || s.snippet || s.title,
                950
              )}`
          )
          .join("\n\n")
      : "Không lấy được nội dung web ngoài; hãy viết dựa trên phân tích phần cứng chuyên sâu bên dưới.";

  const competitorNote = competitor
    ? `\nSẢN PHẨM ĐỐI CHIẾU CÙNG PHÂN KHÚC TẠI SHOP (có thể đưa vào bảng so sánh HTML):\n- ${competitor.title} | Giá: ${formatVnd(competitor.price)} | CPU: ${competitor.cpu} | RAM: ${competitor.ram} | SSD: ${competitor.ssd} | GPU: ${competitor.gpu || "Onboard"} | Màn: ${competitor.screen}`
    : "";

  const anglesText = angles
    .map((a, i) => `${i + 1}. Góc độ "${a.label}"`)
    .join("\n");

  const prompt = `Bạn là Tổng Biên Tập Công Nghệ & Chuyên Gia Phần Cứng SEO tại "${brand.storeName}" (${brand.address} - Hotline ${brand.phone}).
Hãy viết ${angles.length} bài blog chuyên sâu HOÀN TOÀN KHÁC NHAU (mỗi bài là một tác phẩm độc lập, không trùng ý, không trùng dàn bài) cho sản phẩm sau:

THÔNG TIN SẢN PHẨM CHÍNH:
- Tên: ${laptop.title} (${laptop.brand} ${laptop.modelCode})
- Danh mục: ${laptop.category.name}
- Giá bán tại shop: ${formatVnd(laptop.price)}
- CPU: ${laptop.cpu} (${hw.cpuClass})
- RAM: ${laptop.ram} | SSD: ${laptop.ssd}
- GPU: ${laptop.gpu || "Đồ họa tích hợp"} (${hw.gpuClass})
- Màn hình: ${laptop.screen}
- Pin: ${laptop.battery || "Tiêu chuẩn"} | Trọng lượng: ${laptop.weight || "Gọn nhẹ"} | Cổng kết nối: ${laptop.ports || "Đầy đủ"}
- Tình trạng: ${laptop.condition} | Bảo hành: ${laptop.warranty || "1 đến 12 tháng"}
- Tóm tắt: ${laptop.shortSummary}${competitorNote}

PHÂN TÍCH KỸ THUẬT CỐT LÕI:
- Tác vụ CPU phù hợp: ${hw.cpuWorkloads}
- Khả năng đồ họa/game: ${hw.gpuBenchmark}
- Khuyến nghị RAM/SSD: ${hw.ramAdvice}

NGUỒN THAM KHẢO TỪ GOOGLE:
${sourcesText}

CÁC GÓC ĐỘ CẦN VIẾT (${angles.length} bài):
${anglesText}

YÊU CẦU BẮT BUỘC VỀ CHẤT LƯỢNG & ĐỘ DÀI:
1. ĐỘ DÀI DÀI & SÂU: Mỗi bài PHẢI dài tối thiểu 1.100 – 1.600 từ tiếng Việt (tuyệt đối không viết sơ sài ngắn cụt), chia thành 5–6 mục <h2> rõ ràng, bên trong có các mục phụ <h3>, đoạn văn phân tích thực tế có chiều sâu, danh sách <ul><li> và <blockquote> nhận định chuyên gia.
2. CÓ BẢNG SO SÁNH / ĐÁNH GIÁ: Mỗi bài hãy chèn ít nhất 1 bảng HTML <table><thead><tr><th>...</th></tr></thead><tbody>...</tbody></table> để tổng hợp thông số, kịch bản hiệu năng hoặc bảng so sánh với máy cùng phân khúc rất dễ đọc.
3. KHÔNG TỰ CHÈN THẺ <img> (hệ thống sẽ tự động gắn các ảnh thực tế khác nhau cho từng bài để không lặp ảnh).
4. Dùng HTML sạch: <h2>, <h3>, <p>, <ul><li>, <ol><li>, <strong>, <em>, <blockquote>, <table>. KHÔNG dùng Markdown ##.
5. Trả về JSON array gồm đúng ${angles.length} phần tử, mỗi phần tử có:
{
  "title": "Tiêu đề SEO thu hút 55-85 ký tự",
  "excerpt": "Tóm tắt hấp dẫn 140-190 ký tự",
  "content": "Nội dung HTML chuyên sâu dài 1100-1600 từ",
  "tags": "tag1, tag2, tag3, tag4",
  "metaTitle": "SEO title <= 60 ký tự",
  "metaDescription": "SEO description <= 155 ký tự"
}
CHỈ TRẢ VỀ JSON ARRAY HỢP LỆ.`;

  const parsed = await callGeminiJsonWithFallback<Array<Record<string, unknown>>>(
    prompt,
    apiKey,
    45000
  );
  if (!Array.isArray(parsed) || parsed.length === 0) return null;

  const built = parsed
    .slice(0, angles.length)
    .map((item, idx) => {
      const angle = angles[idx];
      const title =
        String(item?.title || "").trim() ||
        fillTemplate(angle.titleTemplates[0], laptop);
      const content = sanitizeRichHtml(String(item?.content || ""));
      // Nếu AI viết quá ngắn (< 650 từ), dùng bộ viết sâu nội bộ để đảm bảo chất lượng bài dài chuẩn SEO
      if (!content || countVietnameseWords(content) < 650) {
        return null;
      }
      return {
        title,
        slug: slugifyVi(title),
        excerpt: truncateSafe(
          String(item?.excerpt || stripHtmlAndBase64ToText(content)),
          190
        ),
        content,
        tags: String(
          item?.tags ||
            `${laptop.brand}, ${laptop.modelCode || laptop.category.name}, đánh giá laptop, ${brand.storeName}`
        ),
        metaTitle: truncateSafe(String(item?.metaTitle || title), 60),
        metaDescription: truncateSafe(
          String(item?.metaDescription || stripHtmlAndBase64ToText(content)),
          155
        ),
      };
    })
    .filter((x): x is GeneratedArticle => Boolean(x));

  return built.length === angles.length ? built : null;
}

export async function GET() {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const [laptops, blogs] = await Promise.all([
    prisma.laptopPost.findMany({
      where: { status: { not: "HIDDEN" } },
      orderBy: { createdAt: "desc" },
      select: { id: true, title: true, brand: true, modelCode: true },
    }),
    prisma.blogPost.findMany({
      select: { id: true, relatedLaptopIds: true },
    }),
  ]);

  const countByLaptopId = new Map<string, number>();
  for (const post of blogs) {
    const ids = parseJsonSafe<string[]>(post.relatedLaptopIds, []);
    for (const lid of ids) {
      countByLaptopId.set(lid, (countByLaptopId.get(lid) || 0) + 1);
    }
  }

  const pendingLaptops = laptops
    .map((l) => {
      const existingCount = countByLaptopId.get(l.id) || 0;
      const neededCount = Math.max(0, TARGET_POSTS_PER_LAPTOP - existingCount);
      return {
        id: l.id,
        title: l.title,
        brand: l.brand,
        existingCount,
        neededCount,
      };
    })
    .filter((l) => l.neededCount > 0);

  return NextResponse.json({
    targetPerLaptop: TARGET_POSTS_PER_LAPTOP,
    totalLaptops: laptops.length,
    skippedCount: laptops.length - pendingLaptops.length,
    pendingLaptops,
  });
}

export async function POST(request: NextRequest) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const parsed = postBodySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Thiếu laptopId hợp lệ" }, { status: 400 });
  }

  const laptop = await prisma.laptopPost.findUnique({
    where: { id: parsed.data.laptopId },
    include: { category: { select: { name: true } } },
  });
  if (!laptop) {
    return NextResponse.json(
      { error: "Không tìm thấy sản phẩm Laptop" },
      { status: 404 }
    );
  }

  const [existingBlogs, siblingLaptops, cdnAssets, setting] = await Promise.all([
    prisma.blogPost.findMany({
      select: {
        id: true,
        slug: true,
        title: true,
        coverImageUrl: true,
        content: true,
        relatedLaptopIds: true,
      },
    }),
    prisma.laptopPost.findMany({
      where: { status: { not: "HIDDEN" }, id: { not: laptop.id } },
      include: { category: { select: { name: true } } },
      orderBy: [{ featured: "desc" }, { createdAt: "desc" }],
      take: 30,
    }),
    prisma.mediaAsset.findMany({
      orderBy: { createdAt: "desc" },
      select: { url: true },
      take: 60,
    }),
    prisma.siteSetting.findUnique({ where: { id: "default" } }),
  ]);

  const usedSlugs = new Set(existingBlogs.map((b) => b.slug));
  let existingCount = 0;
  for (const b of existingBlogs) {
    const ids = parseJsonSafe<string[]>(b.relatedLaptopIds, []);
    if (ids.includes(laptop.id)) existingCount++;
  }

  if (existingCount >= TARGET_POSTS_PER_LAPTOP) {
    return NextResponse.json({
      skipped: true,
      laptopId: laptop.id,
      laptopTitle: laptop.title,
      createdCount: 0,
      existingCount,
      totalForLaptop: existingCount,
    });
  }

  const storeName = setting?.storeName || DEFAULT_BRAND.storeName;
  const address = setting?.address || DEFAULT_BRAND.address;
  const phone = setting?.phone || DEFAULT_BRAND.phone;
  const shortArea =
    setting?.shortArea?.trim() ||
    address.split(",").pop()?.trim() ||
    storeName;
  const brandInfo = { storeName, address, phone, shortArea };

  const neededCount = TARGET_POSTS_PER_LAPTOP - existingCount;
  const selectedAngles = Array.from({ length: neededCount }, (_, idx) => {
    return ARTICLE_ANGLES[(existingCount + idx) % ARTICLE_ANGLES.length];
  });

  // Chọn 1 mẫu đối chiếu cùng danh mục/tầm giá trong kho để lập bảng so sánh thông minh
  const competitor =
    siblingLaptops.find(
      (s) =>
        s.categoryId === laptop.categoryId &&
        Math.abs(s.price - laptop.price) <= Math.max(4_000_000, laptop.price * 0.3)
    ) ||
    siblingLaptops.find((s) => s.categoryId === laptop.categoryId) ||
    siblingLaptops[0] ||
    null;

  // Tìm top 5 nguồn bài viết từ Google + trích ảnh review thực tế
  const webSources = await fetchTop5DistinctWebSources(laptop);
  const webImageUrls = webSources.flatMap((s) => s.imageUrls);

  // Xây dựng bộ theo dõi ảnh đã dùng trên toàn bộ Blog để ưu tiên cấp phát ảnh KHÔNG LẶP LẠI
  const imageTracker = buildBlogImageUsageTracker(existingBlogs);
  const candidateImages = collectCandidateImagesForLaptops({
    targetLaptops: [laptop],
    siblingLaptops,
    webImageUrls,
    cdnAssetUrls: cdnAssets.map((a) => a.url),
    brand: brandInfo,
  });

  // Viết bài dài chuyên sâu qua Gemini (nếu có key) hoặc bộ Deep Editorial nội bộ
  const aiArticles = await generateArticlesWithGemini(
    laptop,
    selectedAngles,
    webSources,
    competitor,
    brandInfo
  );
  const usedAi = aiArticles && aiArticles.length === neededCount ? "gemini" : "smart-editorial";

  const rawArticles: GeneratedArticle[] =
    aiArticles && aiArticles.length === neededCount
      ? aiArticles
      : selectedAngles.map((angle, idx) => {
          const src = webSources[idx % Math.max(1, webSources.length)];
          const built = buildDeepExpertLongFormArticle({
            angleKey: angle.key,
            laptop,
            competitor,
            sourceSnippet: src?.extractedText || src?.snippet,
            sourceDomain: src?.domain,
            brand: brandInfo,
          });
          return {
            title: built.title,
            slug: slugifyVi(built.title),
            excerpt: built.excerpt,
            content: built.contentHtml,
            tags: built.tags,
            metaTitle: built.metaTitle,
            metaDescription: built.metaDescription,
          };
        });

  const createdPosts = [];
  for (let idx = 0; idx < rawArticles.length; idx++) {
    const article = rawArticles[idx];

    // Cấp phát ảnh bìa + 2-3 ảnh minh họa riêng cho bài viết này (ưu tiên ảnh chưa dùng ở các bài trước)
    const { coverImageUrl, inlineImages } = allocateUniqueImagesForPost({
      candidates: candidateImages,
      tracker: imageTracker,
      desiredInlineCount: 3,
      angleOffset: existingCount + idx,
    });

    const vividBase = weaveVividFiguresIntoHtml(
      article.content,
      coverImageUrl,
      inlineImages
    );
    const hasProductLink = vividBase.includes(`/laptop/${laptop.slug}`);
    const internalLinkFooter = hasProductLink
      ? ""
      : `<blockquote><p><strong>Gợi ý sẵn kho:</strong> Xem cấu hình chi tiết, ảnh thực tế và giá ưu đãi của <a href="/laptop/${laptop.slug}">${laptop.title}</a> tại ${brandInfo.storeName} — kiểm tra kỹ <a href="/quy-trinh-test">15 bước nguyên zin</a>, bao test 7 ngày, hoặc tham khảo thêm <a href="/mua-laptop/laptop-cu-nguyen-zin-hcm">kho laptop cũ nguyên zin TP.HCM</a>.</p></blockquote>`;
    const vividContent = `${vividBase}${internalLinkFooter}`;

    let baseSlug = slugifyVi(article.slug || article.title) || `review-${laptop.slug}`;
    let finalSlug = baseSlug;
    let suffix = 2;
    while (usedSlugs.has(finalSlug)) {
      finalSlug = `${baseSlug}-${suffix}`;
      suffix++;
    }
    usedSlugs.add(finalSlug);

    const cleanPayload = sanitizeStringsDeep({
      title: article.title,
      slug: finalSlug,
      excerpt:
        article.excerpt ||
        truncateSafe(stripHtmlAndBase64ToText(vividContent), 190),
      content: vividContent,
      coverImageUrl,
      tags: article.tags,
      metaTitle: article.metaTitle,
      metaDescription: article.metaDescription,
      relatedLaptopIds: JSON.stringify([laptop.id]),
      published: true,
    });

    const created = await prisma.blogPost.create({
      data: cleanPayload,
    });
    createdPosts.push(created);
  }

  if (createdPosts.length > 0) {
    pingIndexNow(
      createdPosts.map((p) => `/tin-tuc/${p.slug}`),
      setting?.siteUrl
    ).catch(() => undefined);
  }

  return NextResponse.json({
    skipped: false,
    laptopId: laptop.id,
    laptopTitle: laptop.title,
    createdCount: createdPosts.length,
    existingCount,
    totalForLaptop: existingCount + createdPosts.length,
    sourcesFound: webSources.length,
    uniqueImagePoolSize: candidateImages.length,
    usedAi,
    posts: createdPosts,
  });
}

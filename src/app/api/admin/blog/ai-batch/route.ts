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

const TARGET_POSTS_PER_LAPTOP = 5;

const postBodySchema = z.object({
  laptopId: z.string().trim().min(1),
});

interface LaptopContextRow {
  id: string;
  title: string;
  slug: string;
  brand: string;
  modelCode: string;
  price: number;
  cpu: string;
  ram: string;
  ssd: string;
  gpu: string;
  screen: string;
  battery: string;
  weight: string;
  condition: string;
  shortSummary: string;
  coverImageUrl: string | null;
  category: { name: string };
}

interface WebSearchSource {
  url: string;
  domain: string;
  title: string;
  snippet: string;
  extractedText: string;
}

const ARTICLE_ANGLES = [
  {
    key: "design-overview",
    label: "Đánh giá tổng quan & Thiết kế",
    titleTemplates: [
      "Đánh giá chi tiết {title}: Thiết kế, độ hoàn thiện và trải nghiệm thực tế",
      "Review {title} ({cpu}): Có đáng mua trong tầm giá {price}?",
    ],
  },
  {
    key: "performance-thermal",
    label: "Hiệu năng & Tản nhiệt thực chiến",
    titleTemplates: [
      "Test hiệu năng {title}: {cpu} và {gpu} xử lý công việc nặng ra sao?",
      "Sức mạnh thực tế của {title} với {ram}, {ssd} & khả năng tản nhiệt",
    ],
  },
  {
    key: "display-battery",
    label: "Màn hình, Bàn phím & Thời lượng Pin",
    titleTemplates: [
      "Trải nghiệm màn hình {screen} và pin {battery} trên {title}",
      "{title} dùng cả ngày có ổn không? Đánh giá màn hình, phím gõ và pin",
    ],
  },
  {
    key: "buying-guide-check",
    label: "Kinh nghiệm chọn mua & Checklist 15 bước",
    titleTemplates: [
      "Kinh nghiệm chọn mua {title} chuẩn zin & 15 bước test máy không thể bỏ qua",
      "Trước khi xuống tiền mua {title} giá {price}, cần kiểm tra những gì?",
    ],
  },
  {
    key: "audience-upgrade",
    label: "Đối tượng phù hợp & Tối ưu nâng cấp",
    titleTemplates: [
      "{title} phù hợp với ai? Gợi ý nâng cấp {ram} & {ssd} tối ưu chi phí",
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
      // Match Google organic /url?q=... or direct <a href="https://..."><h3>...</h3>
      const anchorRegex = /<a[^>]+href="(?:\/url\?q=)?(https?:\/\/[^"&]+)[^"]*"[^>]*>([\s\S]*?)<\/a>/gi;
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
        });
        if (results.length >= 6) break;
      }
    }
  } catch {
    // Fallback below
  }

  // Fallback to DuckDuckGo HTML if Google returned < 5 sources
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

    // Extract meaningful paragraphs and headings
    const chunks: string[] = [];
    const blockRegex = /<(p|h2|h3|li)[^>]*>([\s\S]*?)<\/\1>/gi;
    let m: RegExpExecArray | null;
    while ((m = blockRegex.exec(html)) !== null) {
      const text = stripTags(m[2]);
      if (text.length >= 35 && !/cookie|đăng nhập|đăng ký|chính sách bảo mật/i.test(text)) {
        chunks.push(text);
      }
      if (chunks.join(" ").length > 1800) break;
    }

    return {
      ...source,
      extractedText: truncateSafe(chunks.join(" "), 1800) || source.snippet,
    };
  } catch {
    return source;
  }
}

async function fetchTop5DistinctWebSources(laptop: LaptopContextRow): Promise<WebSearchSource[]> {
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

function fillTemplate(tpl: string, laptop: LaptopContextRow): string {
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
  laptop: LaptopContextRow,
  angles: typeof ARTICLE_ANGLES,
  sources: WebSearchSource[]
): Promise<GeneratedArticle[] | null> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;

  const sourcesText =
    sources.length > 0
      ? sources
          .map(
            (s, i) =>
              `Nguồn ${i + 1} (${s.domain} - ${s.title}):\n${truncateSafe(
                s.extractedText || s.snippet || s.title,
                700
              )}`
          )
          .join("\n\n")
      : "Không lấy được nội dung web ngoài; hãy viết dựa trên thông số thực tế của sản phẩm.";

  const anglesText = angles
    .map((a, i) => `${i + 1}. Góc độ "${a.label}"`)
    .join("\n");

  const imgHtmlNote = laptop.coverImageUrl
    ? `Chèn đúng 1 thẻ ảnh sản phẩm vào đầu hoặc giữa mỗi bài: <p><img src="${laptop.coverImageUrl}" alt="${laptop.title}" /></p>`
    : "";

  const prompt = `Bạn là biên tập viên công nghệ SEO tại ĐỨC PHÚC Laptop (chuyên laptop likenew & laptop kỹ thuật/văn phòng/gaming).
Hãy viết ${angles.length} bài blog đánh giá HOÀN TOÀN KHÁC NHAU (không trùng lặp ý, mỗi bài khai thác một góc độ riêng) cho sản phẩm sau, dựa trên thông tin tổng hợp từ top bài viết Google bên dưới:

SẢN PHẨM:
- Tên: ${laptop.title} (${laptop.brand} ${laptop.modelCode})
- Danh mục: ${laptop.category.name}
- Giá bán tại shop: ${formatVnd(laptop.price)}
- CPU: ${laptop.cpu}
- RAM: ${laptop.ram} | SSD: ${laptop.ssd}
- GPU: ${laptop.gpu}
- Màn hình: ${laptop.screen}
- Pin: ${laptop.battery} | Trọng lượng: ${laptop.weight}
- Tình trạng: ${laptop.condition}
- Tóm tắt: ${laptop.shortSummary}

TOP BÀI VIẾT THAM KHẢO TỪ GOOGLE:
${sourcesText}

CÁC GÓC ĐỘ CẦN VIẾT (${angles.length} bài):
${anglesText}

YÊU CẦU:
1. Mỗi bài viết dùng định dạng HTML sạch gồm <h2>, <h3>, <p>, <ul><li>, <strong> (KHÔNG dùng markdown ##). ${imgHtmlNote}
2. Viết lại hoàn toàn bằng văn phong tự nhiên, chuyên sâu tiếng Việt, không copy nguyên văn nguồn tham khảo.
3. Trả về JSON array gồm đúng ${angles.length} phần tử, mỗi phần tử có:
{
  "title": "Tiêu đề SEO hấp dẫn 55-75 ký tự",
  "excerpt": "Tóm tắt ngắn 120-160 ký tự",
  "content": "Nội dung HTML đầy đủ 400-700 từ",
  "tags": "tag1, tag2, tag3, tag4",
  "metaTitle": "SEO title <= 60 ký tự",
  "metaDescription": "SEO description <= 155 ký tự"
}
CHỈ TRẢ VỀ JSON ARRAY HỢP LỆ.`;

  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(
        apiKey
      )}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: {
            temperature: 0.78,
            responseMimeType: "application/json",
          },
        }),
        signal: AbortSignal.timeout(25000),
      }
    );

    if (!res.ok) return null;
    const json = await res.json();
    const rawText = json?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!rawText) return null;

    const parsed = JSON.parse(rawText);
    if (!Array.isArray(parsed) || parsed.length === 0) return null;

    return parsed
      .slice(0, angles.length)
      .map((item, idx) => {
        const title = String(item?.title || "").trim() || fillTemplate(angles[idx].titleTemplates[0], laptop);
        const content = sanitizeRichHtml(String(item?.content || ""));
        if (!content || stripHtmlAndBase64ToText(content).length < 80) return null;
        return {
          title,
          slug: slugifyVi(title),
          excerpt: truncateSafe(
            String(item?.excerpt || stripHtmlAndBase64ToText(content)),
            175
          ),
          content,
          tags: String(item?.tags || `${laptop.brand}, ${laptop.modelCode}, đánh giá laptop`),
          metaTitle: truncateSafe(String(item?.metaTitle || title), 60),
          metaDescription: truncateSafe(
            String(item?.metaDescription || stripHtmlAndBase64ToText(content)),
            155
          ),
        };
      })
      .filter((x): x is GeneratedArticle => Boolean(x));
  } catch {
    return null;
  }
}

function buildFallbackArticles(
  laptop: LaptopContextRow,
  angles: typeof ARTICLE_ANGLES,
  sources: WebSearchSource[]
): GeneratedArticle[] {
  const imgBlock = laptop.coverImageUrl
    ? `<p><img src="${laptop.coverImageUrl}" alt="${laptop.title}" /></p>`
    : "";

  return angles.map((angle, idx) => {
    const src = sources[idx % Math.max(1, sources.length)];
    const sourceInsight = src?.extractedText
      ? `<p>Theo tổng hợp đánh giá thực tế từ giới công nghệ, mẫu <strong>${laptop.title}</strong> ghi nhận nhiều điểm sáng đáng chú ý: <em>"${truncateSafe(
          src.extractedText,
          280
        )}"</em></p>`
      : "";

    const title = fillTemplate(angle.titleTemplates[idx % angle.titleTemplates.length], laptop);
    let bodyHtml = "";

    if (angle.key === "design-overview") {
      bodyHtml = `${imgBlock}
<h2>1. Tổng quan thiết kế &amp; chất lượng hoàn thiện của ${laptop.title}</h2>
<p><strong>${laptop.title}</strong> (${laptop.brand} ${laptop.modelCode}) thuộc phân khúc <strong>${laptop.category.name}</strong>, nổi bật với ngoại hình chắc chắn, trọng lượng khoảng <strong>${laptop.weight}</strong> phù hợp mang theo làm việc hàng ngày.</p>
${sourceInsight}
<h2>2. Thông số cốt lõi &amp; trải nghiệm thực tế</h2>
<ul>
  <li><strong>Bộ vi xử lý:</strong> ${laptop.cpu} đảm bảo độ mượt ổn định lâu dài.</li>
  <li><strong>Bộ nhớ &amp; lưu trữ:</strong> ${laptop.ram} cùng ổ cứng ${laptop.ssd} truy xuất dữ liệu nhanh.</li>
  <li><strong>Hiển thị &amp; Đồ họa:</strong> Màn hình ${laptop.screen} kết hợp ${laptop.gpu}.</li>
  <li><strong>Tình trạng máy tại shop:</strong> ${laptop.condition} — mức giá tham khảo ${formatVnd(laptop.price)}.</li>
</ul>
<h3>Kết luận nhanh</h3>
<p>${laptop.shortSummary || `${laptop.title} là lựa chọn cân bằng giữa độ bền, hiệu năng và mức giá hợp lý tại ĐỨC PHÚC Laptop.`}</p>`;
    } else if (angle.key === "performance-thermal") {
      bodyHtml = `${imgBlock}
<h2>1. Phân tích sức mạnh ${laptop.cpu} và ${laptop.gpu}</h2>
<p>Điểm đáng giá nhất trên <strong>${laptop.title}</strong> nằm ở nền tảng <strong>${laptop.cpu}</strong> đi cùng <strong>${laptop.gpu}</strong>. Khi mở nhiều tab trình duyệt, xử lý bảng tính nặng hoặc chạy phần mềm chuyên ngành, máy phản hồi tức thì và ít xảy ra hiện tượng nghẽn cổ chai.</p>
${sourceInsight}
<h2>2. Đa nhiệm ${laptop.ram}, tốc độ ${laptop.ssd} &amp; độ ổn định nhiệt độ</h2>
<ul>
  <li><strong>Đa nhiệm mượt mà:</strong> Dung lượng ${laptop.ram} giúp chuyển đổi qua lại giữa các ứng dụng nặng mà không cần tải lại.</li>
  <li><strong>Tốc độ đọc ghi cao:</strong> Ổ ${laptop.ssd} rút ngắn thời gian khởi động hệ thống xuống chỉ vài giây.</li>
  <li><strong>Kiểm soát nhiệt độ:</strong> Hệ thống tản nhiệt giữ xung nhịp ổn định khi tải liên tục.</li>
</ul>
<p>Tại <strong>ĐỨC PHÚC Laptop</strong>, mỗi chiếc ${laptop.title} đều được test stress CPU/GPU và kiểm tra nhiệt độ kỹ lưỡng trước khi bàn giao.</p>`;
    } else if (angle.key === "display-battery") {
      bodyHtml = `${imgBlock}
<h2>1. Chất lượng hiển thị trên màn hình ${laptop.screen}</h2>
<p>Làm việc lâu trên laptop đòi hỏi một tấm nền dịu mắt và sắc nét. <strong>${laptop.title}</strong> sở hữu màn hình <strong>${laptop.screen}</strong>, cho góc nhìn rộng, chữ hiển thị rõ ràng khi soạn thảo văn bản hay xử lý ảnh cơ bản.</p>
${sourceInsight}
<h2>2. Bàn phím, cổng kết nối &amp; pin ${laptop.battery}</h2>
<ul>
  <li><strong>Bàn phím &amp; Touchpad:</strong> Hành trình phím vừa tay, độ nảy tốt giúp gõ văn bản liên tục ít mỏi.</li>
  <li><strong>Thời lượng pin:</strong> Trang bị viên pin <strong>${laptop.battery}</strong> đáp ứng tốt nhu cầu học tập, họp hành linh hoạt.</li>
  <li><strong>Tính di động:</strong> Với cân nặng ${laptop.weight}, bạn dễ dàng bỏ gọn vào balo mang đi làm mỗi ngày.</li>
</ul>`;
    } else if (angle.key === "buying-guide-check") {
      bodyHtml = `${imgBlock}
<h2>1. Định giá ${laptop.title} ở tầm giá ${formatVnd(laptop.price)}</h2>
<p>Trong tầm giá <strong>${formatVnd(laptop.price)}</strong>, việc tìm được một chiếc máy có <strong>${laptop.cpu}</strong>, <strong>${laptop.ram}</strong> và màn hình <strong>${laptop.screen}</strong> như <strong>${laptop.title}</strong> là bài toán hiệu năng/giá thành rất kinh tế.</p>
${sourceInsight}
<h2>2. Checklist kiểm tra máy chuẩn khi mua ${laptop.title}</h2>
<ul>
  <li>Kiểm tra ngoại quan bản lề, khung vỏ, các cổng USB/HDMI/Type-C và độ sáng đều của màn hình ${laptop.screen}.</li>
  <li>Test bàn phím từng phím, webcam, mic họp online và chất lượng loa ngoài.</li>
  <li>Kiểm tra sức khỏe SSD ${laptop.ssd}, tình trạng pin ${laptop.battery} và chạy thử tải CPU ${laptop.cpu}.</li>
</ul>
<p>Đặt lịch xem máy trực tiếp tại <strong>ĐỨC PHÚC Laptop</strong> để được kỹ thuật viên hỗ trợ kiểm tra minh bạch từng hạng mục.</p>`;
    } else {
      bodyHtml = `${imgBlock}
<h2>1. ${laptop.title} sinh ra để phục vụ nhóm người dùng nào?</h2>
<p>Với cấu hình <strong>${laptop.cpu} / ${laptop.ram} / ${laptop.ssd}</strong>, <strong>${laptop.title}</strong> đặc biệt phù hợp cho sinh viên đại học, nhân viên văn phòng nâng cao, lập trình viên và người làm việc di động cần một chiếc máy bền bỉ.</p>
${sourceInsight}
<h2>2. Gợi ý tối ưu &amp; nâng cấp ${laptop.ram} / ${laptop.ssd}</h2>
<ul>
  <li><strong>Nhu cầu văn phòng, học tập:</strong> Cấu hình nguyên bản ${laptop.ram} và ${laptop.ssd} đã đáp ứng dư dả nhiều năm.</li>
  <li><strong>Nhu cầu kỹ thuật, đa nhiệm nặng:</strong> Có thể cân nhắc nâng cấp thêm RAM hoặc dung lượng SSD để mở rộng không gian lưu trữ dự án.</li>
  <li><strong>Bảo hành an tâm:</strong> Hỗ trợ cài đặt phần mềm, vệ sinh định kỳ và bảo hành rõ ràng tại ĐỨC PHÚC Laptop.</li>
</ul>`;
    }

    const cleanHtml = sanitizeRichHtml(bodyHtml);
    const plain = stripHtmlAndBase64ToText(cleanHtml);

    return {
      title,
      slug: slugifyVi(title),
      excerpt: truncateSafe(plain, 175),
      content: cleanHtml,
      tags: `${laptop.brand}, ${laptop.modelCode}, đánh giá ${laptop.brand}, ${laptop.category.name}`,
      metaTitle: truncateSafe(title, 60),
      metaDescription: truncateSafe(plain, 155),
    };
  });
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
    return NextResponse.json({ error: "Không tìm thấy sản phẩm Laptop" }, { status: 404 });
  }

  const existingBlogs = await prisma.blogPost.findMany({
    select: { id: true, slug: true, title: true, relatedLaptopIds: true },
  });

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

  const neededCount = TARGET_POSTS_PER_LAPTOP - existingCount;
  const selectedAngles = Array.from({ length: neededCount }, (_, idx) => {
    return ARTICLE_ANGLES[(existingCount + idx) % ARTICLE_ANGLES.length];
  });

  // Fetch up to 5 distinct Google/Web sources for this laptop
  const webSources = await fetchTop5DistinctWebSources(laptop);

  // Rewrite into distinct shop articles via Gemini or smart fallback rewriter
  const aiArticles = await generateArticlesWithGemini(laptop, selectedAngles, webSources);
  const usedAi = aiArticles && aiArticles.length > 0 ? "gemini" : "rewriter";
  const articlesToSave =
    aiArticles && aiArticles.length === neededCount
      ? aiArticles
      : buildFallbackArticles(laptop, selectedAngles, webSources);

  const createdPosts = [];
  for (const article of articlesToSave) {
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
      excerpt: article.excerpt || truncateSafe(stripHtmlAndBase64ToText(article.content), 175),
      content: article.content,
      coverImageUrl: laptop.coverImageUrl || null,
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

  return NextResponse.json({
    skipped: false,
    laptopId: laptop.id,
    laptopTitle: laptop.title,
    createdCount: createdPosts.length,
    existingCount,
    totalForLaptop: existingCount + createdPosts.length,
    sourcesFound: webSources.length,
    usedAi,
    posts: createdPosts,
  });
}

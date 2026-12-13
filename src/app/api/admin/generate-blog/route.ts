import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getAdminSession } from "@/lib/auth";
import {
  formatVnd,
  sanitizeStringsDeep,
  slugifyVi,
  truncateSafe,
} from "@/lib/format";
import { sanitizeRichHtml, stripHtmlAndBase64ToText } from "@/lib/html-content";
import { DEFAULT_BRAND } from "@/lib/brand-defaults";
import {
  allocateUniqueImagesForPost,
  analyzeHardwareIntelligence,
  buildBlogImageUsageTracker,
  buildDeepExpertLongFormArticle,
  callGeminiJsonWithFallback,
  collectCandidateImagesForLaptops,
  countVietnameseWords,
  weaveVividFiguresIntoHtml,
  type BlogEngineLaptopRow,
} from "@/lib/ai-blog-engine";

const generateBlogSchema = z.object({
  mode: z.enum(["generate", "check"]).optional().default("generate"),
  seedContent: z.string().trim().max(6000).optional().default(""),
  title: z.string().trim().max(300).optional().default(""),
  content: z.string().trim().max(500000).optional().default(""),
  laptopIds: z.array(z.string()).max(10).optional().default([]),
  excludeBlogId: z.string().trim().optional().default(""),
});

interface ExistingBlogRow {
  id: string;
  title: string;
  excerpt: string;
  content: string;
  coverImageUrl: string | null;
  tags: string;
}

interface GeneratedBlogPayload {
  title: string;
  slug?: string;
  excerpt: string;
  content: string;
  tags: string;
  metaTitle: string;
  metaDescription: string;
}

function normalizeWords(text: string): string[] {
  return stripHtmlAndBase64ToText(text)
    .toLowerCase()
    .replace(/[#*_`>\[\]().,!?:;"'\/\\\-–—+]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length > 1);
}

function buildTrigrams(words: string[]): Set<string> {
  const grams = new Set<string>();
  if (words.length < 3) {
    for (const w of words) grams.add(w);
    return grams;
  }
  for (let i = 0; i <= words.length - 3; i++) {
    grams.add(`${words[i]} ${words[i + 1]} ${words[i + 2]}`);
  }
  return grams;
}

/**
 * Computes how much of candidate text (3-gram phrases) already appears in an existing post.
 * Returns a percentage 0..100 representing overlap against candidate text.
 */
function measureTextOverlap(
  candidateText: string,
  existingPosts: ExistingBlogRow[]
): { maxOverlapPercent: number; similarPostTitle: string | null } {
  const candGrams = buildTrigrams(normalizeWords(candidateText));
  if (candGrams.size === 0 || existingPosts.length === 0) {
    return { maxOverlapPercent: 0, similarPostTitle: null };
  }

  let maxRatio = 0;
  let similarTitle: string | null = null;

  for (const post of existingPosts) {
    const existingGrams = buildTrigrams(
      normalizeWords(`${post.title} ${post.excerpt} ${post.content}`)
    );
    if (existingGrams.size === 0) continue;

    let overlap = 0;
    for (const g of candGrams) {
      if (existingGrams.has(g)) overlap++;
    }
    const ratio = overlap / candGrams.size;
    if (ratio > maxRatio) {
      maxRatio = ratio;
      similarTitle = post.title;
    }
  }

  const maxOverlapPercent = Math.min(100, Math.round(maxRatio * 100));
  return {
    maxOverlapPercent,
    similarPostTitle: maxOverlapPercent >= 18 ? similarTitle : null,
  };
}

function findMatchingStoreLaptops(
  seedContent: string,
  allAvailable: BlogEngineLaptopRow[],
  alreadySelectedIds: Set<string>
): BlogEngineLaptopRow[] {
  if (!seedContent.trim() || allAvailable.length === 0) return [];
  const lower = seedContent.toLowerCase();
  const seedWords = normalizeWords(seedContent).filter((w) => w.length >= 2);

  return allAvailable
    .filter((l) => !alreadySelectedIds.has(l.id))
    .map((l) => {
      const haystack = `${l.title} ${l.brand} ${l.modelCode} ${l.cpu} ${l.ram} ${l.gpu} ${l.category.name}`.toLowerCase();
      let score = 0;
      if (l.brand && lower.includes(l.brand.toLowerCase())) score += 4;
      if (l.modelCode && lower.includes(l.modelCode.toLowerCase())) score += 6;
      for (const w of seedWords) {
        if (haystack.includes(w)) score += 1;
      }
      return { laptop: l, score };
    })
    .filter((s) => s.score >= 2)
    .sort((a, b) => b.score - a.score)
    .slice(0, 3)
    .map((s) => s.laptop);
}

function buildFallbackLongBlog(
  seedContent: string,
  relatedLaptops: BlogEngineLaptopRow[],
  existingPosts: ExistingBlogRow[],
  brand: { storeName: string; address: string; phone: string; shortArea: string }
): GeneratedBlogPayload & { source: "smart-writer" } {
  const existingTitleSet = new Set(
    existingPosts.map((p) => p.title.toLowerCase().trim())
  );

  // Nếu có sản phẩm liên quan: tận dụng bộ Deep Long-Form Editorial (1.150–1.550+ từ)
  if (relatedLaptops.length > 0) {
    const primary = relatedLaptops[0];
    const competitor = relatedLaptops[1] || null;

    const angles = [
      "design-overview",
      "performance-thermal",
      "display-battery",
      "buying-guide-check",
      "audience-upgrade",
    ] as const;

    // Chọn góc viết chưa trùng tiêu đề với các bài đã có
    let chosenAngle: (typeof angles)[number] = angles[0];
    for (const a of angles) {
      const probe = buildDeepExpertLongFormArticle({
        angleKey: a,
        laptop: primary,
        competitor,
        seedNote: seedContent,
        brand,
      });
      if (!existingTitleSet.has(probe.title.toLowerCase().trim())) {
        chosenAngle = a;
        break;
      }
    }

    const built = buildDeepExpertLongFormArticle({
      angleKey: chosenAngle,
      laptop: primary,
      competitor,
      seedNote: seedContent,
      brand,
    });

    // Nếu có từ 2 sản phẩm trở lên, bổ sung thêm mục tóm tắt các lựa chọn phụ
    let finalHtml = built.contentHtml;
    if (relatedLaptops.length > 1) {
      const extraRows = relatedLaptops
        .map(
          (l) => `<tr>
<td><strong>${l.title}</strong></td>
<td>${l.cpu} / ${l.ram} / ${l.ssd}</td>
<td>${l.gpu || "Onboard"}</td>
<td>${l.screen}</td>
<td><strong>${formatVnd(l.price)}</strong></td>
</tr>`
        )
        .join("\n");

      finalHtml += `\n<h2>Bảng tổng hợp ${relatedLaptops.length} mẫu laptop nổi bật liên quan tại ${brand.storeName}</h2>
<table>
<thead>
<tr>
<th>Mẫu Laptop</th>
<th>Cấu hình lõi</th>
<th>Đồ họa</th>
<th>Màn hình</th>
<th>Giá tại shop</th>
</tr>
</thead>
<tbody>
${extraRows}
</tbody>
</table>`;
    }

    return {
      title: built.title,
      slug: slugifyVi(built.title),
      excerpt: built.excerpt,
      content: sanitizeRichHtml(finalHtml),
      tags: built.tags,
      metaTitle: built.metaTitle,
      metaDescription: built.metaDescription,
      source: "smart-writer",
    };
  }

  // Fallback chuyên sâu cho chủ đề tổng quát không gắn sản phẩm cụ thể
  const seedLine = seedContent
    .split(/\r?\n/)
    .map((l) => l.trim())
    .find((l) => l.length >= 6);
  const cleanTopic = seedLine
    ? seedLine.replace(/^[-•#*✅🔥💻\s]+/, "")
    : `Kinh nghiệm chọn mua laptop nguyên zin bền bỉ năm ${new Date().getFullYear()}`;
  const title =
    cleanTopic.length > 78
      ? truncateSafe(cleanTopic, 75)
      : `Cẩm nang chuyên sâu: ${cleanTopic}`;

  const contentHtml = sanitizeRichHtml(`
<h2>1. Bối cảnh thực tế: ${cleanTopic}</h2>
${seedContent.trim() ? `<p>${seedContent.trim()}</p>` : ""}
<p>Thị trường laptop hiện nay phân hóa rất mạnh giữa các dòng máy văn phòng mỏng nhẹ, laptop kỹ thuật – đồ họa chuyên dụng và laptop gaming hiệu năng cao. Nếu chỉ nhìn vào mức giá niêm yết hoặc tên gọi chung chung (như Core i5 hay Core i7) mà bỏ qua thế hệ CPU, dòng chip tiết kiệm điện hay hiệu năng cao, dung lượng RAM và chất lượng tấm nền màn hình, người mua rất dễ gặp cảnh máy nhanh chậm hoặc nhanh chai pin chỉ sau 1 năm sử dụng.</p>
<blockquote><strong>Nguyên tắc vàng từ kỹ thuật viên ${brand.storeName}:</strong> Một chiếc laptop đáng tiền là chiếc máy đáp ứng dư dả ít nhất 30% so với nhu cầu phần mềm hiện tại, có khả năng nâng cấp RAM/SSD linh hoạt và giữ nhiệt độ ổn định khi chạy liên tục.</blockquote>

<h2>2. Bảng tiêu chuẩn cấu hình gợi ý theo từng nhu cầu sử dụng</h2>
<table>
<thead>
<tr>
<th>Nhóm nhu cầu</th>
<th>CPU khuyến nghị</th>
<th>RAM &amp; SSD tối thiểu</th>
<th>Màn hình &amp; GPU</th>
</tr>
</thead>
<tbody>
<tr>
<td><strong>Sinh viên &amp; Văn phòng chuẩn</strong></td>
<td>Core i5 Gen 11–13 / Ryzen 5 5500U+</td>
<td>16GB RAM • 512GB NVMe</td>
<td>14" hoặc 15.6" FHD IPS chống chói</td>
</tr>
<tr>
<td><strong>Lập trình, Kế toán nặng, Marketing</strong></td>
<td>Core i5/i7 dòng H hoặc Core Ultra</td>
<td>16GB–32GB RAM • 512GB–1TB</td>
<td>FHD+ / 2K sắc nét • Pin khỏe</td>
</tr>
<tr>
<td><strong>Thiết kế 3D, Render, Gaming</strong></td>
<td>Core i7/i9 dòng H/HX hoặc Ryzen 7 H</td>
<td>16GB–32GB DDR5 • 512GB–1TB</td>
<td>RTX 3050 / 4050 / 4060+ • 120Hz–165Hz</td>
</tr>
</tbody>
</table>

<h2>3. 5 hạng mục kiểm tra phần cứng bắt buộc trước khi quyết định xuống tiền</h2>
<ul>
  <li><strong>Kiểm tra độ đồng đều của tấm nền màn hình:</strong> Mở nền trắng, xám, đen toàn màn hình để phát hiện sớm đốm sáng phản quang, ám màu hay điểm chết.</li>
  <li><strong>Đo sức khỏe ổ cứng SSD &amp; RAM:</strong> Kiểm tra bằng CrystalDiskInfo để chắc chắn ổ SSD đạt trạng thái Good, tốc độ đọc/ghi đúng chuẩn NVMe.</li>
  <li><strong>Đánh giá dung lượng pin thực tế &amp; bộ sạc đi kèm:</strong> Kiểm tra độ chai pin thực tế và ưu tiên máy còn sạc zin chính hãng đúng công suất.</li>
  <li><strong>Thử bàn phím, loa, webcam &amp; toàn bộ cổng kết nối:</strong> Gõ thử từng phím, cắm USB/HDMI/Type-C và mở âm lượng 90% kiểm tra màng loa.</li>
  <li><strong>Stress Test nhiệt độ 10–15 phút:</strong> Theo dõi xung nhịp CPU/GPU và độ êm của quạt tản nhiệt khi mở nhiều tác vụ nặng cùng lúc.</li>
</ul>

<h2>4. Sai lầm phổ biến khiến người mua tốn thêm tiền nâng cấp về sau</h2>
<p>Nhiều khách hàng chọn máy RAM 8GB hàn chết không thể nâng cấp chỉ vì giá ban đầu rẻ hơn vài trăm nghìn đồng. Chỉ sau vài tháng sử dụng với Chrome, Zalo PC và bộ công cụ văn phòng/học tập mới, máy liên tục báo đầy bộ nhớ. Vì vậy, hãy luôn ưu tiên cấu hình từ <strong>16GB RAM</strong> hoặc máy còn khe trống để nâng cấp về sau.</p>

<h2>5. Trải nghiệm thực tế &amp; chính sách bảo hành minh bạch tại ${brand.storeName}</h2>
<p>Tại <strong>${brand.storeName}</strong> (${brand.address}), toàn bộ máy trước khi bàn giao đều trải qua quy trình test 15 bước phần cứng công khai, hỗ trợ bao test 7 ngày đổi trả linh hoạt và bảo hành từ 1 đến 12 tháng. Liên hệ ngay Hotline/Zalo <strong>${brand.phone}</strong> để được tư vấn chọn đúng mẫu máy tối ưu nhất cho công việc của bạn!</p>
`);

  const excerpt = truncateSafe(stripHtmlAndBase64ToText(contentHtml), 190);
  return {
    title,
    slug: slugifyVi(title),
    excerpt,
    content: contentHtml,
    tags: `Cẩm nang Laptop, Kinh nghiệm mua laptop, ${brand.storeName}`,
    metaTitle: truncateSafe(`${title} | ${brand.storeName}`, 65),
    metaDescription: truncateSafe(excerpt, 155),
    source: "smart-writer",
  };
}

export async function POST(req: NextRequest) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json().catch(() => null);
  const parsed = generateBlogSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Dữ liệu yêu cầu viết blog không hợp lệ" },
      { status: 400 }
    );
  }

  const { mode, seedContent, title, content, laptopIds, excludeBlogId } =
    sanitizeStringsDeep(parsed.data);

  if (mode === "check") {
    if ((title + content).trim().length < 20) {
      return NextResponse.json(
        { error: "Nội dung quá ngắn để kiểm tra trùng lặp." },
        { status: 400 }
      );
    }
    const existingPosts = await prisma.blogPost.findMany({
      where: excludeBlogId ? { id: { not: excludeBlogId } } : undefined,
      select: {
        id: true,
        title: true,
        excerpt: true,
        content: true,
        coverImageUrl: true,
        tags: true,
      },
      orderBy: { createdAt: "desc" },
      take: 40,
    });
    const check = measureTextOverlap(`${title} ${content}`, existingPosts);
    return NextResponse.json({
      overlapPercent: check.maxOverlapPercent,
      uniquenessPercent: Math.max(0, 100 - check.maxOverlapPercent),
      similarPostTitle: check.similarPostTitle,
    });
  }

  if (seedContent.length < 10 && laptopIds.length === 0) {
    return NextResponse.json(
      {
        error:
          "Vui lòng dán ít nhất 1 đoạn nội dung (tối thiểu 10 ký tự) hoặc chọn ít nhất 1 sản phẩm Laptop để AI viết bài.",
      },
      { status: 400 }
    );
  }

  const [selectedLaptops, availableLaptops, existingPosts, cdnAssets, setting] =
    await Promise.all([
      laptopIds.length > 0
        ? prisma.laptopPost.findMany({
            where: { id: { in: laptopIds } },
            include: { category: { select: { name: true } } },
          })
        : Promise.resolve([] as BlogEngineLaptopRow[]),
      prisma.laptopPost.findMany({
        where: { status: "AVAILABLE" },
        include: { category: { select: { name: true } } },
        orderBy: [{ featured: "desc" }, { createdAt: "desc" }],
        take: 40,
      }),
      prisma.blogPost.findMany({
        where: excludeBlogId ? { id: { not: excludeBlogId } } : undefined,
        select: {
          id: true,
          title: true,
          excerpt: true,
          content: true,
          coverImageUrl: true,
          tags: true,
        },
        orderBy: { createdAt: "desc" },
        take: 60,
      }),
      prisma.mediaAsset.findMany({
        orderBy: { createdAt: "desc" },
        select: { url: true },
        take: 60,
      }),
      prisma.siteSetting.findUnique({ where: { id: "default" } }),
    ]);

  const selectedIdSet = new Set(selectedLaptops.map((l) => l.id));
  const autoDiscoveredLaptops =
    selectedLaptops.length < 3
      ? findMatchingStoreLaptops(seedContent, availableLaptops, selectedIdSet)
      : [];

  const combinedLaptops = [...selectedLaptops, ...autoDiscoveredLaptops];
  const suggestedLaptopIds = combinedLaptops.map((l) => l.id);

  const storeName = setting?.storeName || DEFAULT_BRAND.storeName;
  const address = setting?.address || DEFAULT_BRAND.address;
  const phone = setting?.phone || DEFAULT_BRAND.phone;
  const shortArea =
    setting?.shortArea?.trim() ||
    address.split(",").pop()?.trim() ||
    storeName;
  const brandInfo = { storeName, address, phone, shortArea };

  const laptopContextText =
    combinedLaptops.length > 0
      ? combinedLaptops
          .map((l, i) => {
            const hw = analyzeHardwareIntelligence(l);
            return `${i + 1}. ${l.title} | Danh mục: ${l.category.name} | Giá: ${formatVnd(
              l.price
            )} | CPU: ${l.cpu} (${hw.cpuClass}) | RAM: ${l.ram} | SSD: ${
              l.ssd
            } | GPU: ${l.gpu || "Onboard"} | Màn: ${l.screen} | Pin: ${
              l.battery || "-"
            } | Nặng: ${l.weight || "-"} | Tình trạng: ${l.condition} | Nhận định: ${
              hw.gpuBenchmark
            }`;
          })
          .join("\n")
      : `Chưa có máy khớp trực tiếp; hãy tư vấn chuyên sâu theo phân khúc tại ${storeName}.`;

  const existingTitlesText =
    existingPosts.length > 0
      ? existingPosts
          .slice(0, 25)
          .map((p, idx) => `- [${idx + 1}] ${p.title}`)
          .join("\n")
      : "Chưa có bài viết cũ.";

  const basePrompt = `Bạn là Tổng Biên Tập Công Nghệ & Chuyên Gia Phần Cứng SEO cho cửa hàng "${storeName}" (${address} - Hotline ${phone}).

Nhiệm vụ: Viết 1 bài Blog / Cẩm nang SEO CHUYÊN SÂU, DÀI VÀ GIÁ TRỊ THỰC TẾ bằng tiếng Việt dựa trên dữ liệu sau:
1) Đoạn nội dung / ghi chú / từ khóa người dùng cung cấp:
"""
${seedContent || "(Người dùng không dán ghi chú, hãy viết bài review/tư vấn chuyên sâu xoay quanh các sản phẩm được chọn bên dưới)"}
"""

2) Thông tin & phân tích kỹ thuật sản phẩm liên quan từ kho cửa hàng:
${laptopContextText}

3) Danh sách các bài viết ĐÃ CÓ TRÊN WEBSITE (TUYỆT ĐỐI KHÔNG lặp lại tiêu đề, dàn ý, câu mở bài hay cụm câu sáo rỗng giống các bài này để đảm bảo độ mới Unique > 85%):
${existingTitlesText}

YÊU CẦU BẮT BUỘC:
- ĐỘ DÀI DÀI & SÂU: Nội dung bài viết PHẢI dài tối thiểu 1.100 – 1.600 từ tiếng Việt (tuyệt đối không viết ngắn cụt). Chia thành 5–6 mục <h2> rõ ràng, kết hợp các mục phụ <h3>, danh sách <ul><li> / <ol><li>, <blockquote> nhận định chuyên gia và ít nhất 1 bảng HTML <table><thead><tr><th>...</th></tr></thead><tbody>...</tbody></table> tổng hợp cấu hình/kịch bản sử dụng hoặc so sánh máy.
- Định dạng HTML sạch (<h2>, <h3>, <p>, <ul><li>, <strong>, <blockquote>, <table>). KHÔNG dùng markdown ##. KHÔNG tự chèn thẻ <img> (hệ thống sẽ tự động gắn bộ ảnh độc bản chưa trùng với bài nào khác).
- Trả về DUY NHẤT 1 JSON hợp lệ (không bọc markdown):
{
  "title": "Tiêu đề bài viết mới mẻ, thu hút chuẩn SEO (55-85 ký tự)",
  "excerpt": "Đoạn mô tả tóm tắt hấp dẫn (140-190 ký tự)",
  "content": "Toàn bộ nội dung HTML chuyên sâu dài 1100-1600 từ",
  "tags": "3-5 tag ngắn gọn cách nhau bởi dấu phẩy",
  "metaTitle": "SEO Title tối đa 60 ký tự",
  "metaDescription": "Meta Description tối đa 155 ký tự"
}`;

  const geminiKey = process.env.GEMINI_API_KEY?.trim();
  let result: GeneratedBlogPayload | null = null;
  let source: "gemini-ai" | "smart-writer" = "smart-writer";

  if (geminiKey) {
    const firstDraft = await callGeminiJsonWithFallback<GeneratedBlogPayload>(
      basePrompt,
      geminiKey,
      40000
    );
    if (
      firstDraft &&
      typeof firstDraft.title === "string" &&
      typeof firstDraft.content === "string" &&
      countVietnameseWords(firstDraft.content) >= 650
    ) {
      result = {
        ...firstDraft,
        content: sanitizeRichHtml(firstDraft.content),
      };
      source = "gemini-ai";

      const firstCheck = measureTextOverlap(
        `${result.title} ${result.content}`,
        existingPosts
      );
      if (firstCheck.maxOverlapPercent > 30 && firstCheck.similarPostTitle) {
        const rewritePrompt = `${basePrompt}\n\nCẢNH BÁO TRÙNG LẶP: Bản nháp trước bị trùng ${firstCheck.maxOverlapPercent}% nội dung với bài đã đăng "${firstCheck.similarPostTitle}". Hãy đổi hoàn toàn góc tiếp cận, tiêu đề, cách mở bài và cấu trúc các mục <h2> sao cho tỷ lệ trùng lặp dưới 15% và giữ nguyên độ dài 1.100–1.600 từ.`;
        const rewritten = await callGeminiJsonWithFallback<GeneratedBlogPayload>(
          rewritePrompt,
          geminiKey,
          40000
        );
        if (
          rewritten &&
          typeof rewritten.title === "string" &&
          typeof rewritten.content === "string" &&
          countVietnameseWords(rewritten.content) >= 650
        ) {
          result = {
            ...rewritten,
            content: sanitizeRichHtml(rewritten.content),
          };
        }
      }
    }
  }

  if (!result) {
    const fallback = buildFallbackLongBlog(seedContent, combinedLaptops, existingPosts, brandInfo);
    result = fallback;
    source = fallback.source;
  }

  // Hệ thống chọn Ảnh Bìa + 2..3 Ảnh Minh Họa KHÔNG LẶP LẠI với các bài Blog đã có
  const imageTracker = buildBlogImageUsageTracker(existingPosts);
  const candidateImages = collectCandidateImagesForLaptops({
    targetLaptops: combinedLaptops.length > 0 ? combinedLaptops : availableLaptops.slice(0, 3),
    siblingLaptops: availableLaptops,
    cdnAssetUrls: cdnAssets.map((a) => a.url),
    brand: brandInfo,
  });

  const { coverImageUrl, inlineImages } = allocateUniqueImagesForPost({
    candidates: candidateImages,
    tracker: imageTracker,
    desiredInlineCount: 3,
    angleOffset: existingPosts.length,
  });

  const vividContent = weaveVividFiguresIntoHtml(
    result.content,
    coverImageUrl,
    inlineImages
  );

  const finalCheck = measureTextOverlap(
    `${result.title} ${vividContent}`,
    existingPosts
  );

  return NextResponse.json(
    sanitizeStringsDeep({
      title: result.title.trim(),
      slug: slugifyVi(result.slug || result.title),
      excerpt: truncateSafe(
        result.excerpt || stripHtmlAndBase64ToText(vividContent),
        200
      ),
      content: vividContent,
      coverImageUrl,
      tags: result.tags || `Cẩm nang Laptop, ${storeName}`,
      metaTitle: truncateSafe(
        result.metaTitle || `${result.title} | ${storeName}`,
        65
      ),
      metaDescription: truncateSafe(
        result.metaDescription || result.excerpt,
        155
      ),
      wordCount: countVietnameseWords(vividContent),
      suggestedLaptopIds,
      overlapPercent: finalCheck.maxOverlapPercent,
      uniquenessPercent: Math.max(0, 100 - finalCheck.maxOverlapPercent),
      similarPostTitle: finalCheck.similarPostTitle,
      source,
    })
  );
}

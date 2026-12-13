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
import { stripHtmlAndBase64ToText } from "@/lib/html-content";
import { DEFAULT_BRAND } from "@/lib/brand-defaults";

const generateBlogSchema = z.object({
  mode: z.enum(["generate", "check"]).optional().default("generate"),
  seedContent: z.string().trim().max(6000).optional().default(""),
  title: z.string().trim().max(300).optional().default(""),
  content: z.string().trim().max(500000).optional().default(""),
  laptopIds: z.array(z.string()).max(10).optional().default([]),
  excludeBlogId: z.string().trim().optional().default(""),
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
  category: { name: string };
}

interface ExistingBlogRow {
  id: string;
  title: string;
  excerpt: string;
  content: string;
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

function parseAiBlogJson(rawText: string): GeneratedBlogPayload | null {
  try {
    const cleaned = rawText
      .replace(/^```json\s*/i, "")
      .replace(/^```\s*/i, "")
      .replace(/```$/i, "")
      .trim();
    const parsed = JSON.parse(cleaned);
    if (
      parsed &&
      typeof parsed === "object" &&
      typeof parsed.title === "string" &&
      typeof parsed.content === "string"
    ) {
      return parsed as GeneratedBlogPayload;
    }
    return null;
  } catch {
    return null;
  }
}

async function callGeminiBlogAi(
  prompt: string,
  geminiKey: string
): Promise<GeneratedBlogPayload | null> {
  const models = [
    "gemini-3.1-flash-lite",
    "gemini-3-flash-preview",
    "gemini-flash-latest",
  ];
  for (const model of models) {
    try {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(
          geminiKey
        )}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: {
              temperature: 0.72,
              responseMimeType: "application/json",
            },
          }),
        }
      );
      if (res.ok) {
        const json = await res.json();
        const text = json?.candidates?.[0]?.content?.parts?.[0]?.text || "";
        const obj = parseAiBlogJson(text);
        if (obj && obj.title.trim().length >= 5 && obj.content.trim().length >= 50) {
          return obj;
        }
      }
    } catch {
      // try next model
    }
  }
  return null;
}

function findMatchingStoreLaptops(
  seedContent: string,
  allAvailable: LaptopContextRow[],
  alreadySelectedIds: Set<string>
): LaptopContextRow[] {
  if (!seedContent.trim() || allAvailable.length === 0) return [];
  const lower = seedContent.toLowerCase();
  const seedWords = normalizeWords(seedContent).filter((w) => w.length >= 2);

  const scored = allAvailable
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

  return scored;
}

function buildFallbackBlog(
  seedContent: string,
  relatedLaptops: LaptopContextRow[],
  existingPosts: ExistingBlogRow[],
  brand: { storeName: string; address: string; shortArea: string }
): GeneratedBlogPayload & { source: "smart-writer" } {
  const existingTitleSet = new Set(
    existingPosts.map((p) => p.title.toLowerCase().trim())
  );

  const firstLaptop = relatedLaptops[0];
  const seedLine = seedContent
    .split(/\r?\n/)
    .map((l) => l.trim())
    .find((l) => l.length >= 6);

  let title = "";
  if (relatedLaptops.length === 1 && firstLaptop) {
    const candidates = [
      `Đánh giá thực tế ${firstLaptop.title}: Có đáng mua ở mức ${formatVnd(firstLaptop.price)}?`,
      `Trải nghiệm ${firstLaptop.brand} ${firstLaptop.modelCode || firstLaptop.title} cho công việc & học tập`,
      `Góc nhìn kỹ thuật về ${firstLaptop.title}: Điểm mạnh, hiệu năng và ai nên chọn`,
    ];
    title =
      candidates.find((c) => !existingTitleSet.has(c.toLowerCase())) ||
      candidates[0];
  } else if (relatedLaptops.length > 1) {
    const brands = Array.from(new Set(relatedLaptops.map((l) => l.brand))).join(", ");
    const candidates = [
      `So sánh ${relatedLaptops.length} mẫu laptop ${brands} đáng cân nhắc tại ${brand.storeName}`,
      `Gợi ý chọn nhanh giữa ${relatedLaptops.map((l) => l.modelCode || l.brand).slice(0, 2).join(" và ")} theo đúng nhu cầu`,
    ];
    title =
      candidates.find((c) => !existingTitleSet.has(c.toLowerCase())) ||
      candidates[0];
  } else if (seedLine) {
    const clean = seedLine.replace(/^[-•#*✅🔥💻\s]+/, "");
    title =
      clean.length > 75
        ? truncateSafe(clean, 72)
        : `Cẩm nang chọn laptop: ${clean}`;
  } else {
    title = `Kinh nghiệm chọn mua laptop cũ nguyên zin bền bỉ năm ${new Date().getFullYear()}`;
  }

  const laptopBlocks = relatedLaptops.map((l, idx) => {
    const gpuPart = l.gpu ? `, đồ họa ${l.gpu}` : "";
    return `${idx + 1}. **${l.title}** (${formatVnd(l.price)}): Sở hữu ${l.cpu}, RAM ${l.ram}, SSD ${l.ssd}${gpuPart}, màn hình ${l.screen}. ${
      l.shortSummary || "Máy được kiểm tra 15 bước phần cứng trước khi xuất kho."
    }`;
  });

  const sections: string[] = [];

  if (seedContent.trim()) {
    sections.push(
      `## Bối cảnh & Điểm nhấn chính\n\n${seedContent.trim()}\n\nTừ nội dung trên, điều quan trọng nhất khi chọn mua laptop là cân bằng giữa hiệu năng thực tế, độ bền linh kiện và chi phí đầu tư lâu dài thay vì chỉ nhìn vào thông số bề nổi.`
    );
  } else {
    sections.push(
      `## Vì sao nhu cầu chọn đúng dòng máy ngày càng quan trọng?\n\nThị trường laptop hiện nay có rất nhiều phân khúc từ văn phòng siêu mỏng đến gaming đồ họa hiệu năng cao. Khi chọn đúng cấu hình ngay từ đầu, bạn tiết kiệm được chi phí nâng cấp về sau và đảm bảo độ ổn định trong 3-5 năm sử dụng.`
    );
  }

  if (relatedLaptops.length > 0) {
    sections.push(
      `## Phân tích cấu hình & Sản phẩm tiêu biểu trong kho\n\nDưới đây là thông số thực tế các mẫu máy phù hợp đang có mặt tại ${brand.storeName}:\n\n${laptopBlocks.join("\n\n")}`
    );
  }

  sections.push(
    `## 4 tiêu chí kiểm tra thực tế trước khi xuống tiền\n\n- **Hiệu năng tản nhiệt & CPU**: Ưu tiên kiểm tra nhiệt độ khi mở nhiều tab hoặc chạy tác vụ nặng liên tục trong 10-15 phút.\n- **Khả năng nâng cấp RAM / SSD**: Đảm bảo máy đáp ứng tốt khối lượng công việc tăng thêm trong tương lai.\n- **Màn hình & Bàn phím**: Quan sát độ đều màu nền trắng/đen, test từng phím bấm và độ nảy touchpad.\n- **Chính sách hậu mãi minh bạch**: Chọn nơi bao test đổi trả 7 ngày và bảo hành phần cứng rõ ràng tại ${brand.address}.`
  );

  sections.push(
    `## Lời khuyên chọn mua tại ${brand.storeName}\n\nBạn có thể ghé trực tiếp **${brand.address}** hoặc đặt lịch hẹn xem máy trước trên website để kỹ thuật viên cài sẵn phần mềm test hiệu năng cho bạn trải nghiệm miễn phí.`
  );

  const content = sections.join("\n\n");
  const excerpt = truncateSafe(
    seedContent.trim() ||
      (firstLaptop
        ? `Phân tích chi tiết ${firstLaptop.title} (${firstLaptop.cpu}, ${firstLaptop.ram}, ${firstLaptop.ssd}) cùng kinh nghiệm chọn máy nguyên zin tại ${brand.shortArea}.`
        : "Tổng hợp kinh nghiệm kiểm tra và chọn mua laptop nguyên zin phù hợp nhu cầu học tập, làm việc."),
    185
  );

  const tagSet = new Set<string>(["Cẩm nang Laptop", brand.storeName]);
  for (const l of relatedLaptops) {
    if (l.brand) tagSet.add(l.brand);
    if (l.category?.name) tagSet.add(l.category.name);
  }

  return {
    title,
    slug: slugifyVi(title),
    excerpt,
    content,
    tags: Array.from(tagSet).slice(0, 5).join(", "),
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
      select: { id: true, title: true, excerpt: true, content: true, tags: true },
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

  const [selectedLaptops, availableLaptops, existingPosts] = await Promise.all([
    laptopIds.length > 0
      ? prisma.laptopPost.findMany({
          where: { id: { in: laptopIds } },
          select: {
            id: true,
            title: true,
            slug: true,
            brand: true,
            modelCode: true,
            price: true,
            cpu: true,
            ram: true,
            ssd: true,
            gpu: true,
            screen: true,
            battery: true,
            weight: true,
            condition: true,
            shortSummary: true,
            category: { select: { name: true } },
          },
        })
      : Promise.resolve([] as LaptopContextRow[]),
    prisma.laptopPost.findMany({
      where: { status: "AVAILABLE" },
      select: {
        id: true,
        title: true,
        slug: true,
        brand: true,
        modelCode: true,
        price: true,
        cpu: true,
        ram: true,
        ssd: true,
        gpu: true,
        screen: true,
        battery: true,
        weight: true,
        condition: true,
        shortSummary: true,
        category: { select: { name: true } },
      },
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
        tags: true,
      },
      orderBy: { createdAt: "desc" },
      take: 35,
    }),
  ]);

  const selectedIdSet = new Set(selectedLaptops.map((l) => l.id));
  const autoDiscoveredLaptops =
    selectedLaptops.length < 3
      ? findMatchingStoreLaptops(seedContent, availableLaptops, selectedIdSet)
      : [];

  const combinedLaptops = [...selectedLaptops, ...autoDiscoveredLaptops];
  const suggestedLaptopIds = combinedLaptops.map((l) => l.id);

  const setting = await prisma.siteSetting.findUnique({ where: { id: "default" } });
  const storeName = setting?.storeName || DEFAULT_BRAND.storeName;
  const address = setting?.address || DEFAULT_BRAND.address;
  const phone = setting?.phone || DEFAULT_BRAND.phone;
  const shortArea =
    setting?.shortArea?.trim() ||
    address.split(",").pop()?.trim() ||
    storeName;

  const laptopContextText =
    combinedLaptops.length > 0
      ? combinedLaptops
          .map(
            (l, i) =>
              `${i + 1}. ${l.title} | Danh mục: ${l.category.name} | Giá: ${formatVnd(
                l.price
              )} | CPU: ${l.cpu} | RAM: ${l.ram} | SSD: ${l.ssd} | GPU: ${
                l.gpu || "Onboard"
              } | Màn: ${l.screen} | Pin: ${l.battery || "-"} | Nặng: ${
                l.weight || "-"
              } | Tình trạng: ${l.condition}`
          )
          .join("\n")
      : `Chưa có máy khớp trực tiếp; hãy tư vấn tổng quan theo phân khúc tại ${storeName}.`;

  const existingTitlesText =
    existingPosts.length > 0
      ? existingPosts
          .slice(0, 20)
          .map((p, idx) => `- [${idx + 1}] ${p.title}`)
          .join("\n")
      : "Chưa có bài viết cũ.";

  const basePrompt = `Bạn là Biên tập viên SEO & Chuyên gia tư vấn phần cứng cho cửa hàng "${storeName}" (${address} - Hotline ${phone}).

Nhiệm vụ: Viết 1 bài Blog / Cẩm nang SEO hoàn toàn mới bằng tiếng Việt dựa trên dữ liệu đầu vào sau:
1) Đoạn nội dung / ghi chú / từ khóa người dùng cung cấp:
"""
${seedContent || "(Người dùng không dán ghi chú, hãy viết bài review/tư vấn chuyên sâu xoay quanh các sản phẩm được chọn bên dưới)"}
"""

2) Thông tin sản phẩm liên quan tìm được từ kho cửa hàng:
${laptopContextText}

3) Danh sách các bài viết ĐÃ CÓ TRÊN WEBSITE (TUYỆT ĐỐI KHÔNG lặp lại tiêu đề, dàn ý, câu mở bài hay cụm câu sáo rỗng giống các bài này để đảm bảo độ mới Unique > 85%):
${existingTitlesText}

Yêu cầu cấu trúc & văn phong:
- Dùng văn phong tự nhiên, chuyên sâu kỹ thuật nhưng dễ hiểu cho người mua tại Việt Nam, không sáo rỗng.
- Chia bài viết thành các mục rõ ràng bằng Markdown "## Tên mục", có gạch đầu dòng "- **Điểm nhấn**: ..." khi liệt kê. Độ dài nội dung khoảng 500-900 từ.
- Lồng ghép khéo léo thông số thực tế & giá bán của sản phẩm liên quan (nếu có) và lời mời trải nghiệm tại ${storeName}.
- Trả về DUY NHẤT 1 JSON hợp lệ (không bọc markdown):
{
  "title": "Tiêu đề bài viết mới mẻ, thu hút chuẩn SEO (50-85 ký tự)",
  "excerpt": "Đoạn mô tả tóm tắt hấp dẫn (120-185 ký tự)",
  "content": "Toàn bộ nội dung bài viết dùng ## cho tiêu đề mục và xuống dòng \\n\\n giữa các đoạn",
  "tags": "3-5 tag ngắn gọn cách nhau bởi dấu phẩy",
  "metaTitle": "SEO Title tối đa 60 ký tự",
  "metaDescription": "Meta Description tối đa 155 ký tự"
}`;

  const geminiKey = process.env.GEMINI_API_KEY?.trim();
  let result: GeneratedBlogPayload | null = null;
  let source: "gemini-ai" | "smart-writer" = "smart-writer";

  if (geminiKey) {
    result = await callGeminiBlogAi(basePrompt, geminiKey);
    if (result) {
      source = "gemini-ai";
      const firstCheck = measureTextOverlap(
        `${result.title} ${result.content}`,
        existingPosts
      );
      // Anti-duplication automatic second pass if overlap > 30%
      if (firstCheck.maxOverlapPercent > 30 && firstCheck.similarPostTitle) {
        const rewritePrompt = `${basePrompt}\n\nCẢNH BÁO TRÙNG LẶP: Bản nháp trước bị trùng ${firstCheck.maxOverlapPercent}% nội dung với bài đã đăng "${firstCheck.similarPostTitle}". Hãy đổi hoàn toàn góc tiếp cận, tiêu đề, cách mở bài và cấu trúc các mục ## sao cho tỷ lệ trùng lặp dưới 15%.`;
        const rewritten = await callGeminiBlogAi(rewritePrompt, geminiKey);
        if (rewritten) {
          result = rewritten;
        }
      }
    }
  }

  if (!result) {
    const fallback = buildFallbackBlog(seedContent, combinedLaptops, existingPosts, {
      storeName,
      address,
      shortArea,
    });
    result = fallback;
    source = fallback.source;
  }

  const finalCheck = measureTextOverlap(
    `${result.title} ${result.content}`,
    existingPosts
  );

  return NextResponse.json(
    sanitizeStringsDeep({
      title: result.title.trim(),
      slug: slugifyVi(result.slug || result.title),
      excerpt: truncateSafe(result.excerpt || result.content, 200),
      content: result.content.trim(),
      tags: result.tags || `Cẩm nang Laptop, ${storeName}`,
      metaTitle: truncateSafe(result.metaTitle || `${result.title} | ${storeName}`, 65),
      metaDescription: truncateSafe(result.metaDescription || result.excerpt, 155),
      suggestedLaptopIds,
      overlapPercent: finalCheck.maxOverlapPercent,
      uniquenessPercent: Math.max(0, 100 - finalCheck.maxOverlapPercent),
      similarPostTitle: finalCheck.similarPostTitle,
      source,
    })
  );
}

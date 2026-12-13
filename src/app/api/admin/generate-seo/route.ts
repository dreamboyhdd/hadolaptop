import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getAdminSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { formatVnd, sanitizeStringsDeep, truncateSafe } from "@/lib/format";
import { DEFAULT_BRAND, deriveShortArea } from "@/lib/brand-defaults";

const seoInputSchema = z.object({
  title: z.string().trim().min(2, "Vui lòng nhập tiêu đề laptop trước khi tạo SEO"),
  brand: z.string().trim().optional().default(""),
  modelCode: z.string().trim().optional().default(""),
  categoryName: z.string().trim().optional().default(""),
  price: z.coerce.number().optional().default(0),
  condition: z.string().trim().optional().default(""),
  warranty: z.string().trim().optional().default("12 tháng"),
  cpu: z.string().trim().optional().default(""),
  ram: z.string().trim().optional().default(""),
  ssd: z.string().trim().optional().default(""),
  gpu: z.string().trim().optional().default(""),
  screen: z.string().trim().optional().default(""),
  gifts: z.string().trim().optional().default(""),
  shortSummary: z.string().trim().optional().default(""),
  content: z.string().trim().optional().default(""),
});

function truncateClean(text: string, maxLen: number): string {
  return truncateSafe(text, maxLen);
}

function buildSmartFallbackSeo(
  data: z.infer<typeof seoInputSchema>,
  brand: { storeName: string; address: string }
) {
  const priceText = data.price > 0 ? formatVnd(data.price) : "Giá Tốt";
  const shortCpu = data.cpu ? data.cpu.split("(")[0].trim() : "";
  const shortRam = data.ram ? data.ram.split("(")[0].trim() : "";
  const shortSsd = data.ssd ? data.ssd.split("(")[0].trim() : "";
  const hasDedicatedGpu = Boolean(data.gpu && /(RTX|GTX|Radeon|Quadro)/i.test(data.gpu));
  const gpuPart = hasDedicatedGpu ? data.gpu.split("(")[0].trim() : "";

  const titleCore = `${data.title} - ${priceText} | ${brand.storeName}`;
  const metaTitle =
    titleCore.length <= 65
      ? titleCore
      : truncateClean(`${data.title} | ${brand.storeName}`, 62);

  const specParts = [shortCpu, shortRam, shortSsd, gpuPart].filter(Boolean).join(", ");
  const conditionPart = data.condition || "Nguyên zin";
  const warrantyPart = data.warranty || "BH 12 tháng";

  const rawDesc = [
    `Mua ${data.title}`,
    specParts ? `(${specParts})` : "",
    data.price > 0 ? `giá chỉ ${priceText}` : "giá tốt",
    `${conditionPart}, bao test 7 ngày, ${warrantyPart}.`,
    `Xem máy tại ${brand.address}.`,
  ]
    .filter(Boolean)
    .join(" ");

  const metaDescription = truncateClean(rawDesc, 155);
  const suggestedSummary =
    data.shortSummary ||
    truncateClean(
      `${data.title}${specParts ? ` (${specParts})` : ""} — ${conditionPart}, ${warrantyPart}, giá ${priceText} tại ${brand.storeName}.`,
      180
    );

  return {
    metaTitle,
    metaDescription,
    shortSummary: suggestedSummary,
    source: "smart-template" as const,
  };
}

function parseAiJson(rawText: string): {
  metaTitle?: string;
  metaDescription?: string;
  shortSummary?: string;
} | null {
  try {
    const cleaned = rawText
      .replace(/^```json\s*/i, "")
      .replace(/^```\s*/i, "")
      .replace(/```$/i, "")
      .trim();
    const parsed = JSON.parse(cleaned);
    if (parsed && typeof parsed === "object") return parsed;
    return null;
  } catch {
    return null;
  }
}

export async function POST(req: NextRequest) {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json().catch(() => null);
  const parsed = seoInputSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Thiếu thông tin sản phẩm để tạo SEO" },
      { status: 400 }
    );
  }

  const data = sanitizeStringsDeep(parsed.data);
  const setting = await prisma.siteSetting.findUnique({ where: { id: "default" } });
  const storeName = setting?.storeName || DEFAULT_BRAND.storeName;
  const address = setting?.address || DEFAULT_BRAND.address;
  const shortArea = deriveShortArea(setting?.shortArea, address, storeName);

  const prompt = `Bạn là chuyên gia SEO E-commerce cho cửa hàng "${storeName}" (${address}).
Hãy viết SEO Title, Meta Description và Short Summary chuẩn Google bằng tiếng Việt cho sản phẩm sau:
- Tên máy: ${data.title}
- Hãng / Dòng: ${data.brand} ${data.modelCode}
- Danh mục: ${data.categoryName}
- Giá bán: ${data.price > 0 ? formatVnd(data.price) : "Liên hệ"}
- CPU: ${data.cpu} | RAM: ${data.ram} | SSD: ${data.ssd} | GPU: ${data.gpu} | Màn hình: ${data.screen}
- Tình trạng: ${data.condition} | Bảo hành: ${data.warranty}
- Quà tặng: ${data.gifts}
- Nội dung thêm: ${data.content.slice(0, 600)}

Yêu cầu bắt buộc:
1. "metaTitle": 50-60 ký tự, hấp dẫn, chứa tên máy + điểm nổi bật/giá + "${storeName}".
2. "metaDescription": 135-155 ký tự, chứa cấu hình chính + giá + bảo hành/bao test 7 ngày + lời mời xem máy tại ${shortArea}.
3. "shortSummary": 1-2 câu súc tích (120-180 ký tự) giới thiệu máy.
4. Trả về DUY NHẤT JSON hợp lệ dạng {"metaTitle":"...","metaDescription":"...","shortSummary":"..."}, không markdown.`;

  const geminiKey = process.env.GEMINI_API_KEY?.trim();
  if (geminiKey) {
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
                temperature: 0.6,
                responseMimeType: "application/json",
              },
            }),
          }
        );
        if (res.ok) {
          const json = await res.json();
          const text = json?.candidates?.[0]?.content?.parts?.[0]?.text || "";
          const aiObj = parseAiJson(text);
          if (aiObj?.metaTitle && aiObj?.metaDescription) {
            return NextResponse.json({
              metaTitle: truncateClean(aiObj.metaTitle, 65),
              metaDescription: truncateClean(aiObj.metaDescription, 160),
              shortSummary: aiObj.shortSummary
                ? truncateClean(aiObj.shortSummary, 200)
                : undefined,
              source: "gemini",
            });
          }
        }
      } catch {
        // try next model
      }
    }
  }

  const openaiKey = process.env.OPENAI_API_KEY?.trim();
  if (openaiKey) {
    try {
      const res = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${openaiKey}`,
        },
        body: JSON.stringify({
          model: "gpt-4o-mini",
          temperature: 0.6,
          response_format: { type: "json_object" },
          messages: [{ role: "user", content: prompt }],
        }),
      });
      if (res.ok) {
        const json = await res.json();
        const text = json?.choices?.[0]?.message?.content || "";
        const aiObj = parseAiJson(text);
        if (aiObj?.metaTitle && aiObj?.metaDescription) {
          return NextResponse.json({
            metaTitle: truncateClean(aiObj.metaTitle, 65),
            metaDescription: truncateClean(aiObj.metaDescription, 160),
            shortSummary: aiObj.shortSummary
              ? truncateClean(aiObj.shortSummary, 200)
              : undefined,
            source: "openai",
          });
        }
      }
    } catch {
      // Fall through to smart template
    }
  }

  return NextResponse.json(buildSmartFallbackSeo(data, { storeName, address }));
}

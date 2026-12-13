import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getAdminSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { formatVnd, sanitizeStringsDeep, truncateSafe } from "@/lib/format";
import { DEFAULT_BRAND } from "@/lib/brand-defaults";

const parseContentSchema = z.object({
  content: z
    .string()
    .trim()
    .min(15, "Vui lòng nhập Nội dung bài viết chi tiết (tối thiểu 15 ký tự)"),
  categories: z
    .array(
      z.object({
        id: z.string(),
        name: z.string(),
      })
    )
    .optional()
    .default([]),
});

interface ParsedLaptopFields {
  title?: string;
  brand?: string;
  modelCode?: string;
  categoryId?: string;
  price?: number;
  originalPrice?: number;
  badgeText?: string;
  cpu?: string;
  ram?: string;
  ssd?: string;
  gpu?: string;
  screen?: string;
  battery?: string;
  weight?: string;
  os?: string;
  ports?: string;
  condition?: string;
  warranty?: string;
  gifts?: string;
  shortSummary?: string;
  metaTitle?: string;
  metaDescription?: string;
}

function truncateClean(text: string, maxLen: number): string {
  return truncateSafe(text, maxLen);
}

function parseAiJson(rawText: string): ParsedLaptopFields | null {
  try {
    const cleaned = rawText
      .replace(/^```json\s*/i, "")
      .replace(/^```\s*/i, "")
      .replace(/```$/i, "")
      .trim();
    const parsed = JSON.parse(cleaned);
    if (parsed && typeof parsed === "object") return parsed as ParsedLaptopFields;
    return null;
  } catch {
    return null;
  }
}

function extractLineValue(content: string, labels: string[]): string {
  for (const label of labels) {
    const re = new RegExp(`(?:^|\\n)\\s*(?:[-•+*✔✅🔹]\\s*)?${label}\\s*[:\\-]\\s*([^\\n]+)`, "i");
    const m = content.match(re);
    if (m?.[1]) return m[1].trim();
  }
  return "";
}

function parseVietnamesePrice(raw: string): number {
  const cleaned = raw.toLowerCase().replace(/\s+/g, "");
  // e.g. 12tr5, 12.5tr, 12,5trieu
  const trHalf = cleaned.match(/(\d+)[.,]?(\d)?\s*(?:tr|triệu|trieu)(\d)?/);
  if (trHalf) {
    const whole = Number(trHalf[1]);
    const fracStr = trHalf[2] || trHalf[3] || "";
    const frac = fracStr ? Number(`0.${fracStr}`) : 0;
    const total = Math.round((whole + frac) * 1_000_000);
    if (total >= 1_000_000 && total <= 300_000_000) return total;
  }
  // e.g. 12.500.000 or 12,500,000
  const fullNum = raw.match(/(\d{1,3}(?:[.,]\d{3}){2,})/);
  if (fullNum) {
    const num = Number(fullNum[1].replace(/[.,]/g, ""));
    if (num >= 1_000_000 && num <= 300_000_000) return num;
  }
  return 0;
}

function buildFallbackParsedFields(
  content: string,
  categories: Array<{ id: string; name: string }>,
  storeName: string
): ParsedLaptopFields & { source: "smart-parser" } {
  const lines = content
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  const firstLine = (lines[0] || "").replace(/^[-•#*✅🔥💻⚡\s]+/, "").trim();

  // Brand detection
  const brandRules: Array<[RegExp, string]> = [
    [/\b(macbook|apple)\b/i, "Apple"],
    [/\b(dell|latitude|xps|inspiron|precision|vostro)\b/i, "Dell"],
    [/\b(lenovo|thinkpad|ideapad|legion|yoga|thinkbook)\b/i, "Lenovo"],
    [/\b(hp|elitebook|probook|envy|pavilion|victus|omen|zbook)\b/i, "HP"],
    [/\b(asus|rog|tuf|zenbook|vivobook|expertbook)\b/i, "Asus"],
    [/\b(acer|nitro|predator|swift|aspire)\b/i, "Acer"],
    [/\b(msi|katana|stealth|prestige|modern)\b/i, "MSI"],
    [/\b(surface|microsoft)\b/i, "Microsoft"],
    [/\b(lg\s*gram|lg)\b/i, "LG"],
  ];

  let brand = extractLineValue(content, ["Hãng", "Thương hiệu", "Brand"]);
  if (!brand) {
    for (const [re, name] of brandRules) {
      if (re.test(content)) {
        brand = name;
        break;
      }
    }
  }

  let modelCode = extractLineValue(content, ["Dòng máy", "Model", "Mã máy"]);
  if (!modelCode) {
    const modelMatch = content.match(
      /\b((?:Latitude|XPS|Inspiron|Precision|ThinkPad|IdeaPad|Legion|Yoga|EliteBook|ProBook|ZBook|Envy|Victus|Omen|ZenBook|VivoBook|ROG\s*\w+|TUF\s*\w+|MacBook\s*(?:Air|Pro)|Surface\s*(?:Laptop|Pro)|Gram)\s*[A-Za-z0-9\- ]{1,24})/i
    );
    if (modelMatch?.[1]) {
      modelCode = modelMatch[1].trim();
    }
  }

  const cpu =
    extractLineValue(content, ["CPU", "Vi xử lý", "Chip", "Bộ xử lý"]) ||
    content.match(
      /\b((?:Intel\s*)?Core\s*(?:Ultra\s*\d|i[3579])[-\sA-Za-z0-9]{2,18}|AMD\s*Ryzen\s*[3579]\s*[A-Za-z0-9]{3,12}|Apple\s*M[1-4](?:\s*(?:Pro|Max|Ultra))?)\b/i
    )?.[1]?.trim() ||
    "";

  const ram =
    extractLineValue(content, ["RAM", "Bộ nhớ"]) ||
    content.match(/\b(\d{1,2}\s*GB(?:\s*(?:DDR[45]|LPDDR[45]X?)(?:\s*\d{4}MHz)?)?)\b/i)?.[1]?.trim() ||
    "";

  const ssd =
    extractLineValue(content, ["SSD", "Ổ cứng", "Storage", "NVMe"]) ||
    content.match(/\b((?:128|256|512)\s*GB|(?:1|2|4)\s*TB)(?:\s*(?:SSD|NVMe|PCIe))?/i)?.[0]?.trim() ||
    "";

  const gpu =
    extractLineValue(content, ["GPU", "VGA", "Card đồ họa", "Card màn hình", "Card"]) ||
    content.match(
      /\b((?:NVIDIA\s*)?(?:GeForce\s*)?(?:RTX|GTX)\s*\d{3,4}(?:\s*(?:Ti|Super))?(?:\s*\d+GB)?|AMD\s*Radeon\s*[A-Za-z0-9 ]{2,15}|Intel\s*(?:Iris\s*Xe|Arc|UHD)\s*Graphics?)\b/i
    )?.[1]?.trim() ||
    "";

  const screen =
    extractLineValue(content, ["Màn hình", "Screen", "Display", "Màn"]) ||
    content.match(
      /\b(1[234567](?:\.\d)?\s*(?:inch|"|'')[^\n,.]{0,40})/i
    )?.[1]?.trim() ||
    "";

  const battery = extractLineValue(content, ["Pin", "Battery"]);
  const weight =
    extractLineValue(content, ["Trọng lượng", "Cân nặng", "Weight"]) ||
    content.match(/\b(\d+(?:[.,]\d{1,2})?\s*kg)\b/i)?.[1]?.trim() ||
    "";
  const os = extractLineValue(content, ["Hệ điều hành", "OS"]);
  const ports = extractLineValue(content, ["Cổng kết nối", "Cổng", "Ports"]);
  const condition =
    extractLineValue(content, ["Tình trạng", "Ngoại hình", "Condition"]) ||
    (/(like\s*new|99%)/i.test(content) ? "Like New 99%" : "");
  const warranty =
    extractLineValue(content, ["Bảo hành", "Warranty"]) ||
    content.match(/bảo hành\s+([^\n,.]+)/i)?.[1]?.trim() ||
    "";
  const gifts = extractLineValue(content, ["Quà tặng", "Tặng kèm", "Ưu đãi"]);

  const priceLine = extractLineValue(content, ["Giá bán", "Giá", "Price"]);
  const price = parseVietnamesePrice(priceLine || content);

  // Category matching
  let categoryId = "";
  const lower = content.toLowerCase();
  if (categories.length > 0) {
    const matchByKeyword = (kwList: string[]) =>
      categories.find((c) => kwList.some((k) => c.name.toLowerCase().includes(k)));
    if (/(rtx|gtx|gaming|legion|rog|tuf|nitro|victus|omen)/i.test(lower)) {
      categoryId = matchByKeyword(["gaming", "đồ họa"])?.id || "";
    } else if (/macbook/i.test(lower)) {
      categoryId = matchByKeyword(["macbook", "apple"])?.id || "";
    } else if (/(precision|zbook|workstation|quadro)/i.test(lower)) {
      categoryId = matchByKeyword(["đồ họa", "workstation", "kỹ thuật"])?.id || "";
    } else if (/(latitude|thinkpad|elitebook|probook|văn phòng|ultrabook)/i.test(lower)) {
      categoryId = matchByKeyword(["văn phòng", "doanh nhân", "ultrabook"])?.id || "";
    }
  }

  const shortCpu = cpu ? cpu.split("(")[0].trim() : "";
  const shortRam = ram ? ram.split("(")[0].trim() : "";
  const shortSsd = ssd ? ssd.split("(")[0].trim() : "";
  const specJoin = [shortCpu, shortRam, shortSsd].filter(Boolean).join(" / ");

  const builtTitle =
    firstLine.length >= 10 && firstLine.length <= 100
      ? firstLine
      : [brand, modelCode, specJoin].filter(Boolean).join(" ").trim() ||
        truncateClean(content, 75);

  const badgeText =
    /(rtx\s*\d{3,4}|gtx\s*\d{3,4})/i.exec(content)?.[1]?.toUpperCase() ||
    (condition ? condition.toUpperCase() : shortRam ? `RAM ${shortRam.toUpperCase()}` : "");

  const priceText = price > 0 ? formatVnd(price) : "Giá Tốt";
  const shortSummary = truncateClean(
    `${builtTitle}${specJoin ? ` (${specJoin})` : ""}${condition ? ` — ${condition}` : ""}${
      warranty ? `, BH ${warranty}` : ""
    }.`,
    175
  );

  const metaTitle = truncateClean(`${builtTitle} - ${priceText} | ${storeName}`, 62);
  const metaDescription = truncateClean(
    `Mua ${builtTitle}${specJoin ? ` (${specJoin})` : ""} ${
      price > 0 ? `giá ${priceText}` : "giá tốt"
    }. Kiểm tra máy kỹ, bao test 7 ngày tại ${storeName}.`,
    155
  );

  return {
    title: builtTitle,
    brand,
    modelCode,
    categoryId,
    price,
    originalPrice: 0,
    badgeText,
    cpu,
    ram,
    ssd,
    gpu,
    screen,
    battery,
    weight,
    os,
    ports,
    condition,
    warranty,
    gifts,
    shortSummary,
    metaTitle,
    metaDescription,
    source: "smart-parser",
  };
}

export async function POST(req: NextRequest) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json().catch(() => null);
  const parsed = parseContentSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error:
          parsed.error.issues[0]?.message ||
          "Vui lòng nhập nội dung bài viết chi tiết",
      },
      { status: 400 }
    );
  }

  const { content, categories } = sanitizeStringsDeep(parsed.data);
  const setting = await prisma.siteSetting.findUnique({
    where: { id: "default" },
    select: { storeName: true },
  });
  const storeName = setting?.storeName || DEFAULT_BRAND.storeName;

  const safeContentPreview = Array.from(content).slice(0, 4500).join("");
  const catListText =
    categories.length > 0
      ? categories.map((c) => `- id: "${c.id}", name: "${c.name}"`).join("\n")
      : "Không có";

  const prompt = `Bạn là trợ lý nhập liệu chuyên nghiệp cho cửa hàng "${storeName}".
Dưới đây là "Nội dung bài viết chi tiết" do người bán nhập vào:
"""
${safeContentPreview}
"""

Danh sách danh mục hiện có:
${catListText}

Hãy trích xuất và chuẩn hóa toàn bộ thông tin sản phẩm từ nội dung trên thành JSON tiếng Việt hợp lệ với đúng các key sau (nếu trường nào không có thông tin trong bài thì để chuỗi rỗng "" hoặc số 0):
{
  "title": "Tiêu đề bài viết chuẩn SEO gồm Tên laptop + CPU/RAM/SSD nổi bật (40-85 ký tự)",
  "brand": "Tên hãng (Dell, HP, Lenovo, Asus, Acer, Apple, MSI, LG, Microsoft...)",
  "modelCode": "Mã/dòng máy (vd: Latitude 7420, ThinkPad X1 Carbon Gen 9)",
  "categoryId": "Chọn 1 id phù hợp nhất từ danh sách danh mục ở trên, hoặc rỗng nếu không rõ",
  "price": 0,
  "originalPrice": 0,
  "badgeText": "Nhãn nổi bật ngắn gọn trên thẻ (vd: LIKE NEW 99%, RTX 3060, RAM 16GB)",
  "cpu": "Thông số CPU",
  "ram": "Thông số RAM",
  "ssd": "Thông số SSD",
  "gpu": "Card đồ họa (GPU)",
  "screen": "Thông số màn hình",
  "battery": "Dung lượng/thời lượng pin",
  "weight": "Trọng lượng (vd: 1.25 kg)",
  "os": "Hệ điều hành (vd: Windows 11 Pro bản quyền)",
  "ports": "Các cổng kết nối",
  "condition": "Tình trạng máy (vd: Like New 99%)",
  "warranty": "Chế độ bảo hành (vd: 12 tháng phần cứng)",
  "gifts": "Quà tặng kèm theo",
  "shortSummary": "Tóm tắt ngắn 1-2 câu (120-180 ký tự)",
  "metaTitle": "SEO Title 50-62 ký tự có chứa tên máy và ${storeName}",
  "metaDescription": "Meta Description 135-155 ký tự hấp dẫn, chuẩn Google"
}
Lưu ý:
- "price" và "originalPrice" phải là SỐ NGUYÊN VNĐ (ví dụ 12.5tr -> 12500000). Nếu không đề cập giá thì để 0.
- Trả về DUY NHẤT JSON hợp lệ, không markdown.`;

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
                temperature: 0.3,
                responseMimeType: "application/json",
              },
            }),
          }
        );

        if (res.ok) {
          const json = await res.json();
          const text = json?.candidates?.[0]?.content?.parts?.[0]?.text || "";
          const aiObj = parseAiJson(text);
          if (aiObj && (aiObj.title || aiObj.cpu || aiObj.brand)) {
            const validCatId = categories.some((c) => c.id === aiObj.categoryId)
              ? aiObj.categoryId
              : "";
            return NextResponse.json(
              sanitizeStringsDeep({
                ...aiObj,
                categoryId: validCatId,
                price: Number(aiObj.price) > 0 ? Math.round(Number(aiObj.price)) : 0,
                originalPrice:
                  Number(aiObj.originalPrice) > 0
                    ? Math.round(Number(aiObj.originalPrice))
                    : 0,
                metaTitle: aiObj.metaTitle
                  ? truncateClean(aiObj.metaTitle, 65)
                  : undefined,
                metaDescription: aiObj.metaDescription
                  ? truncateClean(aiObj.metaDescription, 160)
                  : undefined,
                source: "gemini-ai",
              })
            );
          }
        }
      } catch {
        // try next model
      }
    }
  }

  return NextResponse.json(buildFallbackParsedFields(content, categories, storeName));
}

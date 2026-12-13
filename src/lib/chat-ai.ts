import { prisma } from "@/lib/prisma";
import { formatVnd } from "@/lib/format";
import { DEFAULT_BRAND } from "@/lib/brand-defaults";

interface AiReplyInput {
  conversationId: string;
  customerMessage: string;
  laptopTitle?: string;
}

interface InventoryLaptop {
  title: string;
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
  warranty: string;
  gifts: string;
  status: string;
}

const DIRECT_SHOP_INTENT_RE =
  /(gặp\s*(?:nhân\s*viên|chủ\s*shop|shop|người\s*thật|tư\s*vấn\s*viên)|chat\s*(?:trực\s*tiếp|với\s*shop)|nói\s*chuyện\s*với\s*(?:shop|người))/i;

export function isDirectShopIntent(text: string): boolean {
  return DIRECT_SHOP_INTENT_RE.test(text);
}

const VI_STOPWORDS = new Set([
  "cho",
  "hỏi",
  "mình",
  "em",
  "anh",
  "chị",
  "bạn",
  "shop",
  "ơi",
  "của",
  "này",
  "đó",
  "kia",
  "với",
  "được",
  "không",
  "có",
  "còn",
  "bao",
  "nhiêu",
  "giá",
  "mấy",
  "nào",
  "nhé",
  "nha",
  "vậy",
  "thế",
  "thì",
  "là",
  "và",
  "hay",
  "hoặc",
  "tư",
  "vấn",
  "giúp",
  "tìm",
  "mua",
  "xem",
  "laptop",
  "máy",
  "chiếc",
  "con",
  "tầm",
  "khoảng",
  "triệu",
  "tr",
]);

function findLaptopMentioned(
  query: string,
  laptops: InventoryLaptop[],
  laptopTitle?: string
): InventoryLaptop | null {
  const q = query.toLowerCase();
  // 1. Direct match by modelCode or title tokens in message
  const byModel = laptops.find(
    (l) => l.modelCode && q.includes(l.modelCode.toLowerCase())
  );
  if (byModel) return byModel;

  // 2. Active laptop page context
  if (laptopTitle) {
    const key = laptopTitle.toLowerCase().slice(0, 24);
    const byContext = laptops.find((l) => l.title.toLowerCase().includes(key));
    if (byContext) return byContext;
  }

  return null;
}

function buildSmartInventoryFallbackReply(
  query: string,
  laptops: InventoryLaptop[],
  storeName: string,
  address: string,
  phone: string,
  laptopTitle?: string
): string {
  const q = query.toLowerCase().trim();
  const available = laptops.filter((l) => l.status === "AVAILABLE");
  const pool = available.length > 0 ? available : laptops;
  const target = findLaptopMentioned(q, pool, laptopTitle);

  // 1. Greeting only
  if (
    /^(chào|xin chào|hello|hi|hey|alo|shop ơi|ad ơi|admin ơi)[\s!?.]*$/i.test(
      q
    )
  ) {
    if (target) {
      return `Chào bạn! Bạn đang quan tâm mẫu ${target.title} (${formatVnd(
        target.price
      )}) đúng không ạ? Bạn cần hỏi thêm về cấu hình, pin hay tình trạng máy cứ nhắn mình nhé!`;
    }
    return `Chào bạn! Mình là trợ lý của ${storeName}. Bạn đang tìm laptop tầm giá bao nhiêu hoặc dùng cho nhu cầu gì (văn phòng, học tập, gaming hay đồ họa) để mình gợi ý mẫu phù hợp nhất nhé?`;
  }

  // 2. Specific question about the active/mentioned laptop
  if (target) {
    if (/(còn hàng|còn không|sẵn không|hết chưa)/i.test(q)) {
      return `Dạ mẫu ${target.title} hiện đang CÓ SẴN tại shop với giá ${formatVnd(
        target.price
      )} (${target.condition || "Like New 99%"}). Bạn có thể ghé ${address} xem máy trực tiếp hoặc bấm "Gặp nhân viên Shop" để giữ máy ngay nhé!`;
    }
    if (/(pin|battery|xài mấy tiếng|mấy giờ)/i.test(q)) {
      return `Pin của ${target.title} hiện ${
        target.battery || "đã kiểm tra kỹ, dùng ổn định 3–5 giờ tùy tác vụ"
      }. Khi qua xem tại ${address}, bạn có thể test trực tiếp dung lượng pin thực tế thoải mái trước khi lấy ạ.`;
    }
    if (/(màn hình|màn|screen|hz|độ phân giải|ips|oled)/i.test(q)) {
      return `Mẫu ${target.title} trang bị màn hình ${target.screen}. Máy đã được kiểm tra kỹ không điểm chết, không ám ố trước khi giao bạn nhé.`;
    }
    if (/(nâng cấp|ram|ssd|ổ cứng)/i.test(q)) {
      return `Hiện ${target.title} đang có sẵn ${target.ram} và ${target.ssd}. Shop có hỗ trợ nâng cấp RAM/SSD giá ưu đãi theo nhu cầu và cài sẵn phần mềm miễn phí trọn đời máy ạ!`;
    }
    if (/(chơi game|game|đồ họa|render|cad|premiere|lol|valorant|gta)/i.test(q)) {
      const hasDgpu = /(rtx|gtx|radeon|quadro)/i.test(target.gpu);
      return hasDgpu
        ? `Với cấu hình ${target.cpu}, ${target.ram} và card rời ${target.gpu}, chiếc ${target.title} chiến mượt các game eSports/AAA phổ biến và làm đồ họa 2D/3D rất ổn định ạ.`
        : `Mẫu ${target.title} dùng chip ${target.cpu} (${target.gpu || "card onboard"}), phù hợp làm văn phòng, học tập, chỉnh ảnh nhẹ và chơi game nhẹ (LMHT, Valorant mức cơ bản). Nếu bạn cần chơi game nặng hoặc render 3D, nhắn mình tầm giá để mình gợi ý dòng có card rời RTX nhé!`;
    }
    if (/(nặng|trọng lượng|cân nặng|kg|gọn|nhẹ)/i.test(q)) {
      return `Chiếc ${target.title} có trọng lượng khoảng ${
        target.weight || "1.3 – 1.5 kg"
      }, khá gọn nhẹ để mang đi học hoặc đi làm hằng ngày ạ.`;
    }
    if (/(giảm|bớt|fix|ưu đãi|quà tặng|tặng kèm)/i.test(q)) {
      return `${target.title} đang có giá ${formatVnd(target.price)}${
        target.gifts ? `, tặng kèm ${target.gifts}` : ""
      }. Để thương lượng thêm hoặc kiểm tra ưu đãi trực tiếp hôm nay, bạn bấm "Gặp nhân viên Shop" để chủ shop báo giá tốt nhất cho bạn nhé!`;
    }
  }

  // 3. Store address / visit / map
  if (/(địa chỉ|ở đâu|chỗ nào|tới shop|đến shop|bản đồ|map)/i.test(q)) {
    return `Shop ở địa chỉ ${address} nhé bạn! Bạn có thể ghé xem và test máy trực tiếp bất cứ lúc nào, hoặc gọi ${phone} trước khi qua để shop chuẩn bị sẵn máy cho bạn.`;
  }

  // 4. Warranty / test / shipping / payment
  if (/(bảo hành|bao test|đổi trả|ship|giao hàng|cod|thanh toán)/i.test(q)) {
    return `Tất cả máy tại ${storeName} đều nguyên zin, bao test 7 ngày 1 đổi 1 (hoàn tiền 100% nếu lỗi phần cứng) và bảo hành 12 tháng. Shop giao nhanh nội thành TP.HCM trong 1–2h và ship COD toàn quốc cho phép mở kiểm tra máy trước khi trả tiền ạ.`;
  }

  // 5. Budget matching (e.g. "10 - 15 triệu", "dưới 15tr", "tầm 12tr")
  const rangeMatch = q.match(
    /(\d{1,2})\s*(?:-|đến|tới)\s*(\d{1,2})\s*(?:tr|triệu|trieu)/
  );
  const underMatch = q.match(/dưới\s*(\d{1,2})\s*(?:tr|triệu|trieu)/);
  const singlePriceMatch = q.match(/(\d{1,2})\s*(?:tr|triệu|trieu)/);

  if (rangeMatch || underMatch || singlePriceMatch) {
    let min = 0;
    let max = 100_000_000;
    if (rangeMatch) {
      min = Number(rangeMatch[1]) * 1_000_000;
      max = Number(rangeMatch[2]) * 1_000_000;
    } else if (underMatch) {
      max = Number(underMatch[1]) * 1_000_000;
    } else if (singlePriceMatch) {
      const center = Number(singlePriceMatch[1]) * 1_000_000;
      min = Math.max(0, center - 3_000_000);
      max = center + 3_000_000;
    }

    const matched = pool
      .filter((l) => l.price >= min && l.price <= max)
      .slice(0, 3);
    if (matched.length > 0) {
      const list = matched
        .map(
          (m) =>
            `• ${m.title} — ${formatVnd(m.price)} (${m.cpu}, ${m.ram}, ${m.ssd})`
        )
        .join("\n");
      return `Trong tầm giá bạn cần, shop đang có sẵn các mẫu rất ngon:\n${list}\n\nBạn ưng mẫu nào để mình gửi thêm thông tin chi tiết, hoặc bấm "Gặp nhân viên Shop" để chốt giá tốt nhé!`;
    }
  }

  // 6. Use-case matching (gaming / đồ họa / văn phòng / macbook)
  if (/(gaming|chơi game|rtx|gtx|tuf|rog|legion|nitro|victus)/i.test(q)) {
    const gaming = pool
      .filter((l) => /(rtx|gtx|gaming|tuf|rog|legion|nitro|victus)/i.test(`${l.title} ${l.gpu}`))
      .slice(0, 3);
    if (gaming.length > 0) {
      const list = gaming
        .map((m) => `• ${m.title} — ${formatVnd(m.price)} (${m.gpu || m.cpu})`)
        .join("\n");
      return `Nếu bạn cần máy chiến game / hiệu năng cao, shop đang có sẵn:\n${list}\n\nBạn thích tầm giá nào hoặc chơi game gì để mình lọc đúng mẫu nhất cho bạn?`;
    }
  }

  if (/(macbook|apple|m1|m2|m3)/i.test(q)) {
    const macs = pool
      .filter((l) => /macbook|apple/i.test(`${l.title} ${l.brand}`))
      .slice(0, 3);
    if (macs.length > 0) {
      const list = macs
        .map((m) => `• ${m.title} — ${formatVnd(m.price)}`)
        .join("\n");
      return `Các mẫu MacBook đang sẵn tại shop:\n${list}\n\nBạn cần hỏi pin, ngoại hình hay muốn ghé xem máy trực tiếp cứ nhắn mình nhé!`;
    }
  }

  if (/(văn phòng|học tập|sinh viên|kế toán|mỏng nhẹ|ultrabook|word|excel)/i.test(q)) {
    const office = pool
      .filter((l) =>
        /(latitude|thinkpad|elitebook|probook|vivobook|zenbook|inspiron|gram|macbook)/i.test(
          l.title
        )
      )
      .slice(0, 3);
    if (office.length > 0) {
      const list = office
        .map((m) => `• ${m.title} — ${formatVnd(m.price)} (${m.ram}, ${m.ssd})`)
        .join("\n");
      return `Với nhu cầu học tập & văn phòng, bền bỉ gõ sướng thì mấy mẫu này rất hợp:\n${list}\n\nNgân sách của bạn khoảng bao nhiêu triệu để mình chọn giúp sát nhất ạ?`;
    }
  }

  // 7. Keyword matching excluding Vietnamese stopwords
  const keywords = q
    .split(/\s+/)
    .map((w) => w.replace(/[^a-z0-9]/gi, ""))
    .filter((w) => w.length >= 2 && !VI_STOPWORDS.has(w));

  if (keywords.length > 0) {
    const kwMatches = pool
      .filter((l) => {
        const hay = `${l.title} ${l.brand} ${l.modelCode} ${l.cpu} ${l.gpu}`.toLowerCase();
        return keywords.some((k) => hay.includes(k));
      })
      .slice(0, 3);

    if (kwMatches.length > 0) {
      const list = kwMatches
        .map((m) => `• ${m.title} — ${formatVnd(m.price)} (${m.cpu}, ${m.ram})`)
        .join("\n");
      return `Mình tìm thấy các mẫu khớp với yêu cầu của bạn:\n${list}\n\nBạn muốn kiểm tra chi tiết mẫu nào hay bấm "Gặp nhân viên Shop" để trao đổi trực tiếp ạ?`;
    }
  }

  // 8. Honest natural fallback when question is outside local rules
  if (target) {
    return `Về mẫu ${target.title} (${formatVnd(target.price)} — ${target.cpu}, ${target.ram}, ${target.ssd}), câu hỏi này bạn bấm nút "Gặp nhân viên Shop" phía trên hoặc nhắn lại cụ thể hơn (giá, pin, nâng cấp, bảo hành...) để được giải đáp chính xác nhất nhé!`;
  }

  return `Mình chưa nắm rõ hết ý câu hỏi này của bạn. Bạn có thể cho mình biết tầm giá hoặc dòng máy bạn quan tâm (Dell, ThinkPad, Gaming RTX, MacBook...), hoặc bấm "Gặp nhân viên Shop" ở trên để trao đổi trực tiếp với chủ shop nha!`;
}

export async function generateShopAiReply(
  input: AiReplyInput
): Promise<string> {
  const [setting, laptops, recentMsgs] = await Promise.all([
    prisma.siteSetting.findUnique({ where: { id: "default" } }),
    prisma.laptopPost.findMany({
      where: { status: { in: ["AVAILABLE", "PREORDER"] } },
      orderBy: [{ featured: "desc" }, { createdAt: "desc" }],
      take: 25,
      select: {
        title: true,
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
        warranty: true,
        gifts: true,
        status: true,
      },
    }),
    prisma.chatMessage.findMany({
      where: { conversationId: input.conversationId },
      orderBy: { createdAt: "desc" },
      take: 8,
      select: { senderRole: true, content: true },
    }),
  ]);

  const storeName = setting?.storeName || DEFAULT_BRAND.storeName;
  const address = setting?.address || DEFAULT_BRAND.address;
  const phone = setting?.phone || DEFAULT_BRAND.phone;

  const geminiKey = process.env.GEMINI_API_KEY?.trim();
  if (geminiKey) {
    const inventoryText = laptops
      .map(
        (l, i) =>
          `${i + 1}. ${l.title} | Giá: ${formatVnd(l.price)} | CPU: ${
            l.cpu
          } | RAM: ${l.ram} | SSD: ${l.ssd} | GPU: ${l.gpu || "Onboard"} | Màn: ${
            l.screen
          } | Pin: ${l.battery} | BH: ${l.warranty} | Trạng thái: ${l.status}`
      )
      .join("\n");

    const historyText = [...recentMsgs]
      .reverse()
      .filter((m) => m.senderRole !== "SYSTEM" && m.content)
      .map(
        (m) =>
          `${m.senderRole === "CUSTOMER" ? "Khách" : "Nhân viên"}: ${m.content}`
      )
      .join("\n");

    const systemPrompt = `Bạn là nhân viên tư vấn bán laptop thân thiện, tự nhiên của cửa hàng "${storeName}" (${address}, SĐT/Zalo: ${phone}).
Chính sách: Bao test 7 ngày 1 đổi 1, bảo hành phần cứng 12 tháng, cài phần mềm miễn phí, giao nhanh HCM 1-2h và ship COD toàn quốc (được kiểm tra máy trước khi trả tiền).

Danh sách laptop hiện có:
${inventoryText || "Hiện chưa có dữ liệu máy."}

Quy tắc:
- Trả lời thẳng vào đúng câu hỏi của khách bằng giọng điệu tự nhiên, gần gũi như người bán hàng thật (không trả lời rập khuôn, không liệt kê máy nếu khách chỉ hỏi chào hỏi hoặc hỏi chính sách).
- Chỉ dùng thông tin máy có trong danh sách trên, không bịa cấu hình hay giá.
- Độ dài gọn gàng (2-5 câu). Nếu khách cần thương lượng giá sâu, xem ảnh thực tế hoặc giữ máy ngay, gợi ý bấm nút "Gặp nhân viên Shop" ở trên.`;

    const userPrompt = `${
      input.laptopTitle ? `[Khách đang xem trang: ${input.laptopTitle}]\n` : ""
    }${historyText ? `Lịch sử gần đây:\n${historyText}\n\n` : ""}Khách vừa hỏi: ${
      input.customerMessage
    }`;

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
              systemInstruction: { parts: [{ text: systemPrompt }] },
              contents: [{ parts: [{ text: userPrompt }] }],
              generationConfig: {
                temperature: 0.55,
                maxOutputTokens: 600,
              },
            }),
          }
        );
        if (res.ok) {
          const json = await res.json();
          const text = json?.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
          if (text) return text;
        }
      } catch {
        // try next model
      }
    }
  }

  return buildSmartInventoryFallbackReply(
    input.customerMessage,
    laptops,
    storeName,
    address,
    phone,
    input.laptopTitle
  );
}

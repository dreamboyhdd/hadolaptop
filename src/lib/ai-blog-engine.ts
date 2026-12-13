import { formatVnd, parseJsonSafe, truncateSafe } from "@/lib/format";
import { sanitizeRichHtml, stripHtmlAndBase64ToText } from "@/lib/html-content";

export interface BlogEngineLaptopRow {
  id: string;
  title: string;
  slug: string;
  brand: string;
  modelCode: string;
  categoryId?: string;
  price: number;
  originalPrice?: number | null;
  cpu: string;
  ram: string;
  ssd: string;
  gpu: string;
  screen: string;
  battery: string;
  weight: string;
  ports?: string;
  os?: string;
  warranty?: string;
  condition: string;
  shortSummary: string;
  richDescription?: string;
  coverImageUrl: string | null;
  galleryImages?: string;
  category: { name: string };
}

export interface BlogEngineBrandInfo {
  storeName: string;
  address: string;
  phone: string;
  shortArea: string;
}

export interface CandidateArticleImage {
  url: string;
  caption: string;
  alt: string;
  tier: number; // 1 = exact laptop album, 2 = web review photo, 3 = same brand+cat, 4 = same cat, 5 = CDN asset
}

export interface BlogImageUsageTracker {
  coverUses: Map<string, number>;
  inlineUses: Map<string, number>;
}

/**
 * Chuẩn hóa URL ảnh để so khớp chống trùng lặp chính xác.
 */
export function normalizeImageUrlKey(url: string | null | undefined): string {
  if (!url) return "";
  const trimmed = url.trim();
  if (!trimmed || trimmed.startsWith("data:image/")) return "";
  return trimmed.replace(/[?#].*$/, "");
}

/**
 * Quét toàn bộ ảnh (ảnh bìa + ảnh nhúng trong nội dung) đang được sử dụng trên tất cả bài Blog hiện có
 * để ưu tiên cấp phát những bức ảnh CHƯA TỪNG DÙNG hoặc ÍT DÙNG NHẤT cho bài viết mới.
 */
export function buildBlogImageUsageTracker(
  existingBlogs: Array<{ coverImageUrl?: string | null; content?: string | null }>
): BlogImageUsageTracker {
  const coverUses = new Map<string, number>();
  const inlineUses = new Map<string, number>();

  for (const post of existingBlogs) {
    const coverKey = normalizeImageUrlKey(post.coverImageUrl);
    if (coverKey) {
      coverUses.set(coverKey, (coverUses.get(coverKey) || 0) + 1);
    }

    const body = post.content || "";
    if (!body) continue;

    // Quét thẻ <img src="...">
    const htmlImgRegex = /<img[^>]+src=["']([^"']+)["']/gi;
    let m: RegExpExecArray | null;
    while ((m = htmlImgRegex.exec(body)) !== null) {
      const k = normalizeImageUrlKey(m[1]);
      if (k) inlineUses.set(k, (inlineUses.get(k) || 0) + 1);
    }

    // Quét cú pháp Markdown ![alt](url)
    const mdImgRegex = /!\[[^\]]*\]\(([^)\s]+)\)/g;
    while ((m = mdImgRegex.exec(body)) !== null) {
      const k = normalizeImageUrlKey(m[1]);
      if (k) inlineUses.set(k, (inlineUses.get(k) || 0) + 1);
    }
  }

  return { coverUses, inlineUses };
}

/**
 * Trích xuất các URL ảnh sạch (không phải base64 nặng, không phải icon/logo rác) từ HTML mô tả hoặc trang web.
 */
export function extractCleanImageUrlsFromHtml(
  html: string,
  options?: { allowExternalOnlyHttps?: boolean }
): string[] {
  if (!html) return [];
  const found: string[] = [];
  const seen = new Set<string>();

  const pushCandidate = (raw: string) => {
    const clean = raw.trim().replace(/&amp;/g, "&");
    if (!clean || clean.startsWith("data:")) return;
    if (options?.allowExternalOnlyHttps && !clean.startsWith("https://")) return;
    if (!clean.startsWith("/") && !clean.startsWith("https://") && !clean.startsWith("http://")) {
      return;
    }
    const lower = clean.toLowerCase();
    if (
      /logo|favicon|avatar|icon|sprite|badge|banner-ad|pixel|analytics|facebook\.com|doubleclick|gravatar|\.svg(\?|$)|\.gif(\?|$)|1x1/i.test(
        lower
      )
    ) {
      return;
    }
    if (
      options?.allowExternalOnlyHttps &&
      !/\.(jpg|jpeg|png|webp|avif)(\?|$)/i.test(lower)
    ) {
      return;
    }
    const key = normalizeImageUrlKey(clean);
    if (!key || seen.has(key)) return;
    seen.add(key);
    found.push(clean);
  };

  // Meta og:image / twitter:image
  const metaRegex =
    /<meta[^>]+(?:property|name)=["'](?:og:image|twitter:image)["'][^>]+content=["']([^"']+)["']/gi;
  let m: RegExpExecArray | null;
  while ((m = metaRegex.exec(html)) !== null) {
    pushCandidate(m[1]);
  }
  const metaRevRegex =
    /<meta[^>]+content=["']([^"']+)["'][^>]+(?:property|name)=["'](?:og:image|twitter:image)["']/gi;
  while ((m = metaRevRegex.exec(html)) !== null) {
    pushCandidate(m[1]);
  }

  // Standard <img src="...">
  const imgRegex = /<img[^>]+src=["']([^"']+)["']/gi;
  while ((m = imgRegex.exec(html)) !== null) {
    pushCandidate(m[1]);
    if (found.length >= 12) break;
  }

  return found;
}

/**
 * Tổng hợp kho ảnh ứng viên theo 5 tầng ưu tiên cho 1 hoặc nhiều Laptop:
 * - Tầng 1: Album ảnh chi tiết (galleryImages) + Ảnh bìa + Ảnh mô tả của chính các sản phẩm mục tiêu
 * - Tầng 2: Ảnh chụp review thực tế từ nguồn báo công nghệ (nếu có)
 * - Tầng 3: Ảnh thực tế từ các mẫu Laptop cùng Hãng & cùng Danh mục tại shop
 * - Tầng 4: Ảnh thực tế từ các mẫu Laptop cùng Danh mục tại shop
 * - Tầng 5: Kho ảnh Thư viện CDN của cửa hàng (loại bỏ logo/favicon/icon nhỏ)
 */
export function collectCandidateImagesForLaptops(params: {
  targetLaptops: BlogEngineLaptopRow[];
  siblingLaptops: BlogEngineLaptopRow[];
  webImageUrls?: string[];
  cdnAssetUrls?: string[];
  brand: BlogEngineBrandInfo;
}): CandidateArticleImage[] {
  const { targetLaptops, siblingLaptops, webImageUrls = [], cdnAssetUrls = [], brand } = params;
  const pool: CandidateArticleImage[] = [];
  const seenKeys = new Set<string>();

  const addCandidate = (cand: CandidateArticleImage) => {
    const key = normalizeImageUrlKey(cand.url);
    if (!key || seenKeys.has(key)) return;
    seenKeys.add(key);
    pool.push(cand);
  };

  const angleCaptions = [
    (l: BlogEngineLaptopRow) =>
      `Thiết kế ngoại hình & chất lượng hoàn thiện thực tế trên ${l.title} tại ${brand.storeName}`,
    (l: BlogEngineLaptopRow) =>
      `Góc nhìn thực tế màn hình ${l.screen} và không gian làm việc của ${l.title}`,
    (l: BlogEngineLaptopRow) =>
      `Chi tiết bàn phím, bản lề & hệ thống tản nhiệt trên ${l.brand} ${l.modelCode || l.title}`,
    (l: BlogEngineLaptopRow) =>
      `Cận cảnh khung vỏ & cổng kết nối ngoại vi trên ${l.title} (${l.condition})`,
    (l: BlogEngineLaptopRow) =>
      `${l.title} (${l.cpu} / ${l.ram} / ${l.ssd}) được kiểm định kỹ thuật 15 bước trước khi lên kệ`,
  ];

  // Tầng 1: Ảnh gốc của chính sản phẩm (ưu tiên galleryImages trước để đa dạng góc chụp hơn cả ảnh bìa!)
  for (const l of targetLaptops) {
    const gallery = parseJsonSafe<string[]>(l.galleryImages, []);
    const descImgs = extractCleanImageUrlsFromHtml(l.richDescription || "");
    const allOwn = [...gallery, ...(l.coverImageUrl ? [l.coverImageUrl] : []), ...descImgs];
    allOwn.forEach((url, idx) => {
      const capFn = angleCaptions[idx % angleCaptions.length];
      addCandidate({
        url,
        alt: `${l.title} - Góc chụp thực tế ${idx + 1}`,
        caption: capFn(l),
        tier: 1,
      });
    });
  }

  // Tầng 2: Ảnh bài đánh giá từ nguồn web tham khảo (nếu có)
  const primary = targetLaptops[0];
  webImageUrls.forEach((url, idx) => {
    addCandidate({
      url,
      alt: primary
        ? `Hình ảnh đánh giá thực tế ${primary.title} (#${idx + 1})`
        : `Hình ảnh trải nghiệm thực tế laptop (#${idx + 1})`,
      caption: primary
        ? `Trải nghiệm thực tế dòng ${primary.title} trong môi trường làm việc & giải trí hàng ngày`
        : `Trải nghiệm thực tế hiệu năng và thiết kế laptop hiện đại`,
      tier: 2,
    });
  });

  // Tầng 3 & 4: Ảnh từ các mẫu máy cùng Hãng / cùng Danh mục đang có tại shop
  const targetIds = new Set(targetLaptops.map((l) => l.id));
  const targetBrands = new Set(targetLaptops.map((l) => l.brand.toLowerCase().trim()));
  const targetCats = new Set(targetLaptops.map((l) => l.category.name.toLowerCase().trim()));

  for (const sib of siblingLaptops) {
    if (targetIds.has(sib.id)) continue;
    const sameBrand = targetBrands.has(sib.brand.toLowerCase().trim());
    const sameCat = targetCats.has(sib.category.name.toLowerCase().trim());
    if (!sameBrand && !sameCat) continue;

    const sibPhotos = [
      ...parseJsonSafe<string[]>(sib.galleryImages, []),
      ...(sib.coverImageUrl ? [sib.coverImageUrl] : []),
    ];
    const tier = sameBrand && sameCat ? 3 : 4;
    for (const url of sibPhotos) {
      addCandidate({
        url,
        alt: `Mẫu ${sib.title} cùng phân khúc ${sib.category.name} tại ${brand.storeName}`,
        caption: `So sánh thực tế trong phân khúc ${sib.category.name}: ${sib.title} (${formatVnd(sib.price)}) đang sẵn kho tại ${brand.storeName}`,
        tier,
      });
    }
  }

  // Tầng 5: Kho ảnh Thư viện CDN của shop
  for (const url of cdnAssetUrls) {
    if (/logo|favicon|og_default/i.test(url)) continue;
    addCandidate({
      url,
      alt: `Laptop nguyên zin tuyển chọn tại ${brand.storeName}`,
      caption: `Quy trình tuyển chọn và kiểm định phần cứng 15 bước minh bạch tại ${brand.storeName}`,
      tier: 5,
    });
  }

  return pool;
}

/**
 * Cấp phát 1 Ảnh Bìa + 2..3 Ảnh Minh Họa Nội Dung đảm bảo:
 * 1) Ưu tiên tuyệt đối ảnh CHƯA TỪNG xuất hiện ở các bài viết khác (usage === 0).
 * 2) Ảnh minh họa trong bài TUYỆT ĐỐI KHÔNG lặp lại ảnh bìa của chính bài đó và không lặp nhau.
 * 3) Cập nhật bộ đếm ngay lập tức để các bài viết tiếp theo trong cùng lô chạy tự động xoay sang ảnh mới.
 */
export function allocateUniqueImagesForPost(params: {
  candidates: CandidateArticleImage[];
  tracker: BlogImageUsageTracker;
  desiredInlineCount?: number;
  angleOffset?: number;
}): {
  coverImageUrl: string | null;
  inlineImages: CandidateArticleImage[];
} {
  const { candidates, tracker, desiredInlineCount = 3, angleOffset = 0 } = params;
  if (candidates.length === 0) {
    return { coverImageUrl: null, inlineImages: [] };
  }

  // Sắp xếp chọn Ảnh Bìa: ưu tiên chưa từng làm ảnh bìa -> tổng số lần dùng thấp nhất -> tier cao nhất
  const rotated = candidates.map((c, idx) => ({
    cand: c,
    rotIdx: (idx + angleOffset * 2) % candidates.length,
  }));

  const sortedForCover = [...rotated].sort((a, b) => {
    const ka = normalizeImageUrlKey(a.cand.url);
    const kb = normalizeImageUrlKey(b.cand.url);
    const ca = tracker.coverUses.get(ka) || 0;
    const cb = tracker.coverUses.get(kb) || 0;

    // Ảnh thuộc sản phẩm/phân khúc gần (tier 1..3) chưa từng làm cover được ưu tiên số 1
    const zeroTierA = ca === 0 && a.cand.tier <= 3 ? 0 : 1;
    const zeroTierB = cb === 0 && b.cand.tier <= 3 ? 0 : 1;
    if (zeroTierA !== zeroTierB) return zeroTierA - zeroTierB;

    if (ca !== cb) return ca - cb;
    if (a.cand.tier !== b.cand.tier) return a.cand.tier - b.cand.tier;

    const ia = tracker.inlineUses.get(ka) || 0;
    const ib = tracker.inlineUses.get(kb) || 0;
    if (ia !== ib) return ia - ib;
    return a.rotIdx - b.rotIdx;
  });

  const chosenCover = sortedForCover[0].cand;
  const coverKey = normalizeImageUrlKey(chosenCover.url);
  tracker.coverUses.set(coverKey, (tracker.coverUses.get(coverKey) || 0) + 1);

  const usedKeysInPost = new Set<string>([coverKey]);

  // Chọn 2-3 ảnh minh họa trong thân bài (KHÔNG trùng coverKey và ưu tiên ít xuất hiện nhất)
  const remainingForInline = rotated.filter(
    (item) => !usedKeysInPost.has(normalizeImageUrlKey(item.cand.url))
  );

  remainingForInline.sort((a, b) => {
    const ka = normalizeImageUrlKey(a.cand.url);
    const kb = normalizeImageUrlKey(b.cand.url);
    const scoreA = (tracker.inlineUses.get(ka) || 0) * 2 + (tracker.coverUses.get(ka) || 0);
    const scoreB = (tracker.inlineUses.get(kb) || 0) * 2 + (tracker.coverUses.get(kb) || 0);

    const freshA = scoreA === 0 && a.cand.tier <= 4 ? 0 : 1;
    const freshB = scoreB === 0 && b.cand.tier <= 4 ? 0 : 1;
    if (freshA !== freshB) return freshA - freshB;

    if (scoreA !== scoreB) return scoreA - scoreB;
    if (a.cand.tier !== b.cand.tier) return a.cand.tier - b.cand.tier;
    return a.rotIdx - b.rotIdx;
  });

  const inlineImages: CandidateArticleImage[] = [];
  for (const item of remainingForInline) {
    if (inlineImages.length >= desiredInlineCount) break;
    const k = normalizeImageUrlKey(item.cand.url);
    if (!k || usedKeysInPost.has(k)) continue;
    usedKeysInPost.add(k);
    inlineImages.push(item.cand);
    tracker.inlineUses.set(k, (tracker.inlineUses.get(k) || 0) + 1);
  }

  return {
    coverImageUrl: chosenCover.url,
    inlineImages,
  };
}

/**
 * Loại bỏ các thẻ <img> bị lặp hoặc trùng với ảnh bìa ở đầu bài, sau đó đan xen tự động
 * bộ 2-3 thẻ <figure><img /><figcaption /></figure> vào giữa các phần <h2> để bài viết sinh động như tạp chí công nghệ.
 */
export function weaveVividFiguresIntoHtml(
  rawHtml: string,
  coverImageUrl: string | null,
  inlineImages: CandidateArticleImage[]
): string {
  let html = sanitizeRichHtml(rawHtml);
  const coverKey = normalizeImageUrlKey(coverImageUrl);
  const seenInline = new Set<string>();

  // 1. Gỡ bỏ mọi thẻ <figure>...</figure> hoặc <p><img .../></p> bị trùng coverImageUrl hoặc trùng nhau
  html = html.replace(/<figure[^>]*>[\s\S]*?<\/figure>/gi, (figBlock) => {
    const srcMatch = figBlock.match(/<img[^>]+src=["']([^"']+)["']/i);
    if (!srcMatch) return "";
    const k = normalizeImageUrlKey(srcMatch[1]);
    if (!k || k === coverKey || seenInline.has(k)) return "";
    seenInline.add(k);
    return figBlock;
  });

  html = html.replace(/<p>\s*<img[^>]+src=["']([^"']+)["'][^>]*>\s*<\/p>/gi, (pBlock, src) => {
    const k = normalizeImageUrlKey(src);
    if (!k || k === coverKey || seenInline.has(k)) return "";
    seenInline.add(k);
    return pBlock;
  });

  html = html.replace(/<img[^>]+src=["']([^"']+)["'][^>]*>/gi, (imgTag, src) => {
    const k = normalizeImageUrlKey(src);
    if (!k) return "";
    if (k === coverKey) return "";
    return imgTag;
  });

  // 2. Xác định các ảnh minh họa được cấp phát nhưng chưa xuất hiện trong bài
  const pendingFigures = inlineImages.filter(
    (img) => !seenInline.has(normalizeImageUrlKey(img.url))
  );

  if (pendingFigures.length === 0) {
    return sanitizeRichHtml(html);
  }

  const buildFigureHtml = (img: CandidateArticleImage) =>
    `<figure><img src="${img.url}" alt="${img.alt.replace(/"/g, "&quot;")}" loading="lazy" /><figcaption>${img.caption}</figcaption></figure>`;

  // Tách bài theo các mục <h2> để chèn ảnh xen kẽ tự nhiên sau mục 1, mục 3 và mục 5
  const h2Parts = html.split(/(?=<h2\b[^>]*>)/i).filter((p) => p.trim().length > 0);

  if (h2Parts.length >= 3) {
    const targetIndices = [1, 3, 5];
    let figCursor = 0;
    for (const secIdx of targetIndices) {
      if (figCursor >= pendingFigures.length) break;
      const clampedIdx = Math.min(secIdx, h2Parts.length - 1);
      h2Parts[clampedIdx] = `${h2Parts[clampedIdx]}\n${buildFigureHtml(
        pendingFigures[figCursor]
      )}\n`;
      figCursor++;
    }
    while (figCursor < pendingFigures.length) {
      const idx = Math.min(figCursor + 1, h2Parts.length - 1);
      h2Parts[idx] = `${h2Parts[idx]}\n${buildFigureHtml(pendingFigures[figCursor])}\n`;
      figCursor++;
    }
    return sanitizeRichHtml(h2Parts.join("\n"));
  }

  // Fallback nếu bài có ít thẻ <h2>: đan xen sau các đoạn </p>
  const paragraphs = html.split(/<\/p>/i);
  if (paragraphs.length > 2) {
    const step = Math.max(2, Math.floor(paragraphs.length / (pendingFigures.length + 1)));
    let figIdx = 0;
    const rebuilt: string[] = [];
    for (let i = 0; i < paragraphs.length; i++) {
      const chunk = paragraphs[i];
      if (i < paragraphs.length - 1) {
        rebuilt.push(`${chunk}</p>`);
        if (figIdx < pendingFigures.length && (i + 1) % step === 0) {
          rebuilt.push(buildFigureHtml(pendingFigures[figIdx]));
          figIdx++;
        }
      } else if (chunk.trim()) {
        rebuilt.push(chunk);
      }
    }
    while (figIdx < pendingFigures.length) {
      rebuilt.push(buildFigureHtml(pendingFigures[figIdx++]));
    }
    return sanitizeRichHtml(rebuilt.join("\n"));
  }

  return sanitizeRichHtml(
    `${html}\n${pendingFigures.map(buildFigureHtml).join("\n")}`
  );
}

export function countVietnameseWords(htmlOrText: string): number {
  const plain = stripHtmlAndBase64ToText(htmlOrText);
  if (!plain) return 0;
  return plain.split(/\s+/).filter(Boolean).length;
}

/**
 * Phân tích thông minh kiến trúc phần cứng thực tế của Laptop để cung cấp nhận định chuyên gia sâu sắc.
 */
export function analyzeHardwareIntelligence(laptop: BlogEngineLaptopRow) {
  const cpuLower = (laptop.cpu || "").toLowerCase();
  const gpuLower = (laptop.gpu || "").toLowerCase();
  const ramLower = (laptop.ram || "").toLowerCase();
  const ssdLower = (laptop.ssd || "").toLowerCase();
  const screenLower = (laptop.screen || "").toLowerCase();

  let cpuClass = "Vi xử lý tiết kiệm điện cân bằng hiệu năng và nhiệt độ";
  let cpuWorkloads =
    "Xử lý mượt mà bộ ứng dụng Office 365, phần mềm kế toán MISA, quản trị CRM, làm việc đa nhiệm 20–30 tab Chrome cùng lúc và họp trực tuyến Zoom/Teams liên tục.";
  if (/hx\b|h\b|hs\b/i.test(cpuLower)) {
    cpuClass = "Vi xử lý hiệu năng cao (High-TDP 45W+) đa nhân xung nhịp lớn";
    cpuWorkloads =
      "Biên dịch source code dự án lớn (Docker, Android Studio, VS Code), dựng video Premiere/CapCut PC, xử lý file Excel hàng trăm nghìn dòng công thức phức tạp, AutoCAD/Revit và chiến game nặng mà không nghẽn xung nhịp.";
  } else if (/ultra/i.test(cpuLower)) {
    cpuClass = "Kiến trúc thế hệ mới tích hợp nhân NPU tăng tốc tác vụ AI";
    cpuWorkloads =
      "Tối ưu vượt trội thời lượng pin, tăng tốc các công cụ AI cục bộ, chỉnh sửa ảnh Lightroom/Photoshop, lập trình web full-stack và thuyết trình đa màn hình.";
  } else if (/\bm[1-4]\b/i.test(cpuLower)) {
    cpuClass = "Kiến trúc Apple Silicon Unified Memory hiệu suất/watt đầu bảng";
    cpuWorkloads =
      "Dựng video 4K ProRes mượt ngay cả khi rút sạc, thiết kế UI/UX Figma, Xcode, Lightroom/Photoshop chuẩn màu và vận hành gần như im lặng tuyệt đối.";
  }

  let gpuClass = "Đồ họa tích hợp tối ưu điện năng, mát mẻ và bền bỉ";
  let gpuBenchmark =
    "Đáp ứng mượt thiết kế 2D (Photoshop, Illustrator, Canva, Figma), chỉnh sửa video Full HD ngắn trên CapCut, xuất màn hình rời 4K 60Hz và giải trí nhẹ nhàng với Liên Minh Huyền Thoại, FIFA Online / FC Online, Valorant ở thiết lập hợp lý.";
  if (/4060|4070|4080|4090|5060|5070|5080|3070|3080/i.test(gpuLower)) {
    gpuClass = "Card đồ họa rời hiệu năng cao hỗ trợ Ray Tracing, CUDA & DLSS";
    gpuBenchmark =
      "Chiến mượt hầu hết tựa game AAA hiện nay (Cyberpunk 2077, Black Myth: Wukong, Elden Ring, GTA V, CS2, Valorant 200+ FPS), đồng thời rút ngắn mạnh thời gian render 3D Blender, Lumion, V-Ray, Enscape và dựng phim 4K nhiều lớp màu trên DaVinci Resolve / Premiere Pro.";
  } else if (/3050|3060|4050|2050|2060|1650|1660/i.test(gpuLower)) {
    gpuClass = "Card đồ họa rời tầm trung thực dụng cho Gaming eSports & Kỹ thuật 3D";
    gpuBenchmark =
      "Đạt mức khung hình cao 120–180+ FPS trên các tựa game eSports (Valorant, CS2, LOL, PUBG, Apex Legends), chơi tốt các tựa game AAA ở mức thiết lập Medium–High Full HD và tăng tốc nhân CUDA rõ rệt khi vẽ AutoCAD 3D, SketchUp, SolidWorks, Premiere Pro.";
  } else if (/quadro|rtx\s*a\d+|t1000|t1200|t2000|t500|t600/i.test(gpuLower)) {
    gpuClass = "Card đồ họa Workstation chuyên dụng đạt chứng chỉ ISV kỹ thuật";
    gpuBenchmark =
      "Tối ưu driver chuyên biệt cho SolidWorks, Autodesk Inventor, Revit, AutoCAD, 3ds Max và Siemens NX với độ ổn định khung hình viewport cực cao khi xoay mô hình hàng nghìn chi tiết.";
  }

  let ramAdvice =
    "Dung lượng RAM hiện tại đáp ứng tốt nhu cầu tiêu chuẩn; nếu thường xuyên mở song song máy ảo hoặc file thiết kế nặng, bạn có thể nâng cấp thêm RAM tại shop với chi phí ưu đãi.";
  if (/32gb|64gb/i.test(ramLower)) {
    ramAdvice =
      "Dung lượng RAM lớn 32GB+ dư sức gánh đồng thời Docker, máy ảo, nhiều project IDE, After Effects và hàng chục tab trình duyệt trong 4–5 năm tới mà không cần nâng cấp thêm.";
  } else if (/16gb/i.test(ramLower)) {
    ramAdvice =
      "Mức RAM 16GB là 'điểm ngọt' lý tưởng hiện nay cho cả làm việc chuyên nghiệp lẫn giải trí đa nhiệm; máy vẫn cho phép kiểm tra khe cắm để mở rộng lên 32GB khi khối lượng dự án tăng cao.";
  } else if (/8gb/i.test(ramLower)) {
    ramAdvice =
      "Mức 8GB chạy mượt tác vụ văn phòng và học tập cơ bản; tuy nhiên để kích hoạt băng thông Dual-Channel giúp tăng 15–25% hiệu năng đồ họa và mở thoải mái 30+ tab Chrome, shop khuyến nghị nâng lên 16GB.";
  }

  let screenInsight =
    "Tấm nền chống chói giúp làm việc liên tục dưới ánh đèn văn phòng mà không gây mỏi mắt, độ chi tiết sắc nét khi đọc tài liệu và bảng tính.";
  if (/oled|2k|qhd|2\.5k|2\.8k|3k|4k|retina|100%\s*srgb/i.test(screenLower)) {
    screenInsight =
      "Màn hình độ phân giải/dải màu cao tái tạo sắc độ rực rỡ, độ tương phản sâu, đặc biệt giá trị cho designer chỉnh màu ảnh, biên tập video chuẩn màu in ấn/đăng tải đa nền tảng.";
  } else if (/120hz|144hz|165hz|240hz/i.test(screenLower)) {
    screenInsight =
      "Tần số quét cao giúp mọi chuyển động chuột, cuộn trang tài liệu dài và đặc biệt là các pha lia tâm trong game FPS mượt mà vượt trội so với màn hình 60Hz truyền thống.";
  }

  return {
    cpuClass,
    cpuWorkloads,
    gpuClass,
    gpuBenchmark,
    ramAdvice,
    screenInsight,
    ssdNote: /1tb|2tb/i.test(ssdLower)
      ? "Không gian lưu trữ 1TB+ rộng rãi cho phép cài đặt thoải mái nhiều tựa game lớn, thư viện footage 4K và dữ liệu công việc nhiều năm."
      : "Ổ cứng SSD NVMe tốc độ cao khởi động Windows chỉ trong 5–7 giây, mở phần mềm tức thì và có thể nâng cấp dung lượng dễ dàng khi cần.",
  };
}

/**
 * Gọi chuỗi model Gemini với ngân sách token đầu ra lớn (8192 tokens) để viết bài dài chuyên sâu.
 */
export async function callGeminiJsonWithFallback<T>(
  prompt: string,
  geminiKey: string,
  timeoutMs = 38000
): Promise<T | null> {
  const models = [
    "gemini-2.5-flash",
    "gemini-3-flash-preview",
    "gemini-3.1-flash-lite",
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
              temperature: 0.76,
              maxOutputTokens: 8192,
              responseMimeType: "application/json",
            },
          }),
          signal: AbortSignal.timeout(timeoutMs),
        }
      );

      if (!res.ok) continue;
      const json = await res.json();
      const rawText = json?.candidates?.[0]?.content?.parts?.[0]?.text || "";
      if (!rawText) continue;

      const cleaned = rawText
        .replace(/^```json\s*/i, "")
        .replace(/^```\s*/i, "")
        .replace(/```$/i, "")
        .trim();

      const parsed = JSON.parse(cleaned) as T;
      if (parsed) return parsed;
    } catch {
      // Thử model kế tiếp
    }
  }
  return null;
}

/**
 * Bộ viết bài chuyên sâu nội bộ (Deep Long-Form Tech Editorial — 1.150 đến 1.550+ từ/bài)
 * đảm bảo ngay cả khi không có API key hoặc mạng chập chờn, mỗi góc tiếp cận vẫn tạo ra
 * một bài phân tích dài, có bảng so sánh HTML, trích dẫn chuyên gia, ưu/nhược điểm và FAQ riêng biệt.
 */
export function buildDeepExpertLongFormArticle(params: {
  angleKey:
    | "design-overview"
    | "performance-thermal"
    | "display-battery"
    | "buying-guide-check"
    | "audience-upgrade";
  laptop: BlogEngineLaptopRow;
  competitor?: BlogEngineLaptopRow | null;
  sourceSnippet?: string;
  sourceDomain?: string;
  seedNote?: string;
  brand: BlogEngineBrandInfo;
}): {
  title: string;
  excerpt: string;
  contentHtml: string;
  tags: string;
  metaTitle: string;
  metaDescription: string;
} {
  const { angleKey, laptop, competitor, sourceSnippet, seedNote, brand } = params;
  const hw = analyzeHardwareIntelligence(laptop);
  const priceStr = formatVnd(laptop.price);
  const gpuLabel = laptop.gpu || "Đồ họa tích hợp thế hệ mới";
  const batteryLabel = laptop.battery || "Pin tiêu chuẩn ổn định";
  const weightLabel = laptop.weight || "Gọn gàng linh hoạt";

  const sourceCallout = sourceSnippet
    ? `<blockquote><strong>Tổng hợp góc nhìn thực tế từ cộng đồng công nghệ:</strong> "${truncateSafe(
        sourceSnippet,
        320
      )}" — Khi đối chiếu trực tiếp trên chiếc <strong>${laptop.title}</strong> tại ${
        brand.storeName
      }, đội ngũ kỹ thuật cũng ghi nhận sự tương đồng rõ rệt về độ đầm chắc và hiệu suất vận hành dài hạn.</blockquote>`
    : `<blockquote><strong>Nhận định nhanh từ kỹ thuật viên ${brand.storeName}:</strong> Trong phân khúc giá <strong>${priceStr}</strong>, <strong>${laptop.title}</strong> là một trong số ít mẫu máy giữ được sự cân bằng toàn diện giữa nền tảng <strong>${laptop.cpu}</strong>, bộ nhớ <strong>${laptop.ram} / ${laptop.ssd}</strong> và độ bền linh kiện đã được kiểm chứng thực tế.</blockquote>`;

  const seedSection =
    seedNote && seedNote.trim().length >= 15
      ? `<p><strong>Trọng tâm phân tích theo yêu cầu thực tế:</strong> ${seedNote.trim()}</p>`
      : "";

  const specAndWorkloadTable = competitor
    ? `<table>
  <thead>
    <tr>
      <th>Tiêu chí đối chiếu</th>
      <th>${laptop.title}</th>
      <th>${competitor.title} (Cùng phân khúc tại shop)</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td><strong>Mức giá tham khảo</strong></td>
      <td><strong>${priceStr}</strong></td>
      <td>${formatVnd(competitor.price)}</td>
    </tr>
    <tr>
      <td><strong>Vi xử lý (CPU)</strong></td>
      <td>${laptop.cpu}</td>
      <td>${competitor.cpu}</td>
    </tr>
    <tr>
      <td><strong>RAM &amp; Ổ cứng SSD</strong></td>
      <td>${laptop.ram} • ${laptop.ssd}</td>
      <td>${competitor.ram} • ${competitor.ssd}</td>
    </tr>
    <tr>
      <td><strong>Đồ họa (GPU)</strong></td>
      <td>${gpuLabel}</td>
      <td>${competitor.gpu || "Đồ họa tích hợp"}</td>
    </tr>
    <tr>
      <td><strong>Màn hình &amp; Cơ động</strong></td>
      <td>${laptop.screen} (${weightLabel})</td>
      <td>${competitor.screen} (${competitor.weight || "Tiêu chuẩn"})</td>
    </tr>
  </tbody>
</table>`
    : `<table>
  <thead>
    <tr>
      <th>Nhóm tác vụ thực tế</th>
      <th>Phần cứng đảm nhiệm trên ${laptop.brand} ${laptop.modelCode || ""}</th>
      <th>Đánh giá trải nghiệm thực chiến</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td><strong>Đa nhiệm văn phòng, học tập &amp; Chrome 25+ tab</strong></td>
      <td>${laptop.cpu} + ${laptop.ram}</td>
      <td>Phản hồi tức thì, chuyển tab mượt không giật lag hay phải tải lại trang</td>
    </tr>
    <tr>
      <td><strong>Khởi động máy, sao chép dự án &amp; mở phần mềm</strong></td>
      <td>Ổ cứng ${laptop.ssd}</td>
      <td>Boot Windows trong vài giây, truy xuất dữ liệu lớn nhanh và ổn định</td>
    </tr>
    <tr>
      <td><strong>Đồ họa, dựng video &amp; giải trí Gaming</strong></td>
      <td>${gpuLabel}</td>
      <td>${truncateSafe(hw.gpuBenchmark, 120)}</td>
    </tr>
    <tr>
      <td><strong>Làm việc liên tục &amp; di chuyển hàng ngày</strong></td>
      <td>Màn hình ${laptop.screen} • ${weightLabel} • ${batteryLabel}</td>
      <td>Hiển thị sắc nét, dịu mắt khi nhìn lâu, thuận tiện bỏ balo đi học và đi làm</td>
    </tr>
  </tbody>
</table>`;

  let title = "";
  let excerpt = "";
  let bodyHtml = "";

  if (angleKey === "design-overview") {
    title = `Đánh giá chi tiết ${laptop.title}: Thiết kế, độ hoàn thiện và giá trị thực ở mức ${priceStr}`;
    excerpt = `Bài đánh giá chuyên sâu toàn diện về ${laptop.title} (${laptop.cpu}, ${laptop.ram}, ${laptop.ssd}): từ chất lượng khung vỏ, trải nghiệm sử dụng hàng ngày đến bài toán hiệu năng/giá thành tại ${brand.storeName}.`;
    bodyHtml = `
<h2>1. Định vị phân khúc và sức hút thực sự của ${laptop.title}</h2>
${seedSection}
<p>Khi tìm kiếm một chiếc laptop trong tầm ngân sách khoảng <strong>${priceStr}</strong> thuộc nhóm <strong>${laptop.category.name}</strong>, người dùng tại Việt Nam thường đứng trước hai lựa chọn khó khăn: hoặc mua một mẫu máy mới đập hộp dòng phổ thông bị cắt giảm chất liệu vỏ và khả năng tản nhiệt, hoặc chọn một mẫu máy tuyển chọn nguyên zin có đẳng cấp hoàn thiện cao hơn hẳn. <strong>${laptop.title}</strong> (${laptop.brand} ${laptop.modelCode}) chính là câu trả lời tiêu biểu cho hướng đi thực dụng và thông minh đó.</p>
<p>Ngay từ thông số cốt lõi với bộ vi xử lý <strong>${laptop.cpu}</strong>, bộ nhớ <strong>${laptop.ram}</strong>, ổ cứng <strong>${laptop.ssd}</strong> cùng màn hình <strong>${laptop.screen}</strong>, chiếc máy này không chỉ giải quyết trọn vẹn khối lượng công việc hiện tại mà còn tạo ra biên độ dự phòng an toàn cho 3 đến 5 năm sử dụng tiếp theo. ${laptop.shortSummary || ""}</p>
${sourceCallout}

<h2>2. Ngôn ngữ thiết kế, chất lượng khung vỏ và độ bền bản lề theo thời gian</h2>
<p>Điểm tạo nên sự khác biệt rõ ràng nhất khi bạn cầm trực tiếp <strong>${laptop.title}</strong> trên tay tại cửa hàng chính là độ đầm chắc của bộ khung. Khác với cảm giác ọp ẹp ở phần kê tay thường gặp trên các dòng laptop giá rẻ, phần khung sườn và mặt bàn phím của máy được gia cố cứng cáp, hạn chế tối đa hiện tượng flex (lún phím) khi gõ văn bản tốc độ cao hoặc tì tay làm việc liên tục nhiều giờ liền.</p>
<h3>Cơ cấu bản lề và tính cơ động thực tế (${weightLabel})</h3>
<p>Với trọng lượng thực tế ở mức <strong>${weightLabel}</strong>, máy cân bằng rất khéo giữa tiết diện tản nhiệt bên trong và sự gọn gàng khi bỏ vào balo 15.6 inch tiêu chuẩn. Phần bản lề được tinh chỉnh lực mở đầm tay, giữ màn hình <strong>${laptop.screen}</strong> đứng vững ngay cả khi bạn ngồi làm việc dưới quạt trần mạnh hoặc trên bàn quán cà phê có độ rung nhẹ. Bề mặt vỏ máy cũng rất dễ vệ sinh mồ hôi và dấu vân tay sau mỗi ngày làm việc.</p>
<ul>
  <li><strong>Tình trạng máy tuyển chọn tại ${brand.storeName}:</strong> Đạt chuẩn <strong>${laptop.condition}</strong>, cam kết mainboard nguyên bản chưa qua sửa chữa, ngoại quan được tuyển lọc kỹ từ các cạnh góc đến chân ốc.</li>
  <li><strong>Hệ thống cổng giao tiếp ngoại vi:</strong> ${laptop.ports || "Trang bị đầy đủ các cổng USB-A truyền thống, USB Type-C tốc độ cao, cổng xuất hình HDMI và jack âm thanh 3.5mm"}, giúp kết nối trực tiếp máy chiếu phòng họp, màn hình rời và ổ cứng di động mà không cần mang theo hub chuyển đổi rườm rà.</li>
  <li><strong>Trải nghiệm âm thanh &amp; Webcam hội họp:</strong> Cụm micro thu âm lọc ồn tốt cùng webcam rõ nét phục vụ trọn vẹn các buổi họp Google Meet, Microsoft Teams hay học trực tuyến.</li>
</ul>

<h2>3. Bảng đối chiếu thông số &amp; vị thế trong tầm giá ${priceStr}</h2>
<p>Để nhìn nhận khách quan nhất giá trị đầu tư của <strong>${laptop.title}</strong>, hãy cùng đặt cấu hình thực tế của máy lên bàn cân chi tiết ngay dưới đây:</p>
${specAndWorkloadTable}

<h2>4. Hiệu năng tổng thể trong nhịp sống làm việc &amp; giải trí hàng ngày</h2>
<p>Sức mạnh bên trong của máy được dẫn dắt bởi <strong>${laptop.cpu}</strong> (${hw.cpuClass}). ${hw.cpuWorkloads} Khi kết hợp cùng <strong>${laptop.ram}</strong> và ổ cứng <strong>${laptop.ssd}</strong>, mọi thao tác từ mở máy buổi sáng, bật đồng loạt Zalo PC, trình duyệt hàng chục tab nghiên cứu tài liệu, phần mềm chuyên ngành cho tới xuất file báo cáo đều diễn ra liền mạch.</p>
<p>Về mặt xử lý hình ảnh, <strong>${gpuLabel}</strong> (${hw.gpuClass}) mang lại sự linh hoạt đáng kể: ${hw.gpuBenchmark}</p>

<h2>5. Đánh giá thẳng thắn Ưu điểm &amp; Những điểm cần lưu ý</h2>
<h3>Ưu điểm nổi bật</h3>
<ul>
  <li><strong>Tỷ lệ hiệu năng trên giá thành xuất sắc:</strong> Ở mức <strong>${priceStr}</strong>, rất khó tìm được đối thủ vừa có ${laptop.cpu}, vừa sở hữu ${laptop.ram} / ${laptop.ssd} cùng ngoại hình ${laptop.condition}.</li>
  <li><strong>Độ ổn định phần cứng cao:</strong> Linh kiện tản nhiệt, bo mạch và màn hình ${laptop.screen} hoạt động bền bỉ, ít xuống cấp vặt.</li>
  <li><strong>Dễ dàng bảo trì &amp; nâng cấp:</strong> ${hw.ramAdvice}</li>
</ul>
<h3>Điểm cần cân nhắc</h3>
<ul>
  <li>Vì là dòng máy hiệu quả thực dụng được săn đón nhiều, người mua cần kiểm tra kỹ nguồn gốc, sức khỏe SSD và độ chai pin thực tế — đây cũng là lý do ${brand.storeName} áp dụng quy trình công khai 15 bước test phần cứng trực tiếp cùng khách hàng.</li>
</ul>

<h2>6. Câu hỏi thường gặp (FAQ) trước khi chọn mua ${laptop.title}</h2>
<h3>Máy ở tình trạng ${laptop.condition} có đảm bảo dùng bền 3–4 năm nữa không?</h3>
<p>Hoàn toàn đảm bảo khi máy còn nguyên zin mạch gốc và hệ thống tản nhiệt sạch sẽ. Tại <strong>${brand.storeName}</strong> (${brand.address}), mọi máy trước khi bàn giao đều được đo nhiệt độ full-load, kiểm tra sức khỏe ổ cứng bằng CrystalDiskInfo, bao test đổi trả 7 ngày đầu và bảo hành phần cứng rõ ràng (${laptop.warranty || "từ 1 đến 12 tháng"}).</p>
<h3>Tôi có thể ghé xem trực tiếp và nhờ cài sẵn phần mềm chuyên ngành không?</h3>
<p>Bạn có thể ghé trực tiếp địa chỉ <strong>${brand.address}</strong> hoặc liên hệ Hotline/Zalo <strong>${brand.phone}</strong> để shop giữ máy, sạc đầy pin và cài sẵn bộ phần mềm bạn cần test hoàn toàn miễn phí.</p>`;
  } else if (angleKey === "performance-thermal") {
    title = `Test hiệu năng & tản nhiệt ${laptop.title}: ${laptop.cpu} + ${gpuLabel} mạnh cỡ nào?`;
    excerpt = `Phân tích chuyên sâu kiến trúc ${laptop.cpu}, sức mạnh đồ họa ${gpuLabel}, tốc độ đa nhiệm ${laptop.ram}/${laptop.ssd} và khả năng giữ xung nhiệt độ khi tải nặng trên ${laptop.title}.`;
    bodyHtml = `
<h2>1. Giải mã kiến trúc sức mạnh ${laptop.cpu} trên ${laptop.title}</h2>
${seedSection}
<p>Thông số trên giấy tờ chỉ phản ánh một nửa câu chuyện của một chiếc laptop; nửa còn lại nằm ở cách nhà sản xuất thiết lập giới hạn điện năng (PL1/PL2), hệ thống ống đồng dẫn nhiệt và khả năng duy trì xung nhịp khi máy làm việc liên tục suốt nhiều giờ. Trên <strong>${laptop.title}</strong>, trái tim xử lý là <strong>${laptop.cpu}</strong> — thuộc nhóm <em>${hw.cpuClass}</em>.</p>
<p>${hw.cpuWorkloads} Đặc biệt, trong các bài kiểm tra thực tế khi vừa giải nén file dung lượng lớn vừa chạy trình duyệt nhiều tab và họp trực tuyến, xung nhịp CPU vẫn giữ nhịp độ phản hồi nhanh nhạy, không xảy ra hiện tượng khựng chuột hay trễ khung hình giao diện.</p>
${sourceCallout}

<h2>2. Sức mạnh đồ họa ${gpuLabel}: Từ công việc kỹ thuật đến Gaming giải trí</h2>
<p>Đi cặp cùng vi xử lý trung tâm là <strong>${gpuLabel}</strong> (${hw.gpuClass}). Trong quy trình làm việc hiện đại — nơi hầu hết các trình duyệt, phần mềm dựng video, chỉnh ảnh lẫn CAD 2D/3D đều tận dụng tăng tốc phần cứng GPU (Hardware Acceleration) — sự góp mặt của nền tảng đồ họa này tạo ra khác biệt rất rõ:</p>
<ul>
  <li><strong>Xử lý đồ họa &amp; Sáng tạo nội dung:</strong> ${hw.gpuBenchmark}</li>
  <li><strong>Xuất đa màn hình độ phân giải cao:</strong> Hỗ trợ xuất tín hiệu mượt ra màn hình rời 2K/4K qua cổng HDMI hoặc Type-C/DisplayPort để mở rộng không gian làm việc 2–3 màn hình cùng lúc.</li>
  <li><strong>Độ ổn định khung hình (Frame Pacing):</strong> Kết hợp cùng màn hình <strong>${laptop.screen}</strong>, trải nghiệm thị giác giữ được độ mượt đồng đều cả khi làm việc lẫn giải trí cuối ngày.</li>
</ul>

<h2>3. Bảng đánh giá hiệu năng thực chiến theo từng kịch bản công việc</h2>
<p>Dưới đây là bảng tổng hợp mức độ đáp ứng thực tế của cấu hình <strong>${laptop.cpu} / ${laptop.ram} / ${laptop.ssd} / ${gpuLabel}</strong> mà kỹ thuật viên tại ${brand.storeName} đã tổng kết:</p>
${specAndWorkloadTable}

<h2>4. Tốc độ bộ nhớ ${laptop.ram} và ổ cứng ${laptop.ssd} dưới góc nhìn kỹ thuật</h2>
<h3>Khả năng đa nhiệm &amp; quản lý bộ nhớ RAM</h3>
<p>Trang bị sẵn <strong>${laptop.ram}</strong> giúp Windows và các ứng dụng nặng có không gian bộ nhớ đệm thoải mái, hạn chế việc hệ điều hành phải ghi tràn sang bộ nhớ ảo (Pagefile) trên ổ cứng. ${hw.ramAdvice}</p>
<h3>Băng thông lưu trữ ${laptop.ssd}</h3>
<p>${hw.ssdNote} Khi làm việc với các project gồm hàng chục nghìn file nhỏ (như thư mục <code>node_modules</code> của lập trình viên, thư viện ảnh RAW của nhiếp ảnh gia hay cache Premiere), tốc độ đọc/ghi ngẫu nhiên (Random 4K IOPS) nhanh của chuẩn SSD trên ${laptop.title} giúp tiết kiệm hàng chục phút chờ đợi mỗi ngày.</p>

<h2>5. Hệ thống tản nhiệt, tiếng ồn quạt và độ bền linh kiện khi Stress Test</h2>
<p>Một chiếc máy mạnh đến đâu nhưng bị quá nhiệt (Thermal Throttling) ở 95–100°C dẫn tới tụt xung thì trải nghiệm thực tế vẫn sẽ kém. Khi kiểm định <strong>${laptop.title}</strong> tại <strong>${brand.storeName}</strong>, mỗi chiếc máy đều phải vượt qua bài Stress Test tải nặng đồng thời CPU &amp; GPU:</p>
<ul>
  <li><strong>Ở tác vụ văn phòng, lướt web, xem video 4K:</strong> Máy vận hành mát mẻ, quạt quay êm ái gần như không nghe thấy tiếng gió trong phòng yên tĩnh, khu vực kê cổ tay luôn giữ mức nhiệt dễ chịu.</li>
  <li><strong>Ở tác vụ render, compile code hoặc chơi game liên tục:</strong> Luồng khí nóng được đẩy nhanh ra khe thoát nhiệt, nhiệt độ bề mặt bàn phím được kiểm soát hợp lý để không gây khó chịu ở cụm phím WASD và phím gõ chính.</li>
  <li><strong>Bảo dưỡng chuẩn kỹ thuật:</strong> Toàn bộ máy xuất kho tại ${brand.storeName} đều được kiểm tra keo tản nhiệt và làm sạch bụi khe tản, đảm bảo hiệu suất truyền nhiệt đạt trạng thái tối ưu như thiết kế gốc của hãng ${laptop.brand}.</li>
</ul>

<h2>6. Lời khuyên tối ưu hiệu năng và địa chỉ test máy thực tế</h2>
<p>Để khai thác 100% sức mạnh của <strong>${laptop.title}</strong> ở mức giá <strong>${priceStr}</strong>, bạn nên cập nhật đúng driver chipset/đồ họa chuẩn của ${laptop.brand} và sử dụng chế độ nguồn Balanced/Best Performance khi cắm sạc. Ghé ngay <strong>${brand.address}</strong> (Hotline <strong>${brand.phone}</strong>) để tự tay chạy Cinebench, CrystalDiskMark hoặc mở chính project công việc của bạn lên test trực tiếp trên máy!</p>`;
  } else if (angleKey === "display-battery") {
    title = `Trải nghiệm màn hình ${laptop.screen}, bàn phím & thời lượng pin trên ${laptop.title}`;
    excerpt = `Đánh giá chi tiết trải nghiệm thị giác trên màn hình ${laptop.screen}, cảm giác gõ phím liên tục nhiều giờ, chất lượng touchpad và thời lượng pin ${batteryLabel} của ${laptop.title}.`;
    bodyHtml = `
<h2>1. Vì sao màn hình, bàn phím và pin mới là yếu tố quyết định 80% sự hài lòng?</h2>
${seedSection}
<p>Rất nhiều người mua laptop chỉ dồn 100% sự chú ý vào con số CPU hay RAM mà quên mất rằng: thứ đôi mắt bạn tiếp xúc suốt 8–10 tiếng mỗi ngày là <strong>màn hình</strong>, thứ mười đầu ngón tay chạm vào hàng vạn lần là <strong>bàn phím &amp; touchpad</strong>, và thứ quyết định sự tự do khi rời khỏi bàn làm việc là <strong>viên pin</strong>. Với <strong>${laptop.title}</strong> (tầm giá <strong>${priceStr}</strong>), trải nghiệm tương tác hàng ngày này được ${laptop.brand} đầu tư rất nghiêm túc.</p>
${sourceCallout}

<h2>2. Phân tích chất lượng hiển thị trên màn hình ${laptop.screen}</h2>
<p><strong>${laptop.title}</strong> được trang bị màn hình <strong>${laptop.screen}</strong>. ${hw.screenInsight} Khi đặt máy trong môi trường ánh sáng phức tạp như văn phòng nhiều đèn tuýp hoặc ngồi gần cửa sổ quán cà phê, khả năng xử lý phản xạ ánh sáng của bề mặt màn hình giúp chữ viết, đường kẻ ô Excel và giao diện code giữ được độ tương phản rõ nét.</p>
<h3>Độ sắc nét văn bản, góc nhìn và bảo vệ thị giác</h3>
<ul>
  <li><strong>Độ đồng đều độ sáng &amp; màu sắc:</strong> Qua bước kiểm tra nền đơn sắc (Trắng, Đen, Đỏ, Xanh lá, Xanh dương) trong quy trình 15 bước tại ${brand.storeName}, tấm nền cho độ phủ sáng đồng đều từ tâm ra bốn góc, không bị ám màu bất thường.</li>
  <li><strong>Không gian chia đôi cửa sổ làm việc:</strong> Tỷ lệ hiển thị và mật độ điểm ảnh trên màn hình ${laptop.screen} cho phép chia đôi hai cửa sổ (một bên tài liệu PDF/trình duyệt, một bên Word/Excel hoặc VS Code) ở mức thu phóng chuẩn mà không phải nheo mắt đọc chữ nhỏ.</li>
  <li><strong>Phối hợp mượt cùng ${gpuLabel}:</strong> Xem video 4K HDR, chỉnh sửa hình ảnh sản phẩm hay giải trí sau giờ làm đều có chiều sâu thị giác cuốn hút.</li>
</ul>

<h2>3. Trải nghiệm bàn phím, hành trình gõ và độ chính xác của Touchpad</h2>
<p>Nếu bạn là sinh viên viết khóa luận, biên tập viên nội dung, kế toán nhập liệu hay lập trình viên gõ hàng nghìn dòng lệnh mỗi ngày, bố cục bàn phím trên <strong>${laptop.title}</strong> sẽ mang lại cảm giác làm quen cực nhanh chỉ sau 15 phút đầu tiên:</p>
<ul>
  <li><strong>Hành trình phím &amp; độ nảy (Tactile Feedback):</strong> Phím có điểm khấc phản hồi rõ ràng, lực nhấn vừa phải, không bị nông cứng gây đau đầu ngón tay và cũng không quá mềm nhão gây gõ nhầm ký tự.</li>
  <li><strong>Khoảng cách keycap tiêu chuẩn:</strong> Bề mặt phím được xử lý nhám nhẹ chống trơn trượt khi ra mồ hôi tay, âm thanh gõ đầm và lịch sự khi làm việc trong phòng họp chung.</li>
  <li><strong>Touchpad đa điểm chuẩn Windows/macOS Precision:</strong> Bề mặt bàn rê mịn, nhận diện chính xác toàn bộ thao tác vuốt 3–4 ngón chuyển desktop ảo, thu phóng tài liệu mượt mà ngay cả khi bạn quên mang chuột rời.</li>
</ul>

<h2>4. Bảng tổng hợp thông số tương tác, cơ động &amp; hiệu suất</h2>
${specAndWorkloadTable}

<h2>5. Thời lượng pin thực tế (${batteryLabel}) và tính cơ động (${weightLabel})</h2>
<p>Sự kết hợp giữa viên pin <strong>${batteryLabel}</strong>, nền tảng vi xử lý <strong>${laptop.cpu}</strong> và trọng lượng tổng thể <strong>${weightLabel}</strong> giúp <strong>${laptop.title}</strong> trở thành người bạn đồng hành tin cậy trong các buổi họp khách hàng, lên giảng đường hay đi công tác ngắn ngày.</p>
<h3>Mẹo tối ưu tuổi thọ pin bền bỉ nhiều năm từ kỹ thuật viên ${brand.storeName}</h3>
<ul>
  <li><strong>Sử dụng chế độ giới hạn sạc thông minh (Battery Care / Conservation Mode):</strong> Nếu thường xuyên cắm sạc cố định tại bàn làm việc, hãy giới hạn mức sạc ở 80% bằng phần mềm chính hãng của ${laptop.brand} để giảm chu kỳ lão hóa cell pin.</li>
  <li><strong>Không để pin sập nguồn 0% liên tục:</strong> Cắm sạc khi máy báo còn 15–20% và giữ khe thoáng gió dưới đáy máy thông thoáng để nhiệt độ pin luôn dưới 40°C.</li>
  <li><strong>Sử dụng củ sạc chuẩn công suất:</strong> Đi kèm máy tại ${brand.storeName} luôn là bộ sạc đảm bảo dòng điện ổn định, bảo vệ IC nguồn và mạch sạc trên mainboard.</li>
</ul>

<h2>6. Trải nghiệm thực tế màn hình &amp; bàn phím trước khi quyết định</h2>
<p>Cảm giác nhìn màn hình và gõ phím là thứ không bài viết nào thay thế được 5 phút trải nghiệm tận tay. Mời bạn ghé trực tiếp <strong>${brand.storeName}</strong> tại <strong>${brand.address}</strong> (Hotline/Zalo: <strong>${brand.phone}</strong>) để tự tay gõ thử bàn phím, kiểm tra màn hình ${laptop.screen} và nhận tư vấn tận tâm nhất!</p>`;
  } else if (angleKey === "buying-guide-check") {
    title = `Kinh nghiệm chọn mua ${laptop.title} nguyên zin & Checklist 15 bước kiểm tra thực tế`;
    excerpt = `Hướng dẫn chi tiết từ A–Z cách tự kiểm tra ngoại hình, màn hình ${laptop.screen}, ổ cứng ${laptop.ssd}, pin, tản nhiệt và mainboard nguyên zin khi mua ${laptop.title} ở tầm giá ${priceStr}.`;
    bodyHtml = `
<h2>1. Bài toán mua ${laptop.title} cũ/likenew ở mức giá ${priceStr}: Lợi ích lớn nhưng cần kiểm tra đúng cách</h2>
${seedSection}
<p>Lựa chọn một chiếc laptop tuyển chọn như <strong>${laptop.title}</strong> (${laptop.cpu} / ${laptop.ram} / ${laptop.ssd} / ${gpuLabel}) ở mức giá <strong>${priceStr}</strong> giúp người mua tiết kiệm từ 30% đến gần 50% chi phí so với lúc máy mới ra mắt mà vẫn sở hữu trọn vẹn hiệu năng mạnh mẽ của phân khúc <strong>${laptop.category.name}</strong>. Tuy nhiên, để khoản đầu tư này thực sự an tâm tuyệt đối, người mua cần nắm rõ bộ quy tắc kiểm định phần cứng minh bạch thay vì chỉ nhìn lướt qua vẻ bóng bẩy bên ngoài.</p>
${sourceCallout}

<h2>2. Bước 1 – Kiểm tra ngoại quan, kết cấu khung vỏ, ốc đáy và bản lề</h2>
<p>Ấn tượng đầu tiên luôn bắt đầu từ sự liền lạc cơ khí của toàn bộ thân máy:</p>
<ul>
  <li><strong>Quan sát 4 góc cạnh &amp; viền màn hình:</strong> Kiểm tra kỹ xem khung máy có vết cấn móp sâu do rơi rớt hay không. Những vết xước lông mèo cực nhẹ theo thời gian là bình thường trên máy đã qua sử dụng, nhưng khung vỏ phải phẳng phiu, các mép ghép khít đều.</li>
  <li><strong>Độ đầm của bản lề:</strong> Đóng mở màn hình từ từ ở các góc 45°, 90° và 135°. Bản lề chuẩn của ${laptop.brand} phải chuyển động mượt, không phát tiếng kêu lạch cạch và không làm hở viền nhựa quanh màn hình.</li>
  <li><strong>Kiểm tra toàn bộ cổng kết nối:</strong> Cắm thử USB chuột, ổ cứng ngoài vào từng cổng USB-A, Type-C, cổng sạc, HDMI và jack tai nghe để chắc chắn không cổng nào bị lỏng chân tiếp xúc.</li>
</ul>

<h2>3. Bước 2 – Quy trình soi màn hình ${laptop.screen}, bàn phím, loa và cụm camera</h2>
<p>Màn hình là linh kiện có giá trị cao nhất nhì trên laptop, đặc biệt với thông số <strong>${laptop.screen}</strong> trên ${laptop.title}:</p>
<ol>
  <li><strong>Test điểm chết &amp; đốm sáng (Dead Pixel / White Spot):</strong> Mở toàn màn hình lần lượt 5 màu đơn sắc (Đen, Trắng, Đỏ, Xanh lá, Xanh dương). Trên nền trắng và xám nhạt, quan sát xem có đốm phản quang hay vết bầm tì đè không; trên nền đen, kiểm tra mức độ hở sáng viền có nằm trong ngưỡng tiêu chuẩn IPS hay không.</li>
  <li><strong>Test 100% phím bấm &amp; tổ hợp phím chức năng:</strong> Mở công cụ Keyboard Tester để gõ từng phím từ F1–F12, cụm điều hướng, phím cách, Enter và đèn nền bàn phím (nếu có).</li>
  <li><strong>Kiểm tra loa đôi, micro &amp; webcam:</strong> Mở một bản nhạc có âm trầm lớn ở mức âm lượng 80–100% để chắc chắn màng loa không bị rè, đồng thời thu thử một đoạn ghi âm ngắn qua micro tích hợp.</li>
</ol>

<h2>4. Bước 3 – Đối chiếu chuẩn cấu hình ${laptop.cpu}, sức khỏe SSD ${laptop.ssd} &amp; độ chai Pin</h2>
<p>Trước khi chốt máy, bạn hãy đối chiếu thông số phần cứng thực tế trong hệ thống với bảng tiêu chuẩn sau:</p>
${specAndWorkloadTable}
<ul>
  <li><strong>Xác thực CPU &amp; GPU bằng CPU-Z / Task Manager:</strong> Kiểm tra đúng tên mã <strong>${laptop.cpu}</strong>, dung lượng <strong>${laptop.ram}</strong> (xem đang chạy Single hay Dual Channel) và card đồ họa <strong>${gpuLabel}</strong>.</li>
  <li><strong>Đọc thông số S.M.A.R.T của ổ cứng ${laptop.ssd} bằng CrystalDiskInfo:</strong> Đảm bảo trạng thái sức khỏe (Health Status) đạt mức <em>Good (Xanh)</em>, tốc độ đọc ghi tuần tự ổn định và không có bad sector.</li>
  <li><strong>Kiểm tra dung lượng pin thực tế (Design Capacity vs Full Charge Capacity):</strong> Sử dụng lệnh <code>powercfg /batteryreport</code> hoặc HWiNFO để biết chính xác phần trăm dung lượng còn lại của viên pin <strong>${batteryLabel}</strong> cũng như khả năng sạc/xả ổn định khi rút nguồn.</li>
</ul>

<h2>5. Bước 4 – Bài kiểm tra quyết định: Stress Test nhiệt độ &amp; Cam kết Mainboard nguyên zin</h2>
<p>Nhiều lỗi ẩn trên laptop cũ (như tụt xung đột ngột, sập nguồn khi GPU ăn điện cao, quạt tản nhiệt khô trục) chỉ lộ diện khi máy chạy tải nặng liên tục 10–15 phút. Tại <strong>${brand.storeName}</strong>, kỹ thuật viên luôn hỗ trợ chạy trực tiếp FurMark / Cinebench ngay trước mặt khách để theo dõi biểu đồ nhiệt độ và xung nhịp minh bạch 100%.</p>

<h2>6. Chính sách bảo vệ người mua toàn diện tại ${brand.storeName}</h2>
<p>Thay vì phải tự mình lo lắng từng rủi ro kỹ thuật, khi chọn mua <strong>${laptop.title}</strong> (${laptop.condition}) tại <strong>${brand.storeName}</strong> — <strong>${brand.address}</strong>, bạn nhận được cam kết rõ ràng bằng văn bản:</p>
<ul>
  <li><strong>Quy trình kiểm định 15 bước nghiêm ngặt</strong> trước khi nhập kho và test lại 1-1 cùng khách trước khi xuất máy.</li>
  <li><strong>Bao test 7 ngày đổi trả linh hoạt</strong> nếu phát sinh bất kỳ lỗi phần cứng nào từ nhà sản xuất, kèm gói bảo hành uy tín ${laptop.warranty || "từ 1 đến 12 tháng"}.</li>
  <li>Liên hệ ngay Hotline/Zalo <strong>${brand.phone}</strong> để đặt lịch xem máy hoặc nhận video quay test thực tế từng góc máy gửi tận nơi nếu bạn ở xa!</li>
</ul>`;
  } else {
    title = `${laptop.title} phù hợp với ai? Lộ trình nâng cấp ${laptop.ram} & ${laptop.ssd} tối ưu nhất`;
    excerpt = `Phân tích chi tiết chân dung người dùng phù hợp nhất với ${laptop.title} (sinh viên, dân văn phòng, lập trình viên, designer) kèm bài toán nâng cấp RAM/SSD tiết kiệm chi phí tại ${brand.storeName}.`;
    bodyHtml = `
<h2>1. Chọn đúng laptop theo nghề nghiệp: Đừng mua thừa cấu hình nhưng cũng đừng chọn thiếu</h2>
${seedSection}
<p>Sai lầm tốn kém nhất khi đi mua laptop là chạy theo những lời quảng cáo chung chung mà không gắn cấu hình máy vào đúng phần mềm mình mở mỗi ngày. Một chiếc máy quá nặng nề sẽ khiến người hay di chuyển mệt mỏi, trong khi một chiếc máy thiếu RAM hoặc CPU yếu lại làm gián đoạn mạch tư duy công việc. Vậy với mức giá <strong>${priceStr}</strong> cùng tổ hợp <strong>${laptop.cpu} / ${laptop.ram} / ${laptop.ssd} / ${gpuLabel}</strong>, <strong>${laptop.title}</strong> sinh ra để phục vụ tốt nhất cho những nhóm người dùng nào?</p>
${sourceCallout}

<h2>2. Chân dung 4 nhóm người dùng khai thác tối đa giá trị của ${laptop.title}</h2>
<h3>Nhóm 1: Sinh viên đại học các khối Kinh tế, CNTT, Kỹ thuật &amp; Truyền thông</h3>
<p>Một chiếc laptop đồng hành suốt 4 năm đại học cần hội tụ đủ 3 yếu tố: bền bỉ để mang lên giảng đường – thư viện mỗi ngày (${weightLabel}), cấu hình đủ khỏe để làm đồ án chuyên ngành và mức chi phí hợp lý <strong>${priceStr}</strong>. Với <strong>${laptop.cpu}</strong> và <strong>${laptop.ram}</strong>, sinh viên có thể học lập trình C++/Java/Python/Web, chạy SQL Server, phân tích dữ liệu SPSS/PowerBI, làm slide thuyết trình Canva và biên tập video bài tập nhóm mượt mà.</p>

<h3>Nhóm 2: Nhân viên văn phòng chuyên nghiệp, Kế toán, Tài chính &amp; Kinh doanh</h3>
<p>Khác với tác vụ gõ Word đơn giản, công việc văn phòng hiện đại đòi hỏi mở cùng lúc file Excel nặng nhiều công thức VLOOKUP/PivotTable, phần mềm kế toán, Zalo PC chuyển hàng trăm MB chứng từ mỗi ngày và trình duyệt 25–35 tab. ${hw.cpuWorkloads} Màn hình <strong>${laptop.screen}</strong> giúp làm việc với con số cả ngày vẫn dịu mắt.</p>

<h3>Nhóm 3: Lập trình viên, Kỹ sư &amp; Người làm nội dung số (Content Creator)</h3>
<p>Nhờ nền tảng <strong>${gpuLabel}</strong> (${hw.gpuClass}) phối hợp với ổ cứng tốc độ cao <strong>${laptop.ssd}</strong>, các tác vụ thiết kế banner Photoshop/Illustrator, dựng clip Marketing ngắn, vẽ bản vẽ kỹ thuật hay chạy môi trường dev cục bộ đều được xử lý gọn gàng. ${hw.gpuBenchmark}</p>

<h3>Nhóm 4: Ai KHÔNG nên chọn mẫu máy này?</h3>
<p>Sự tư vấn trung thực luôn giúp khách hàng hài lòng lâu dài: Nếu công việc chính của bạn là dựng phim điện ảnh 8K chuyên sâu hàng trăm GB mỗi dự án hoặc render kiến trúc 3D phức tạp 24/7 như máy trạm để bàn, bạn nên tham khảo các dòng Workstation cao cấp hơn tại ${brand.storeName} để tối ưu thời gian xuất file.</p>

<h2>3. Bảng so sánh cấu hình &amp; gợi ý lựa chọn trong cùng tầm giá</h2>
${specAndWorkloadTable}

<h2>4. Tư vấn lộ trình nâng cấp RAM &amp; SSD thông minh, không lãng phí</h2>
<p>Một ưu điểm rất lớn khi mua laptop tại cửa hàng chuyên sâu như <strong>${brand.storeName}</strong> là bạn có thể tùy biến cấu hình ngay tại thời điểm mua hoặc nâng cấp dễ dàng sau 1–2 năm sử dụng:</p>
<ul>
  <li><strong>Chiến lược nâng cấp RAM (Hiện tại: ${laptop.ram}):</strong> ${hw.ramAdvice}</li>
  <li><strong>Chiến lược mở rộng SSD (Hiện tại: ${laptop.ssd}):</strong> ${hw.ssdNote} Khi nâng cấp tại shop, kỹ thuật viên hỗ trợ clone nguyên bản Windows bản quyền và toàn bộ dữ liệu cũ sang ổ mới miễn phí 100% công lắp đặt.</li>
  <li><strong>Tối ưu phần mềm đi kèm:</strong> Cài đặt Windows sạch không bloatware rác, tinh chỉnh driver chuẩn hãng ${laptop.brand} giúp máy nhẹ hơn tới 20% mức tiêu thụ RAM nền.</li>
</ul>

<h2>5. Hỗ trợ Thu cũ đổi mới &amp; Đặt lịch trải nghiệm thực tế tại ${brand.storeName}</h2>
<p>Nếu bạn đang sử dụng một chiếc laptop đời cũ chạy chậm và muốn lên đời <strong>${laptop.title}</strong> (${laptop.condition} — <strong>${priceStr}</strong>), chương trình <strong>Thu Cũ Đổi Mới</strong> trên website của ${brand.storeName} cho phép bạn nhập chi tiết cấu hình máy cũ (CPU, card màn hình, pin, sạc, màn hình, fullbox) để biết ngay mức bù trừ cực kỳ tiết kiệm.</p>
<p>Ghé ngay <strong>${brand.address}</strong> hoặc gọi/nhắn Zalo <strong>${brand.phone}</strong> để được đội ngũ kỹ thuật tư vấn đúng máy, đúng nhu cầu và đúng ngân sách của bạn!</p>`;
  }

  const cleanHtml = sanitizeRichHtml(bodyHtml);
  return {
    title: truncateSafe(title, 180),
    excerpt: truncateSafe(excerpt, 220),
    contentHtml: cleanHtml,
    tags: `${laptop.brand}, ${laptop.modelCode || laptop.category.name}, ${laptop.category.name}, đánh giá laptop, ${brand.storeName}`,
    metaTitle: truncateSafe(`${title} | ${brand.storeName}`, 65),
    metaDescription: truncateSafe(excerpt, 155),
  };
}

import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAdminSession } from "@/lib/auth";

const VIETNAMESE_NAMES = [
  "Nguyễn Minh Tuấn",
  "Trần Thảo Vy",
  "Lê Hoàng Nam",
  "Phạm Ngọc Ánh",
  "Huỳnh Quốc Bảo",
  "Võ Kim Ngân",
  "Đặng Gia Huy",
  "Bùi Khánh Linh",
  "Đỗ Hữu Nghĩa",
  "Ngô Phương Thảo",
  "Phan Thanh Tùng",
  "Vũ Hải Đăng",
  "Dương Hoàng Yến",
  "Trịnh Quang Khải",
  "Lý Minh Khôi",
  "Đinh Thùy Trang",
  "Mai Anh Khoa",
  "Hoàng Gia Bảo",
  "Nguyễn Tấn Phát",
  "Lê Ngọc Hân",
  "Trần Đức Mạnh",
  "Phạm Hoàng Long",
  "Võ Thanh Trúc",
  "Huỳnh Nhật Minh",
  "Đặng Quỳnh Như",
  "Bùi Văn Hùng",
  "Nguyễn Thùy Dương",
  "Lê Trung Kiên",
  "Trần Bảo Châu",
  "Phạm Minh Quân",
  "Nguyễn Hữu Phước",
  "Vũ Ngọc Mai",
  "Trương Gia Thịnh",
  "Lâm Tuấn Kiệt",
  "Hồ Mỹ Duyên",
  "Phan Anh Thư",
  "Đoàn Nhật Hào",
  "Tạ Hoàng Minh",
  "Chu Minh Đức",
  "Kiều Thanh Tâm",
];

function pickRandom<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function shuffleArray<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function shortCpuLabel(cpu: string): string {
  return cpu.split("(")[0].trim().slice(0, 28) || "CPU";
}

function buildNaturalReviewPool(
  laptop: {
    title: string;
    brand: string;
    cpu: string;
    ram: string;
    gpu: string;
    screen: string;
    condition: string;
    price: number;
  },
  shortArea: string
): Array<{ rating: number; comment: string }> {
  const cpuShort = shortCpuLabel(laptop.cpu);
  const ramShort = (laptop.ram.match(/\d+\s*GB/i)?.[0] || "16GB").replace(/\s+/g, "");
  const isGaming = /(rtx|gtx|radeon\s*rx)/i.test(laptop.gpu);
  const isApple = /apple|macbook/i.test(`${laptop.brand} ${laptop.title}`);

  const generalOpeners = [
    `Mới ghé shop bên ${shortArea} lấy con ${laptop.brand} này hồi tuần trước.`,
    `Đặt ship COD về tỉnh, mở hộp đồng kiểm đúng cấu hình ${cpuShort} / ${ramShort}.`,
    `Lần đầu mua máy tuyển chọn ở shop mà ưng ý ngoài mong đợi luôn.`,
    `Tìm hiểu mấy chỗ rồi chốt qua shop test trực tiếp tại chỗ.`,
    `Mua cho em đi học đại học, nhân viên tư vấn khá có tâm không chèo kéo.`,
    `Nhận máy xong xài thử vài ngày mới lên đánh giá cho khách quan.`,
  ];

  const performanceLines = isGaming
    ? [
        `Test game với đồ họa chạy ${laptop.gpu.split("(")[0].trim()} khá mượt, quạt tản nhiệt êm chứ không bị hú to.`,
        `Render video ngắn với chơi Valorant/CS2 khung hình ổn định, máy mát hơn mình nghĩ.`,
        `Màn hình nhìn rất đã mắt, chiến game buổi tối màu sắc nét và không bị hở sáng.`,
      ]
    : isApple
    ? [
        `Pin xài văn phòng cả buổi vẫn còn dư nhiều, gập mở 1 tay chắc chắn, trackpad mượt.`,
        `Máy ngoại hình keng thật sự, màn hình Retina trong veo làm ảnh nhẹ rất sướng.`,
        `Chạy hàng chục tab Chrome với Photoshop nhẹ nhàng, máy mát rượi không nghe tiếng quạt.`,
      ]
    : [
        `Chạy ${cpuShort} với ${ramShort} mở nhiều tab trình duyệt, Excel nặng vẫn mượt mà.`,
        `Bàn phím gõ rất êm tay, phù hợp dân code và văn phòng làm việc lâu.`,
        `Máy nhẹ gọn bỏ balo mang đi làm hằng ngày tiện, màn hình chống chói nhìn lâu không mỏi mắt.`,
      ];

  const closingLines = [
    `Shop cài sẵn đầy đủ phần mềm văn phòng với dán tem bảo hành 12 tháng rõ ràng.`,
    `Đúng chuẩn ${laptop.condition || "Like New"}, không cấn móp gì. Có bao test 7 ngày nên rất yên tâm.`,
    `Tặng kèm balo và chuột không dây đầy đủ, điểm 10 cho cách phục vụ nhiệt tình.`,
    `Sẽ giới thiệu bạn bè cùng lớp khi cần mua laptop tầm giá này.`,
    `Trừ nhẹ 1 điểm nhỏ là hôm mình tới hơi đông khách phải đợi 10 phút, còn lại máy cực kỳ ok.`,
  ];

  const comments: Array<{ rating: number; comment: string }> = [];
  const openers = shuffleArray(generalOpeners);
  const perfs = shuffleArray(performanceLines);
  const closings = shuffleArray(closingLines);

  for (let i = 0; i < 3; i++) {
    const useFourStar = i === 2 && Math.random() < 0.35;
    const rating = useFourStar ? 4 : 5;
    const closeText = useFourStar ? closings[4] || closings[i] : closings[i % 4];
    comments.push({
      rating,
      comment: `${openers[i]} ${perfs[i]} ${closeText}`.trim(),
    });
  }

  return comments;
}

function generateRandomPastDate(
  minDate: Date,
  maxDate: Date,
  usedDayOffsets: Set<number>
): Date {
  const nowMs = maxDate.getTime();
  const minMs = Math.max(minDate.getTime(), nowMs - 140 * 24 * 60 * 60 * 1000);
  const spanDays = Math.max(12, Math.floor((nowMs - minMs) / (24 * 60 * 60 * 1000)));

  let dayOffset = Math.floor(Math.random() * spanDays) + 1;
  let guard = 0;
  while (usedDayOffsets.has(dayOffset) && guard < 25) {
    dayOffset = Math.floor(Math.random() * spanDays) + 1;
    guard++;
  }
  usedDayOffsets.add(dayOffset);

  const d = new Date(nowMs - dayOffset * 24 * 60 * 60 * 1000);
  const hour = 9 + Math.floor(Math.random() * 12); // 09:00 - 20:59
  const minute = Math.floor(Math.random() * 60);
  d.setHours(hour, minute, Math.floor(Math.random() * 60), 0);
  return d;
}

export async function POST() {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const [laptops, setting] = await Promise.all([
    prisma.laptopPost.findMany({
      where: { status: { not: "HIDDEN" } },
      select: {
        id: true,
        title: true,
        brand: true,
        cpu: true,
        ram: true,
        gpu: true,
        screen: true,
        condition: true,
        price: true,
        createdAt: true,
        _count: { select: { reviews: true } },
      },
    }),
    prisma.siteSetting.findUnique({
      where: { id: "default" },
      select: { shortArea: true, address: true, storeName: true },
    }),
  ]);
  const shortArea =
    setting?.shortArea?.trim() ||
    setting?.address?.split(",").pop()?.trim() ||
    setting?.storeName ||
    "cửa hàng";

  const targets = laptops.filter((l) => l._count.reviews === 0);
  if (targets.length === 0) {
    return NextResponse.json({
      ok: true,
      seededLaptops: 0,
      createdReviews: 0,
      message: "Tất cả máy hiện có đều đã có đánh giá.",
    });
  }

  const now = new Date();
  let createdReviews = 0;

  for (const laptop of targets) {
    const pickedNames = shuffleArray(VIETNAMESE_NAMES).slice(0, 3);
    const naturalReviews = buildNaturalReviewPool(laptop, shortArea);
    const usedDays = new Set<number>();

    for (let i = 0; i < 3; i++) {
      const reviewerName = pickedNames[i] || pickRandom(VIETNAMESE_NAMES);
      const { rating, comment } = naturalReviews[i];
      const createdAt = generateRandomPastDate(laptop.createdAt, now, usedDays);

      await prisma.laptopReview.create({
        data: {
          laptopId: laptop.id,
          reviewerName,
          rating,
          comment,
          photoUrls: "[]",
          source: "AI_SEED",
          isVerified: true,
          isApproved: true,
          createdAt,
        },
      });
      createdReviews++;
    }
  }

  return NextResponse.json({
    ok: true,
    seededLaptops: targets.length,
    createdReviews,
    message: `Đã tạo ${createdReviews} đánh giá tự nhiên cho ${targets.length} máy chưa có đánh giá.`,
  });
}

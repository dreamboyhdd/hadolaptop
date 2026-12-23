export interface EmailTemplateData {
  id?: string;
  key: string;
  name: string;
  subject: string;
  body: string;
  isDefault?: boolean;
}

export const EMAIL_TEMPLATE_PLACEHOLDERS = [
  { token: "{{customerName}}", label: "Tên khách" },
  { token: "{{productTitle}}", label: "Tên sản phẩm" },
  { token: "{{quotedPrice}}", label: "Giá báo ưu đãi" },
  { token: "{{storeName}}", label: "Tên shop" },
  { token: "{{phone}}", label: "Hotline / Zalo" },
] as const;

export const DEFAULT_EMAIL_TEMPLATES: EmailTemplateData[] = [
  {
    key: "PRICE_DROP",
    name: "Báo giá ưu đãi / Giảm giá",
    subject: "[Hado Laptop] Báo giá ưu đãi giảm giá: {{productTitle}}",
    body: `Cảm ơn {{customerName}} đã đăng ký nhận thông báo giảm giá cho mẫu {{productTitle}}.
Hiện tại shop đang có mức giá ưu đãi đặc biệt cho mẫu máy này.

Máy đã được kiểm tra kỹ nguyên zin, bao test 7 ngày và bảo hành phần cứng đầy đủ. Bạn có thể xem chi tiết máy hoặc nhắn Zalo {{phone}} cho shop để giữ máy nhé!`,
    isDefault: true,
  },
  {
    key: "BACK_IN_STOCK",
    name: "Thông báo máy đã về kho",
    subject: "[Hado Laptop] Thông báo có hàng: {{productTitle}}",
    body: `Cảm ơn {{customerName}} đã quan tâm mẫu {{productTitle}}.
Hiện tại shop vừa về thêm máy đúng nhu cầu của bạn, ngoại hình đẹp, đã test kỹ đầy đủ.

Bạn có thể bấm nút bên dưới để xem chi tiết cấu hình hoặc nhắn Zalo {{phone}} để đặt lịch xem máy trực tiếp!`,
    isDefault: true,
  },
  {
    key: "NEW_LAPTOP",
    name: "Thông báo máy mới về kho",
    subject: "[Hado Laptop] Mới về kho: {{productTitle}}",
    body: `Xin chào {{customerName}},
{{storeName}} vừa cập bến loạt máy mới tuyển chọn nguyên zin, ngoại hình đẹp keng: {{productTitle}}.

Máy đã vượt qua quy trình test 15 bước, bao test 7 ngày và bảo hành phần cứng đầy đủ. Nhắn Zalo {{phone}} hoặc bấm nút bên dưới để xem chi tiết ngay nhé!`,
    isDefault: true,
  },
  {
    key: "FLASH_SALE",
    name: "Thông báo Flash Sale / Giảm giá mới",
    subject: "[Hado Laptop] 🔥 Flash Sale giá sốc: {{productTitle}}",
    body: `Xin chào {{customerName}},
Chương trình Flash Sale / Giảm giá mới tại {{storeName}} vừa chính thức bắt đầu!

Mẫu {{productTitle}} đang được giảm giá cực sâu với số lượng có hạn. Bấm nút bên dưới để xem giá ưu đãi mới nhất hoặc nhắn Zalo {{phone}} để giữ suất ngay!`,
    isDefault: true,
  },
];

export function renderEmailTemplateText(
  text: string,
  vars: {
    customerName?: string;
    productTitle?: string;
    quotedPrice?: string;
    storeName?: string;
    phone?: string;
  }
): string {
  return text
    .replace(/\{\{customerName\}\}/g, vars.customerName?.trim() || "bạn")
    .replace(/\{\{productTitle\}\}/g, vars.productTitle?.trim() || "Laptop Gaming")
    .replace(/\{\{quotedPrice\}\}/g, vars.quotedPrice?.trim() || "Liên hệ")
    .replace(/\{\{storeName\}\}/g, vars.storeName?.trim() || "Hado Laptop Gaming")
    .replace(/\{\{phone\}\}/g, vars.phone?.trim() || "0817762211");
}

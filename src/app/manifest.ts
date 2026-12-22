import type { MetadataRoute } from "next";
import { getStoreShellData } from "@/lib/store-data";
import { DEFAULT_SLOT_IMAGE_MAP } from "@/lib/default-media";

export const dynamic = "force-dynamic";

export default async function manifest(): Promise<MetadataRoute.Manifest> {
  const { setting, slotMap } = await getStoreShellData().catch(() => ({
    setting: {
      storeName: "Hado Laptop Gaming",
      tagline: "Máy Chất, Giá Mềm, Chiến Game Êm",
      footerDescription: "Chuyên laptop văn phòng, kỹ thuật, gaming & đồ họa tuyển chọn nguyên zin.",
    },
    slotMap: new Map<string, { imageUrl?: string | null }>(),
  }));

  const iconUrl =
    slotMap.get("store_favicon")?.imageUrl || DEFAULT_SLOT_IMAGE_MAP.store_favicon;

  return {
    name: setting.storeName,
    short_name: setting.storeName,
    description: setting.tagline || setting.footerDescription,
    start_url: "/",
    display: "standalone",
    background_color: "#09111e",
    theme_color: "#0ea5e9",
    icons: [
      {
        src: iconUrl,
        sizes: "192x192",
        type: "image/png",
      },
      {
        src: iconUrl,
        sizes: "512x512",
        type: "image/png",
      },
    ],
  };
}

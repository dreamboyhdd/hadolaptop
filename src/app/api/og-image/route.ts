import { NextRequest, NextResponse } from "next/server";
import path from "path";
import { promises as fs } from "fs";
import sharp from "sharp";

export const dynamic = "force-dynamic";

const OG_WIDTH = 1200;
const OG_HEIGHT = 630;
const PUBLIC_DIR = path.resolve(process.cwd(), "public");

async function loadImageBuffer(src: string): Promise<Buffer | null> {
  const clean = src.split("?")[0].split("#")[0].trim();

  if (clean.startsWith("/")) {
    const resolved = path.resolve(PUBLIC_DIR, clean.replace(/^\/+/, ""));
    if (!resolved.startsWith(PUBLIC_DIR)) return null;
    try {
      return await fs.readFile(resolved);
    } catch {
      return null;
    }
  }

  if (/^https?:\/\//i.test(clean)) {
    try {
      const parsed = new URL(clean);
      if (
        parsed.hostname === "localhost" ||
        parsed.hostname === "127.0.0.1" ||
        parsed.hostname.startsWith("192.168.") ||
        parsed.hostname.startsWith("10.")
      ) {
        return null;
      }
      const res = await fetch(clean, { signal: AbortSignal.timeout(5000) });
      if (!res.ok) return null;
      const arr = await res.arrayBuffer();
      return Buffer.from(arr);
    } catch {
      return null;
    }
  }

  return null;
}

export async function GET(req: NextRequest) {
  const src = req.nextUrl.searchParams.get("src")?.trim() || "/defaults/og-image.png";

  let inputBuffer = await loadImageBuffer(src);
  if (!inputBuffer) {
    inputBuffer = await loadImageBuffer("/defaults/og-image.png");
  }
  if (!inputBuffer) {
    return new NextResponse("Image not found", { status: 404 });
  }

  try {
    const jpegBuffer = await sharp(inputBuffer)
      .resize(OG_WIDTH, OG_HEIGHT, {
        fit: "contain",
        background: { r: 10, g: 22, b: 41, alpha: 1 },
      })
      .jpeg({ quality: 86, mozjpeg: true })
      .toBuffer();

    return new NextResponse(new Uint8Array(jpegBuffer), {
      status: 200,
      headers: {
        "Content-Type": "image/jpeg",
        "Cache-Control": "public, max-age=86400, s-maxage=86400",
      },
    });
  } catch {
    return new NextResponse("Failed to process image", { status: 500 });
  }
}

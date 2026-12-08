export function getShortCpu(cpu: string): string {
  const clean = cpu.split("(")[0].trim();
  return clean
    .replace(/^Intel\s+/i, "")
    .replace(/^Core\s+/i, "")
    .replace(/^AMD\s+/i, "")
    .replace(/Ryzen\s+/i, "R")
    .replace(/\s+CPU$/i, "")
    .slice(0, 15);
}

export function getShortScreen(screen?: string): string {
  if (!screen) return '14" FHD';
  const sizeMatch = screen.match(/(\d+(?:\.\d+)?)\s*(?:inch|")/i);
  const resTag = /OLED/i.test(screen)
    ? "OLED"
    : /4K|UHD/i.test(screen)
    ? "4K"
    : /2\.?5K|2\.?8K|2K|WQHD|QHD/i.test(screen)
    ? "2K"
    : /Retina/i.test(screen)
    ? "Retina"
    : "FHD";
  const hzMatch = screen.match(/(\d{2,3})\s*Hz/i);
  if (sizeMatch) {
    return `${sizeMatch[1]}" ${resTag}${hzMatch && Number(hzMatch[1]) >= 90 ? ` ${hzMatch[1]}Hz` : ""}`;
  }
  return resTag;
}

export function getShortGpu(gpu?: string): string {
  if (!gpu || !gpu.trim()) return "Onboard";
  const rtxMatch = gpu.match(/((?:RTX|GTX)\s*\d{3,4}(?:\s*(?:Ti|Super))?)/i);
  if (rtxMatch) return rtxMatch[1].replace(/\s+/g, " ").toUpperCase();
  const rxMatch = gpu.match(/(RX\s*\d{3,4}[A-Z]*)/i);
  if (rxMatch) return rxMatch[1].toUpperCase();
  const quadroMatch = gpu.match(/(Quadro\s*[A-Z]?\d+|RTX\s*A\d+)/i);
  if (quadroMatch) return quadroMatch[1];
  if (/Iris\s*Xe/i.test(gpu)) return "Iris Xe";
  if (/Radeon/i.test(gpu)) return "Radeon";
  if (/Arc/i.test(gpu)) return "Intel Arc";
  if (/UHD/i.test(gpu)) return "Intel UHD";
  if (/Apple|M\d/i.test(gpu)) return "Apple GPU";
  return gpu.split("(")[0].trim().slice(0, 12);
}

export function getShortRam(ram: string): string {
  const m = ram.match(/(\d+\s*GB)/i);
  return m ? m[1].replace(/\s+/g, "") : ram.split(" ")[0];
}

export function getShortSsd(ssd: string): string {
  const m = ssd.match(/(\d+\s*(?:GB|TB))/i);
  return m ? m[1].replace(/\s+/g, "") : ssd.split(" ")[0];
}

/**
 * Premium campaign artwork for Saved Campaigns (Rohi Warm Clay).
 * One layout engine draws both the 4:5 poster and the 9:16 animated reel,
 * so the image and the video always match.
 */
import { buildMusic, pickMime, type ReelResult } from "./marketing-reel";

export type CampaignFare = {
  origin?: string | null;
  destination?: string | null;
  origin_code?: string | null;
  destination_code?: string | null;
  airline?: string | null;
  flight_date?: string | null;
};

export type CampaignMediaInput = {
  title: string;
  text: string;
  fare?: CampaignFare | null;
  phone?: string;
  website?: string;
  address?: string;
};

const C = {
  clay: "#D97757",
  clayDeep: "#C4633F",
  ink: "#141413",
  paper: "#FAF9F5",
  linen: "#F4EFEA",
  stone: "#1C1917",
  muted: "#78716C",
  hair: "#E7E5E4",
};
const SERIF = 'Georgia, "Times New Roman", serif';
const SANS = 'Inter, "Segoe UI", "Helvetica Neue", Arial, sans-serif';
const URDU = '"Noto Nastaliq Urdu", "Jameel Noori Nastaleeq", "Noto Naskh Arabic", Tahoma, Arial, sans-serif';
const RTL = /[\u0600-\u06FF\u0750-\u077F]/;

function cleanLine(line: string): string {
  return line
    .replace(/[\u{1F1E6}-\u{1F1FF}]/gu, "")
    .replace(/\p{Extended_Pictographic}/gu, "")
    .replace(/[\u{FE0F}\u{200D}\u{20E3}]/gu, "")
    .replace(/[*_~`]/g, "")
    .replace(/^[\s•\-–—|>#]+/, "")
    .replace(/\s+/g, " ")
    .trim();
}

function prepare(input: CampaignMediaInput) {
  const title = cleanLine(input.title || "Rohi International Travels") || "Rohi International Travels";
  const titleKey = title.toLowerCase();
  const lines = (input.text || "")
    .split(/\r?\n/)
    .map(cleanLine)
    .filter((l) => l.length > 1)
    .filter((l) => l.toLowerCase() !== titleKey);
  const f = input.fare;
  const from = (f?.origin_code || f?.origin || "").toString().trim().toUpperCase();
  const to = (f?.destination_code || f?.destination || "").toString().trim().toUpperCase();
  const route = from && to ? from + "  ✈  " + to : "";
  const airline = (f?.airline || "").toString().trim().toUpperCase();
  let date = "";
  if (f?.flight_date) {
    const d = new Date(f.flight_date);
    if (!Number.isNaN(d.getTime())) date = d.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" }).toUpperCase();
  }
  return {
    title,
    lines: lines.slice(0, 9),
    route,
    meta: [airline, date].filter(Boolean).join("  ·  "),
    phone: input.phone || "0305 6622988",
    website: input.website || "rohitravels.com",
    address: input.address || "Sardar Market, Shahi Road, Rahim Yar Khan",
  };
}

function rr(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

function spacing(ctx: CanvasRenderingContext2D, px: number) {
  (ctx as unknown as { letterSpacing?: string }).letterSpacing = px + "px";
}

function wrap(ctx: CanvasRenderingContext2D, text: string, maxW: number): string[] {
  const words = text.split(" ");
  const out: string[] = [];
  let line = "";
  for (const w of words) {
    const t = line ? line + " " + w : w;
    if (line && ctx.measureText(t).width > maxW) { out.push(line); line = w; } else line = t;
  }
  if (line) out.push(line);
  return out;
}

function plane(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, angle: number, color: string) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(size / 100, size / 100);
  ctx.fillStyle = color;
  ctx.beginPath();
  // Nose points to +x.
  ctx.moveTo(50, 0);
  ctx.bezierCurveTo(50, -6, 40, -8, 30, -8);
  ctx.lineTo(8, -8);
  ctx.lineTo(-14, -46);
  ctx.lineTo(-26, -46);
  ctx.lineTo(-12, -8);
  ctx.lineTo(-34, -8);
  ctx.lineTo(-44, -22);
  ctx.lineTo(-52, -22);
  ctx.lineTo(-46, 0);
  ctx.lineTo(-52, 22);
  ctx.lineTo(-44, 22);
  ctx.lineTo(-34, 8);
  ctx.lineTo(-12, 8);
  ctx.lineTo(-26, 46);
  ctx.lineTo(-14, 46);
  ctx.lineTo(8, 8);
  ctx.lineTo(30, 8);
  ctx.bezierCurveTo(40, 8, 50, 6, 50, 0);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

const clamp = (v: number) => Math.max(0, Math.min(1, v));
const ease = (v: number) => 1 - Math.pow(1 - clamp(v), 3);

/* ---------- Services + airline partner strips ---------- */

const SERVICES: { label: string[]; icon: "plane" | "visa" | "group" | "calendar" | "shield" }[] = [
  { label: ["AIR", "TICKETING"], icon: "plane" },
  { label: ["VISIT", "VISA"], icon: "visa" },
  { label: ["GROUP", "TICKETING"], icon: "group" },
  { label: ["APPOINT-", "MENTS"], icon: "calendar" },
  { label: ["TRAVEL", "INSURANCE"], icon: "shield" },
];

/** Official logos already served by the site from /public/airlines. */
export const PARTNER_LOGOS: { name: string; src: string }[] = [
  { name: "PIA", src: "/airlines/pia.svg" },
  { name: "Airblue", src: "/airlines/airblue.svg" },
  { name: "Flydubai", src: "/airlines/flydubai.svg" },
  { name: "SalamAir", src: "/airlines/salamair.png" },
  { name: "Air Arabia", src: "/airlines/airarabia.svg" },
  { name: "Fly Jinnah", src: "/airlines/flyjinnah.png" },
  { name: "Jazeera", src: "/airlines/jazeera.svg" },
  { name: "Flynas", src: "/airlines/flynas.svg" },
  { name: "AirSial", src: "/airlines/airsial.png" },
  { name: "Serene Air", src: "/airlines/sereneair.svg" },
  { name: "Flyadeal", src: "/airlines/flyadeal.svg" },
];

type Logo = { name: string; img: HTMLImageElement | null };
let logoCache: Promise<Logo[]> | null = null;

function loadImg(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.decoding = "async";
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("logo"));
    img.src = url;
  });
}

/** SVGs without width/height draw at 0px on canvas, so give them an explicit HD size. */
async function loadLogo(src: string): Promise<HTMLImageElement | null> {
  try {
    if (!src.endsWith(".svg")) return await loadImg(src);
    const res = await fetch(src);
    if (!res.ok) return null;
    const doc = new DOMParser().parseFromString(await res.text(), "image/svg+xml");
    const svg = doc.documentElement;
    if (!svg || svg.nodeName.toLowerCase() !== "svg") return null;
    const vb = (svg.getAttribute("viewBox") || "").split(/[\s,]+/).map(Number);
    let w = parseFloat(svg.getAttribute("width") || "");
    let h = parseFloat(svg.getAttribute("height") || "");
    if (!(w > 0 && h > 0)) {
      w = vb.length === 4 && vb[2]! > 0 ? vb[2]! : 600;
      h = vb.length === 4 && vb[3]! > 0 ? vb[3]! : 300;
    }
    const k = 600 / Math.max(w, h);
    svg.setAttribute("width", String(Math.round(w * k)));
    svg.setAttribute("height", String(Math.round(h * k)));
    if (!svg.getAttribute("viewBox")) svg.setAttribute("viewBox", "0 0 " + w + " " + h);
    const blob = new Blob([new XMLSerializer().serializeToString(svg)], { type: "image/svg+xml" });
    const url = URL.createObjectURL(blob);
    try { return await loadImg(url); } finally { setTimeout(() => URL.revokeObjectURL(url), 30_000); }
  } catch {
    return null;
  }
}

export function loadPartnerLogos(): Promise<Logo[]> {
  if (!logoCache) {
    logoCache = Promise.all(PARTNER_LOGOS.map(async (l) => ({ name: l.name, img: await loadLogo(l.src) })));
  }
  return logoCache;
}

function serviceIcon(ctx: CanvasRenderingContext2D, kind: string, x: number, y: number, s: number) {
  ctx.save();
  ctx.strokeStyle = C.clay;
  ctx.fillStyle = C.clay;
  ctx.lineWidth = Math.max(3, s * 0.07);
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  if (kind === "plane") {
    plane(ctx, x, y, s * 1.05, -Math.PI / 4, C.clay);
  } else if (kind === "visa") {
    rr(ctx, x - s * 0.32, y - s * 0.42, s * 0.64, s * 0.84, s * 0.08);
    ctx.stroke();
    const gy = y - s * 0.08;
    ctx.beginPath(); ctx.arc(x, gy, s * 0.17, 0, Math.PI * 2); ctx.stroke();
    ctx.lineWidth = Math.max(2, s * 0.04);
    ctx.beginPath(); ctx.ellipse(x, gy, s * 0.07, s * 0.17, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x - s * 0.17, gy); ctx.lineTo(x + s * 0.17, gy); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x - s * 0.16, y + s * 0.26); ctx.lineTo(x + s * 0.16, y + s * 0.26); ctx.stroke();
  } else if (kind === "group") {
    const person = (px: number, py: number, k: number) => {
      ctx.beginPath(); ctx.arc(px, py - s * 0.16 * k, s * 0.12 * k, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath();
      ctx.moveTo(px - s * 0.22 * k, py + s * 0.3 * k);
      ctx.quadraticCurveTo(px - s * 0.22 * k, py - s * 0.01 * k, px, py - s * 0.01 * k);
      ctx.quadraticCurveTo(px + s * 0.22 * k, py - s * 0.01 * k, px + s * 0.22 * k, py + s * 0.3 * k);
      ctx.closePath(); ctx.fill();
    };
    ctx.globalAlpha = 0.55;
    person(x - s * 0.26, y + s * 0.02, 0.8);
    person(x + s * 0.26, y + s * 0.02, 0.8);
    ctx.globalAlpha = 1;
    ctx.fillStyle = C.paper;
    ctx.beginPath(); ctx.arc(x, y - s * 0.04, s * 0.2, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = C.clay;
    person(x, y + s * 0.06, 1);
  } else if (kind === "calendar") {
    rr(ctx, x - s * 0.38, y - s * 0.3, s * 0.68, s * 0.62, s * 0.08);
    ctx.stroke();
    ctx.fillRect(x - s * 0.38, y - s * 0.3, s * 0.68, s * 0.14);
    ctx.beginPath(); ctx.moveTo(x - s * 0.22, y - s * 0.4); ctx.lineTo(x - s * 0.22, y - s * 0.24); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x + s * 0.14, y - s * 0.4); ctx.lineTo(x + s * 0.14, y - s * 0.24); ctx.stroke();
    for (let r = 0; r < 2; r++) for (let c = 0; c < 3; c++) {
      ctx.fillRect(x - s * 0.27 + c * s * 0.16, y - s * 0.06 + r * s * 0.15, s * 0.08, s * 0.07);
    }
    const cx = x + s * 0.3, cy = y + s * 0.26, r = s * 0.17;
    ctx.fillStyle = C.paper;
    ctx.beginPath(); ctx.arc(cx, cy, r + s * 0.04, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx, cy - r * 0.6); ctx.lineTo(cx, cy); ctx.lineTo(cx + r * 0.5, cy); ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.moveTo(x, y - s * 0.42);
    ctx.lineTo(x + s * 0.34, y - s * 0.28);
    ctx.quadraticCurveTo(x + s * 0.34, y + s * 0.24, x, y + s * 0.42);
    ctx.quadraticCurveTo(x - s * 0.34, y + s * 0.24, x - s * 0.34, y - s * 0.28);
    ctx.closePath();
    ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x - s * 0.14, y); ctx.lineTo(x - s * 0.03, y + s * 0.12); ctx.lineTo(x + s * 0.16, y - s * 0.1); ctx.stroke();
  }
  ctx.restore();
}

function sectionLabel(ctx: CanvasRenderingContext2D, text: string, cx: number, y: number, W: number, size: number) {
  spacing(ctx, 4);
  ctx.font = "800 " + size + "px " + SANS;
  ctx.fillStyle = C.muted;
  ctx.textAlign = "center";
  ctx.fillText(text, cx, y);
  const tw = ctx.measureText(text).width / 2 + 24;
  ctx.fillStyle = C.hair;
  ctx.fillRect(64, y - size * 0.35, cx - tw - 64, 2);
  ctx.fillRect(cx + tw, y - size * 0.35, W - 64 - cx - tw, 2);
  ctx.textAlign = "left";
  spacing(ctx, 0);
}

function drawStrips(ctx: CanvasRenderingContext2D, W: number, top: number, portrait: boolean, logos: Logo[], A: (s: number, d?: number) => number) {
  const cx = W / 2;
  const labelSize = portrait ? 20 : 17;
  // Services
  let y = top;
  ctx.globalAlpha = A(0.6);
  sectionLabel(ctx, "OUR SERVICES", cx, y + labelSize, W, labelSize);
  const sR = portrait ? 50 : 40;
  const colW = (W - 112) / SERVICES.length;
  const sy = y + labelSize + 26 + sR;
  SERVICES.forEach((sv, i) => {
    const a = A(0.62 + i * 0.025, 0.06);
    ctx.globalAlpha = a;
    const x = 56 + colW * (i + 0.5);
    const yy = sy + (1 - a) * 20;
    ctx.save();
    ctx.shadowColor = "rgba(20,20,19,0.10)";
    ctx.shadowBlur = 18; ctx.shadowOffsetY = 6;
    ctx.fillStyle = C.paper;
    ctx.beginPath(); ctx.arc(x, yy, sR, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    ctx.strokeStyle = C.clay; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(x, yy, sR, 0, Math.PI * 2); ctx.stroke();
    serviceIcon(ctx, sv.icon, x, yy, sR * 1.05);
    ctx.fillStyle = C.ink;
    spacing(ctx, 1.5);
    ctx.font = "800 " + (portrait ? 19 : 16) + "px " + SANS;
    ctx.textAlign = "center";
    sv.label.forEach((ln, k) => ctx.fillText(ln, x, yy + sR + (portrait ? 32 : 26) + k * (portrait ? 23 : 19)));
    ctx.textAlign = "left";
    spacing(ctx, 0);
  });
  // Airline partners
  y = sy + sR + (portrait ? 84 : 66);
  ctx.globalAlpha = A(0.7);
  sectionLabel(ctx, "AIRLINE PARTNERS", cx, y + labelSize, W, labelSize);
  // Two neat rows (6 + 5) so every wordmark stays readable at feed size.
  const gap = portrait ? 18 : 12;
  const perRow = Math.ceil(logos.length / 2) || 1;
  const d = Math.min(portrait ? 104 : 80, (W - 112 - gap * (perRow - 1)) / perRow);
  const rows = [logos.slice(0, perRow), logos.slice(perRow)];
  let idx = 0;
  rows.forEach((row, ri) => {
    const rowW = row.length * d + (row.length - 1) * gap;
    const ly = y + labelSize + 24 + d / 2 + ri * (d + gap * 0.8);
    row.forEach((lg, i) => {
      const a = A(0.72 + idx++ * 0.012, 0.05);
      ctx.globalAlpha = a;
      const x = cx - rowW / 2 + d / 2 + i * (d + gap);
      const r = (d / 2) * (0.85 + 0.15 * a);
      ctx.save();
      ctx.shadowColor = "rgba(20,20,19,0.10)";
      ctx.shadowBlur = 14; ctx.shadowOffsetY = 5;
      ctx.fillStyle = "#FFFFFF";
      ctx.beginPath(); ctx.arc(x, ly, r, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      ctx.strokeStyle = C.clay; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(x, ly, r, 0, Math.PI * 2); ctx.stroke();
      const img = lg.img;
      if (img && img.naturalWidth > 0 && img.naturalHeight > 0) {
        const box = r * 2 * 0.8;
        const k = Math.min(box / img.naturalWidth, (box * 0.8) / img.naturalHeight);
        const w = img.naturalWidth * k, h = img.naturalHeight * k;
        ctx.save();
        ctx.beginPath(); ctx.arc(x, ly, r - 3, 0, Math.PI * 2); ctx.clip();
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = "high";
        ctx.drawImage(img, x - w / 2, ly - h / 2, w, h);
        ctx.restore();
      } else {
        ctx.fillStyle = C.ink;
        ctx.font = "800 " + Math.round(d * 0.16) + "px " + SANS;
        ctx.textAlign = "center";
        ctx.fillText(lg.name.toUpperCase(), x, ly + d * 0.06, d * 0.8);
        ctx.textAlign = "left";
      }
    });
  });
  ctx.globalAlpha = 1;
}

/** Height reserved above the footer for the services + airline partners strips. */
const stripsHeight = (portrait: boolean) => (portrait ? 520 : 400);

type Body = { text: string; rtl: boolean; y: number; size: number }[];

function layout(ctx: CanvasRenderingContext2D, W: number, H: number, d: ReturnType<typeof prepare>) {
  const portrait = H / W > 1.5;
  const headerH = Math.round(H * (portrait ? 0.12 : 0.135));
  const footerH = Math.round(H * (portrait ? 0.075 : 0.09));
  const cardX = 56;
  const cardY = headerH - 34;
  const cardW = W - cardX * 2;
  const stripsTop = H - footerH - 28 - stripsHeight(portrait);
  const cardBottom = stripsTop - 28;
  const pad = 64;
  const innerW = cardW - pad * 2;
  let y = cardY + pad - (portrait ? 6 : 0);

  const eyebrowY = y;
  y += 58;

  // Title: largest serif size that fits in 3 lines.
  let tSize = portrait ? 96 : 82;
  let tLines: string[] = [];
  while (tSize >= 46) {
    ctx.font = "700 " + tSize + "px " + (RTL.test(d.title) ? URDU : SERIF);
    tLines = wrap(ctx, d.title, innerW);
    if (tLines.length <= 3) break;
    tSize -= 4;
  }
  tLines = tLines.slice(0, 3);
  const titleTop = y;
  y += tLines.length * tSize * 1.08 + 8;
  const ruleY = y + 10;
  y += 48;

  let routeY = -1;
  if (d.route) { routeY = y; y += portrait ? 136 : 122; }

  const ctaH = portrait ? 112 : 100;
  const ctaY = cardBottom - pad - ctaH + 18;
  const bodyTop = y;
  const bodyMax = ctaY - 36 - bodyTop;

  let size = portrait ? 50 : 36;
  let body: Body = [];
  for (; size >= 20; size -= 1) {
    body = [];
    let by = bodyTop;
    const gap = size * 0.5;
    for (const line of d.lines) {
      const rtl = RTL.test(line);
      ctx.font = "500 " + size + "px " + (rtl ? URDU : SANS);
      const parts = wrap(ctx, line, innerW - 44);
      parts.forEach((p, i) => {
        body.push({ text: (i === 0 ? "•" : "") + p, rtl, y: by + size, size });
        by += size * (rtl ? 1.6 : 1.3);
      });
      by += gap;
    }
    if (by - bodyTop <= bodyMax) break;
  }
  body = body.filter((b) => b.y <= bodyTop + bodyMax);
  if (body.length) {
    const used = body[body.length - 1]!.y + body[body.length - 1]!.size * 0.4 - bodyTop;
    const extra = bodyMax - used;
    if (extra > 40) {
      const shift = Math.min(extra * 0.42, portrait ? 260 : 60);
      body = body.map((b) => ({ ...b, y: b.y + shift }));
    }
  }
  return { stripsTop, portrait, headerH, footerH, cardX, cardY, cardW, cardBottom, pad, innerW, eyebrowY, tSize, tLines, titleTop, ruleY, routeY, ctaY, ctaH, body };
}

function draw(ctx: CanvasRenderingContext2D, W: number, H: number, d: ReturnType<typeof prepare>, L: ReturnType<typeof layout>, p: number, animated: boolean, logos: Logo[]) {
  const A = (start: number, dur = 0.08) => (animated ? ease((p - start) / dur) : 1);

  // Canvas
  ctx.fillStyle = C.linen;
  ctx.fillRect(0, 0, W, H);

  // Header band with soft diagonal texture
  const hIn = A(0, 0.06);
  ctx.save();
  ctx.translate(0, -(1 - hIn) * L.headerH);
  const hg = ctx.createLinearGradient(0, 0, W, L.headerH);
  hg.addColorStop(0, C.clay);
  hg.addColorStop(1, C.clayDeep);
  ctx.fillStyle = hg;
  ctx.fillRect(0, 0, W, L.headerH + 60);
  ctx.save();
  ctx.globalAlpha = 0.08;
  ctx.strokeStyle = "#FFFFFF";
  ctx.lineWidth = 2;
  const drift = animated ? p * 80 : 0;
  for (let x = -L.headerH; x < W + L.headerH; x += 34) {
    ctx.beginPath();
    ctx.moveTo(x + drift, 0);
    ctx.lineTo(x + drift + L.headerH, L.headerH + 60);
    ctx.stroke();
  }
  ctx.restore();
  // Brand mark
  const markR = L.portrait ? 46 : 40;
  const markX = 56 + markR;
  const markY = (L.headerH - 34) / 2 + 4;
  ctx.fillStyle = "#FFFFFF";
  ctx.beginPath();
  ctx.arc(markX, markY, markR, 0, Math.PI * 2);
  ctx.fill();
  plane(ctx, markX, markY, markR * 1.05, -Math.PI / 4, C.clay);
  ctx.fillStyle = "#FFFFFF";
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  spacing(ctx, 4);
  ctx.font = "800 " + (L.portrait ? 34 : 30) + "px " + SANS;
  ctx.fillText("ROHI INTERNATIONAL TRAVELS", markX + markR + 24, markY - 2);
  spacing(ctx, 2.5);
  ctx.globalAlpha = 0.82;
  ctx.font = "600 " + (L.portrait ? 20 : 18) + "px " + SANS;
  ctx.fillText("YOUR'S TRUST SINCE 1991", markX + markR + 24, markY + 32);
  ctx.globalAlpha = 1;
  spacing(ctx, 0);
  // Flight path across the free right side of the header.
  const sx = W - 300, sy = L.cardY - 16, cx = W - 120, cy = L.cardY - 10, ex = W - 56, ey = 46;
  ctx.save();
  ctx.strokeStyle = "rgba(255,255,255,0.55)";
  ctx.lineWidth = 3;
  ctx.setLineDash([3, 13]);
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(sx, sy);
  ctx.quadraticCurveTo(cx, cy, ex, ey);
  ctx.stroke();
  ctx.restore();
  const t = animated ? 0.15 + 0.73 * ease(p / 0.85) : 0.88;
  const qx = (1 - t) * (1 - t) * sx + 2 * (1 - t) * t * cx + t * t * ex;
  const qy = (1 - t) * (1 - t) * sy + 2 * (1 - t) * t * cy + t * t * ey;
  const dx = 2 * (1 - t) * (cx - sx) + 2 * t * (ex - cx);
  const dy = 2 * (1 - t) * (cy - sy) + 2 * t * (ey - cy);
  plane(ctx, qx, qy, L.portrait ? 54 : 48, Math.atan2(dy, dx), "#FFFFFF");
  ctx.restore();

  // Paper card
  const cIn = A(0.04, 0.1);
  ctx.save();
  ctx.translate(0, (1 - cIn) * 80);
  ctx.globalAlpha = cIn;
  ctx.shadowColor = "rgba(20,20,19,0.18)";
  ctx.shadowBlur = 50;
  ctx.shadowOffsetY = 18;
  rr(ctx, L.cardX, L.cardY, L.cardW, L.cardBottom - L.cardY, 36);
  ctx.fillStyle = C.paper;
  ctx.fill();
  ctx.shadowColor = "transparent";
  ctx.strokeStyle = C.hair;
  ctx.lineWidth = 2;
  ctx.stroke();

  const left = L.cardX + L.pad;
  const right = L.cardX + L.cardW - L.pad;

  // Eyebrow
  ctx.globalAlpha = cIn * A(0.1);
  const eyebrow = d.meta || "EXCLUSIVE TRAVEL OFFER";
  spacing(ctx, 3);
  ctx.font = "700 " + (L.portrait ? 22 : 20) + "px " + SANS;
  const ew = ctx.measureText(eyebrow).width + 40;
  rr(ctx, left, L.eyebrowY, ew, 42, 21);
  ctx.fillStyle = "rgba(217,119,87,0.12)";
  ctx.fill();
  ctx.fillStyle = C.clayDeep;
  ctx.fillText(eyebrow, left + 20, L.eyebrowY + 29);
  spacing(ctx, 0);

  // Title
  L.tLines.forEach((line, i) => {
    const a = A(0.14 + i * 0.04, 0.08);
    ctx.globalAlpha = cIn * a;
    const rtl = RTL.test(line);
    ctx.font = "700 " + L.tSize + "px " + (rtl ? URDU : SERIF);
    ctx.fillStyle = C.ink;
    ctx.textAlign = rtl ? "right" : "left";
    ctx.fillText(line, (rtl ? right : left) + (1 - a) * 30, L.titleTop + L.tSize * (0.9 + i * 1.08));
  });
  ctx.textAlign = "left";

  // Accent rule
  ctx.globalAlpha = cIn;
  ctx.fillStyle = C.clay;
  rr(ctx, left, L.ruleY, 110 * A(0.24, 0.08), 7, 4);
  ctx.fill();

  // Route ribbon
  if (L.routeY > 0) {
    const a = A(0.27);
    ctx.globalAlpha = cIn * a;
    rr(ctx, left, L.routeY, L.innerW, 80, 20);
    ctx.fillStyle = C.ink;
    ctx.fill();
    ctx.fillStyle = "#FFFFFF";
    spacing(ctx, 5);
    ctx.font = "800 " + (L.portrait ? 40 : 36) + "px " + SANS;
    ctx.textAlign = "center";
    ctx.fillText(d.route, left + L.innerW / 2, L.routeY + 54);
    ctx.textAlign = "left";
    spacing(ctx, 0);
  }

  // Body lines
  const n = Math.max(1, L.body.length);
  L.body.forEach((b, i) => {
    const a = A(0.3 + (i / n) * 0.36, 0.07);
    ctx.globalAlpha = cIn * a;
    const bullet = b.text.startsWith("•");
    const txt = bullet ? b.text.slice(1) : b.text;
    ctx.font = "500 " + b.size + "px " + (b.rtl ? URDU : SANS);
    ctx.fillStyle = C.stone;
    const shift = (1 - a) * 24;
    if (b.rtl) {
      ctx.textAlign = "right";
      ctx.direction = "rtl";
      ctx.fillText(txt, right - 44 - shift, b.y);
      ctx.direction = "ltr";
      ctx.textAlign = "left";
      if (bullet) { ctx.fillStyle = C.clay; ctx.beginPath(); ctx.arc(right - 14, b.y - b.size * 0.34, 7, 0, Math.PI * 2); ctx.fill(); }
    } else {
      ctx.fillText(txt, left + 44 + shift, b.y);
      if (bullet) { ctx.fillStyle = C.clay; ctx.beginPath(); ctx.arc(left + 14, b.y - b.size * 0.34, 7, 0, Math.PI * 2); ctx.fill(); }
    }
  });

  // CTA
  const ca = A(0.72, 0.08);
  ctx.globalAlpha = cIn * ca;
  const s = 0.92 + 0.08 * ca;
  ctx.save();
  ctx.translate(left + L.innerW / 2, L.ctaY + L.ctaH / 2);
  ctx.scale(s, s);
  ctx.translate(-(left + L.innerW / 2), -(L.ctaY + L.ctaH / 2));
  rr(ctx, left, L.ctaY, L.innerW, L.ctaH, L.ctaH / 2);
  ctx.fillStyle = C.ink;
  ctx.fill();
  const pillW = L.innerW * 0.44;
  rr(ctx, left + L.innerW - pillW - 12, L.ctaY + 12, pillW, L.ctaH - 24, (L.ctaH - 24) / 2);
  ctx.fillStyle = C.clay;
  ctx.fill();
  ctx.fillStyle = "#FFFFFF";
  spacing(ctx, 3);
  ctx.font = "800 " + (L.portrait ? 28 : 24) + "px " + SANS;
  ctx.fillText("BOOK ON WHATSAPP", left + 46, L.ctaY + L.ctaH / 2 + 10);
  spacing(ctx, 1);
  ctx.font = "800 " + (L.portrait ? 32 : 28) + "px " + SANS;
  ctx.textAlign = "center";
  ctx.fillText(d.phone, left + L.innerW - pillW / 2 - 12, L.ctaY + L.ctaH / 2 + 11);
  ctx.textAlign = "left";
  spacing(ctx, 0);
  ctx.restore();
  ctx.restore();

  // Services + airline partners
  drawStrips(ctx, W, L.stripsTop, L.portrait, logos, A);

  // Footer
  const fIn = A(0.08, 0.08);
  ctx.save();
  ctx.translate(0, (1 - fIn) * L.footerH);
  ctx.fillStyle = C.ink;
  ctx.fillRect(0, H - L.footerH, W, L.footerH);
  ctx.fillStyle = C.clay;
  ctx.fillRect(0, H - L.footerH, W, 5);
  const fy = H - L.footerH / 2 + 10;
  ctx.fillStyle = "#FFFFFF";
  spacing(ctx, 2);
  ctx.font = "800 " + (L.portrait ? 28 : 24) + "px " + SANS;
  ctx.fillText("www." + d.website.toLowerCase().replace(/^https?:\/\//, "").replace(/^www\./, "").replace(/\/+$/, ""), 64, fy);
  ctx.fillStyle = "rgba(250,249,245,0.72)";
  spacing(ctx, 0.5);
  ctx.font = "500 " + (L.portrait ? 21 : 19) + "px " + SANS;
  ctx.textAlign = "right";
  ctx.fillText(d.address, W - 64, fy);
  ctx.textAlign = "left";
  spacing(ctx, 0);
  ctx.restore();
  ctx.globalAlpha = 1;
}

async function fontsReady() {
  try { await (document as unknown as { fonts?: { ready: Promise<unknown> } }).fonts?.ready; } catch { /* system fonts */ }
}

/** Full HD 1080×1920 premium poster as PNG (same frame as the reel). */
export async function buildCampaignPoster(input: CampaignMediaInput): Promise<Blob> {
  await fontsReady();
  const W = 1080, H = 1920;
  const canvas = document.createElement("canvas");
  canvas.width = W; canvas.height = H;
  const ctx = canvas.getContext("2d", { alpha: false });
  if (!ctx) throw new Error("Canvas is not supported in this browser.");
  const d = prepare(input);
  const L = layout(ctx, W, H, d);
  const logos = await loadPartnerLogos();
  draw(ctx, W, H, d, L, 1, false, logos);
  return await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("Could not export the campaign image."))), "image/png", 1);
  });
}

/** Full HD 1080×1920 (9:16) animated reel, same design as the poster. */
export async function buildCampaignReel(input: CampaignMediaInput & { seconds?: number; music?: boolean }): Promise<ReelResult> {
  await fontsReady();
  const W = 1080, H = 1920, fps = 30;
  const seconds = Math.min(15, Math.max(8, input.seconds ?? 10));
  const canvas = document.createElement("canvas");
  canvas.width = W; canvas.height = H;
  const ctx = canvas.getContext("2d", { alpha: false });
  if (!ctx) throw new Error("Canvas is not supported in this browser.");
  const d = prepare(input);
  const L = layout(ctx, W, H, d);
  const logos = await loadPartnerLogos();
  draw(ctx, W, H, d, L, 0, true, logos);

  const stream = canvas.captureStream(fps);
  let music = input.music === false ? null : buildMusic(seconds);
  let picked = pickMime(!!music);
  if (!picked && music) { music.stop(); music = null; picked = pickMime(false); }
  if (!picked) throw new Error("This browser cannot record video. Please use a current Chrome or Edge browser.");
  if (music) stream.addTrack(music.track);
  let recorder: MediaRecorder;
  try {
    recorder = new MediaRecorder(stream, { mimeType: picked.mime, videoBitsPerSecond: 10_000_000, audioBitsPerSecond: music ? 192_000 : undefined });
  } catch (err) {
    if (!music) throw err;
    music.stop(); music = null;
    stream.getAudioTracks().forEach((t) => t.stop());
    picked = pickMime(false);
    if (!picked) throw new Error("This browser cannot record video. Please use a current Chrome or Edge browser.");
    recorder = new MediaRecorder(stream, { mimeType: picked.mime, videoBitsPerSecond: 10_000_000 });
  }
  const chunks: BlobPart[] = [];
  const ext = picked.ext;
  const outMime = ext === "mp4" ? "video/mp4" : "video/webm";
  recorder.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
  const done = new Promise<ReelResult>((resolve, reject) => {
    recorder.onerror = () => reject(new Error("Video recording failed"));
    recorder.onstop = () => resolve({ blob: new Blob(chunks, { type: outMime }), ext, mime: outMime });
  });
  recorder.start(250);
  const started = performance.now();
  await new Promise<void>((resolve) => {
    const tick = () => {
      const elapsed = performance.now() - started;
      if (elapsed >= seconds * 1000) { resolve(); return; }
      draw(ctx, W, H, d, L, elapsed / (seconds * 1000), true, logos);
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
  recorder.stop();
  stream.getTracks().forEach((t) => t.stop());
  music?.stop();
  return await done;
}


/** Draws one frame onto an existing canvas (used for previews/tests). */
export async function drawCampaignFrame(canvas: HTMLCanvasElement, input: CampaignMediaInput, progress = 1): Promise<void> {
  const ctx = canvas.getContext("2d", { alpha: false });
  if (!ctx) return;
  const d = prepare(input);
  const L = layout(ctx, canvas.width, canvas.height, d);
  const logos = await loadPartnerLogos();
  draw(ctx, canvas.width, canvas.height, d, L, progress, progress < 1, logos);
}

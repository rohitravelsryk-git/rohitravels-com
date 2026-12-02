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

type Body = { text: string; rtl: boolean; y: number; size: number }[];

function layout(ctx: CanvasRenderingContext2D, W: number, H: number, d: ReturnType<typeof prepare>) {
  const portrait = H / W > 1.5;
  const headerH = Math.round(H * (portrait ? 0.12 : 0.135));
  const footerH = Math.round(H * (portrait ? 0.075 : 0.09));
  const cardX = 56;
  const cardY = headerH - 34;
  const cardW = W - cardX * 2;
  const cardBottom = H - footerH - 40;
  const pad = 64;
  const innerW = cardW - pad * 2;
  let y = cardY + pad + (portrait ? 30 : 0);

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

  const ctaH = portrait ? 120 : 104;
  const ctaY = cardBottom - pad - ctaH + 18;
  const bodyTop = y;
  const bodyMax = ctaY - 36 - bodyTop;

  let size = portrait ? 50 : 36;
  let body: Body = [];
  for (; size >= 20; size -= 1) {
    body = [];
    let by = bodyTop;
    const gap = size * 0.62;
    for (const line of d.lines) {
      const rtl = RTL.test(line);
      ctx.font = "500 " + size + "px " + (rtl ? URDU : SANS);
      const parts = wrap(ctx, line, innerW - 44);
      parts.forEach((p, i) => {
        body.push({ text: (i === 0 ? "•" : "") + p, rtl, y: by + size, size });
        by += size * (rtl ? 1.7 : 1.34);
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
  return { portrait, headerH, footerH, cardX, cardY, cardW, cardBottom, pad, innerW, eyebrowY, tSize, tLines, titleTop, ruleY, routeY, ctaY, ctaH, body };
}

function draw(ctx: CanvasRenderingContext2D, W: number, H: number, d: ReturnType<typeof prepare>, L: ReturnType<typeof layout>, p: number, animated: boolean) {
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
  ctx.fillText("GROUP TICKETS  ·  UMRAH  ·  VISA  ·  HOTELS", markX + markR + 24, markY + 32);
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
  ctx.fillText(d.website.toUpperCase(), 64, fy);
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

/** 1080×1350 (4:5) premium poster as PNG. */
export async function buildCampaignPoster(input: CampaignMediaInput): Promise<Blob> {
  await fontsReady();
  const W = 1080, H = 1350;
  const canvas = document.createElement("canvas");
  canvas.width = W; canvas.height = H;
  const ctx = canvas.getContext("2d", { alpha: false });
  if (!ctx) throw new Error("Canvas is not supported in this browser.");
  const d = prepare(input);
  const L = layout(ctx, W, H, d);
  draw(ctx, W, H, d, L, 1, false);
  return await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("Could not export the campaign image."))), "image/png", 1);
  });
}

/** 1080×1920 (9:16) animated reel, same design as the poster. */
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
  draw(ctx, W, H, d, L, 0, true);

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
      draw(ctx, W, H, d, L, elapsed / (seconds * 1000), true);
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
  recorder.stop();
  stream.getTracks().forEach((t) => t.stop());
  music?.stop();
  return await done;
}


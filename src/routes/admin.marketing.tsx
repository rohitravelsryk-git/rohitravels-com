import { createFileRoute, useRouter } from "@tanstack/react-router";
import DOMPurify from "dompurify";
import { queryOptions, useSuspenseQuery, useQuery } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import {
  Home,
  Plane, LogOut, Sparkles, Copy as CopyIcon, Check, Download, MessageCircle, Image as ImageIcon,
  Film, Megaphone, Users, Bookmark, Trash2, Wand2, RefreshCw, Phone, Upload, MapPin, Search, GripVertical,
  Save, Plus, Share2, Pencil, Power, ExternalLink, AlertCircle, CheckCircle2, X, Facebook, Instagram, Linkedin, Twitter

} from "lucide-react";
import {
  listSocialAccounts, createSocialAccount, updateSocialAccount, deleteSocialAccount,
  listSocialPosts, publishSocialPost, deleteSocialPost, PLATFORM_FIELDS,
  type SocialAccount, type SocialPlatform, type SocialPost,
} from "@/lib/social-media.functions";
import { adminLogout, listFaresAdmin, type Fare } from "@/lib/fares.functions";
import { generateMarketingCopy, generateMarketingImage, readImageText, type MarketingCopy } from "@/lib/marketing.functions";
import { sendMarketingEmail, validateEmailStatus } from "@/lib/email-marketing.functions";
import { buildReel } from "@/lib/marketing-reel";
import { AdminHeaderExtras } from "@/components/AdminHeaderExtras";
import { AdminTabs } from "@/components/AdminTabs";
import { AdminNotifications } from "@/components/AdminNotifications";
import { useServerFn } from "@tanstack/react-start";
import { AirlineLogo, urduName, destinationImage, DESTINATION_FALLBACK } from "@/routes/index";
import { airlineBrand } from "@/lib/airline-brand";
import { formatDateShort, formatDateTimeShort } from "@/lib/date-format";
import { listMarketingCampaigns, upsertMarketingCampaigns, deleteMarketingCampaign } from "@/lib/marketing-campaigns.functions";

const faresQuery = queryOptions({ queryKey: ["fares-admin"], queryFn: () => listFaresAdmin(), staleTime: 0, refetchInterval: 30000, refetchIntervalInBackground: false });

export const Route = createFileRoute("/admin/marketing")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Marketing Studio — Rohi Admin" },
      { name: "description", content: "Manage AI campaigns and email marketing for Rohi International Travels." },
    ],
  }),
  loader: async ({ context }) => {
    try {
      return await context.queryClient.ensureQueryData(faresQuery);
    } catch (e) {
      console.warn("Could not pre-load fares in marketing route:", e);
      return [];
    }
  },
  errorComponent: ({ error, reset }) => (
    <div className="p-8 text-center">
      <p className="mb-4 text-destructive">{error instanceof Error ? error.message : String(error)}</p>
      <button onClick={reset} className="rounded bg-navy px-4 py-2 text-white">Retry</button>
    </div>
  ),
  notFoundComponent: () => <div className="p-8">Not found</div>,
  component: MarketingPage,
});

const AGENCY_NAME = "ROHI INTERNATIONAL TRAVELS";
const AGENCY_PHONE = "0305 6622988";
const AGENCY_ADDRESS = "Sardar Market, Shahi Road, Rahim Yar Khan";
const WA_GROUP_URL = "https://chat.whatsapp.com/K295wuWsea1I5TP026UGqA";
const SAVED_KEY = "rohi-marketing-saved-v1";

type MarketingService = { id: string; title: string; description: string };
const SERVICE_KEY = "rohi-marketing-services-v2";
const DEFAULT_SERVICES: MarketingService[] = [
  { id: "group-air-tickets", title: "Group Air Tickets", description: "Live group fares, airline schedules, baggage and limited-seat offers." },
  { id: "umrah", title: "Umrah Packages", description: "Umrah flights, hotels, transport and complete travel assistance." },
  { id: "visa", title: "Visa Assistance", description: "Professional visa assistance for popular destinations and travel purposes." },
  { id: "hotel", title: "Hotel Booking", description: "Hotel reservations for business, family and pilgrimage travel." },
  { id: "transport", title: "Airport & Ground Transport", description: "Airport transfers and reliable ground transportation." },
  { id: "insurance", title: "Travel Insurance", description: "Travel protection and insurance support for international journeys." },
];
function loadServices(): MarketingService[] {
  if (typeof window === "undefined") return DEFAULT_SERVICES;
  try {
    const value = JSON.parse(window.localStorage.getItem(SERVICE_KEY) || "null");
    return Array.isArray(value) && value.length ? value : DEFAULT_SERVICES;
  } catch { return DEFAULT_SERVICES; }
}

type SavedItem = {
  id: string;
  createdAt: string;
  title: string;
  text: string;
  image?: string;
  serviceId?: string;
  serviceTitle?: string;
  channel?: "status" | "broadcast" | "community";
  language?: "english" | "urdu" | "roman-urdu" | "mixed";
  tone?: "viral" | "premium" | "urgent" | "friendly";
  shareFare?: boolean;
  status?: string;
  broadcast?: string;
  community?: string;
  hashtags?: string;
  imagePrompt?: string;
  fareSnapshot?: Partial<Fare>;
};

function loadSaved(): SavedItem[] {
  if (typeof window === "undefined") return [];
  try {
    const parsed = JSON.parse(window.localStorage.getItem(SAVED_KEY) ?? "[]") as SavedItem[];
    if (!Array.isArray(parsed)) return [];
    const cleaned = parsed.map((item) => {
      const { instructions: _legacyInstructions, ...campaign } = item as SavedItem & { instructions?: string };
      return campaign as SavedItem;
    });
    if (JSON.stringify(cleaned) !== JSON.stringify(parsed)) {
      window.localStorage.setItem(SAVED_KEY, JSON.stringify(cleaned));
    }
    return cleaned;
  } catch {
    return [];
  }
}

function freeCopyForFare(
  f: Fare,
  language: "english" | "urdu" | "roman-urdu" | "mixed",
  tone: "viral" | "premium" | "urgent" | "friendly",
  shareFare: boolean,
): MarketingCopy {
  const route = ((f.origin || f.origin_code) + " → " + (f.destination || f.destination_code)).toUpperCase();
  const airline = (f.airline || "GROUP FARE").toUpperCase();
  const legs = flightLinesFor(f).map((l) => l.toUpperCase());
  const baggage = (f.baggage || "AS LISTED").toUpperCase();
  const fareLine = shareFare && f.price_text && !/whatsapp/i.test(f.price_text)
    ? "FARE: " + formatFareAmount(f.price_text).toUpperCase()
    : "FARE: ON WHATSAPP";
  const opener = tone === "premium"
    ? "✈️ *PREMIUM GROUP FARE — LIMITED SEATS*"
    : tone === "friendly"
      ? "✈️ *TRAVEL SMART WITH ROHI*"
      : tone === "viral"
        ? "🔥 *HOT GROUP FARE ALERT!* 🔥"
        : "🔥 *URGENT GROUP FARE ALERT!* 🔥";
  const urdu = language === "urdu" || language === "mixed";
  const support = urdu ? "📲 *Book Now / WhatsApp for instant assistance*" : "📲 *Book Now for instant assistance*";
  const lines = [
    opener,
    "",
    "🇵🇰 " + route,
    "",
    airline,
    "",
    ...legs,
    "",
    "BAGGAGE: " + baggage,
    fareLine,
    f.seats ? "SEATS: " + String(f.seats) : "",
    "",
    // No automatic agency/contact footer.
    support,
  ].filter(Boolean);

  const status = lines.join("\n");
  const broadcast = [
    "🔥 *URGENT SEAT ALERT!* 🔥",
    "",
    route,
    airline,
    ...legs,
    "",
    "Baggage: " + baggage,
    shareFare && f.price_text && !/whatsapp/i.test(f.price_text) ? "Fare: " + formatFareAmount(f.price_text) : "",
    // No automatic agency/contact footer.
  ].filter(Boolean).join("\n");
  const community = [
    "💥 *GROUP FARE UPDATE* 💥",
    "",
    route,
    airline,
    ...legs,
    "",
    "Baggage: " + baggage,
    shareFare && f.price_text && !/whatsapp/i.test(f.price_text) ? "Fare: " + formatFareAmount(f.price_text) : "",
    // No automatic agency/contact footer or portal link.
  ].filter(Boolean).join("\n");

  return {
    status,
    broadcast,
    community,
    hashtags: "#RohiInternationalTravels #GroupFare #AirTickets #TravelPakistan #FlightDeals #B2BTravel #AirlineTickets #TravelAgents",
    imagePrompt: [
      "Create a premium ROHI INTERNATIONAL TRAVELS travel poster.",
      "Exact live fare data only.",
      "Route: " + route,
      "Airline: " + airline,
      "Flight details: " + legs.join(" | "),
      "Baggage: " + baggage,
      shareFare ? fareLine : "Do not print any fare amount.",
      f.seats ? "Seats: " + f.seats : "",
      "Do not add an agency/contact footer, phone number, address, or portal link.",
      "Use a premium navy/gold travel-agency layout and clear readable typography.",
    ].filter(Boolean).join("\n"),
  };
}

async function dataUrlFromObjectUrl(url: string): Promise<string | undefined> {
  try {
    const blob = await (await fetch(url)).blob();
    return await new Promise<string>((resolve) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ""));
      reader.onerror = () => resolve("");
      reader.readAsDataURL(blob);
    });
  } catch {
    return undefined;
  }
}

function openWhatsApp(text: string) {
  window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank", "noopener,noreferrer");
}

function download(url: string, name: string) {
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
}

function fmtDate(d: string) {
  return (d || "").replace(/^(\d{1,2})([A-Za-z]{3})$/, "$1 $2").toUpperCase();
}

function formatFareAmount(value: string): string {
  const input = (value || "").trim();
  if (!input) return input;
  const formatted = input.replace(/(?<![\\d,])\\d+(?:,\\d{3})*(?:\\.\\d+)?(?![\\d])/g, (match) => {
    if (match.includes(".")) {
      const [whole, decimal] = match.split(".");
      return Number(whole.replace(/,/g, "")).toLocaleString("en-US") + "." + decimal;
    }
    return Number(match.replace(/,/g, "")).toLocaleString("en-US");
  });
  if (/^\\d+(?:,\\d{3})*(?:\\.\\d+)?$/.test(input)) return `PKR ${formatted}/-`;
  if (/^PKR\\s*\\d/i.test(input) && !formatted.includes("/-")) return formatted + "/-";
  return formatted;
}

async function shareImageAndCaption(imageUrl: string | null, caption: string): Promise<"shared" | "copied" | "text-only" | "failed"> {
  if (!imageUrl) {
    const ok = await copyText(caption);
    return ok ? "text-only" : "failed";
  }
  try {
    const response = await fetch(imageUrl);
    const blob = await response.blob();
    const file = new File([blob], "rohi-group-fare.png", { type: blob.type || "image/png" });
    if (navigator.share && typeof navigator.canShare === "function" && navigator.canShare({ files: [file] })) {
      await navigator.share({ files: [file], text: caption, title: "ROHI INTERNATIONAL TRAVELS" });
      return "shared";
    }
  } catch {}
  try {
    const response = await fetch(imageUrl);
    const blob = await response.blob();
    if (navigator.clipboard?.write && typeof ClipboardItem !== "undefined") {
      const item = new ClipboardItem({
        "text/plain": new Blob([caption], { type: "text/plain" }),
        [blob.type || "image/png"]: blob,
      });
      await navigator.clipboard.write([item]);
      return "copied";
    }
  } catch {}
  return (await copyText(caption)) ? "text-only" : "failed";
}

function flightLinesFor(f: Fare): string[] {
  const date = fmtDate(f.flight_date);
  if (f.flight_details && f.flight_details.trim()) {
    return f.flight_details.split(/\r?\n/).map((l) => l.trim()).filter(Boolean).map((line) => {
      if (!date || /^\d{1,2}\s*[A-Za-z]{3}\b/.test(line)) return line;
      return date + " " + line;
    });
  }
  const one = [date, f.origin_code?.toUpperCase(), f.destination_code?.toUpperCase(), f.depart_time, f.arrive_time]
    .filter(Boolean).join(" ");
  return one ? [one] : [];
}

function posterRoundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function posterWrap(ctx: CanvasRenderingContext2D, text: string, maxWidth: number, maxLines = 2): string[] {
  const words = text.split(/\\s+/).filter(Boolean);
  const lines: string[] = [];
  let line = "";
  for (const word of words) {
    const next = line ? line + " " + word : word;
    if (ctx.measureText(next).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else {
      line = next;
    }
  }
  if (line) lines.push(line);
  return lines.slice(0, maxLines);
}

function posterFitFont(ctx: CanvasRenderingContext2D, text: string, maxWidth: number, start: number, min: number): number {
  let size = start;
  while (size > min) {
    ctx.font = "900 " + size + "px Arial,sans-serif";
    if (ctx.measureText(text).width <= maxWidth) break;
    size -= 2;
  }
  return size;
}

/**
 * FREE poster: browser-native Canvas only.
 * No html-to-image, no external image service, no AI call, and no cross-origin assets.
 * This makes the image generation deterministic and much more reliable on Chrome/Edge.
 */
async function buildFreePoster(f: Fare, shareFare: boolean): Promise<Blob> {
  const width = 1080;
  const height = 1350;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d", { alpha: false });
  if (!ctx) throw new Error("Canvas is not supported in this browser.");

  const route = ((f.origin || f.origin_code) + " → " + (f.destination || f.destination_code)).toUpperCase();
  const airline = (f.airline || "GROUP FARE").toUpperCase();
  const details = flightLinesFor(f).map((x) => x.toUpperCase()).filter(Boolean).slice(0, 3);
  const baggage = (f.baggage || "AS LISTED").toUpperCase();
  const fareLine = shareFare && f.price_text && !/whatsapp/i.test(f.price_text)
    ? formatFareAmount(f.price_text).toUpperCase()
    : "ON WHATSAPP";

  // Premium navy base with a subtle gold radial glow.
  const bg = ctx.createLinearGradient(0, 0, width, height);
  bg.addColorStop(0, "#061A3A");
  bg.addColorStop(0.55, "#0B2A55");
  bg.addColorStop(1, "#031126");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  const glow = ctx.createRadialGradient(width * 0.82, height * 0.14, 20, width * 0.82, height * 0.14, 520);
  glow.addColorStop(0, "rgba(233,196,106,.30)");
  glow.addColorStop(1, "rgba(233,196,106,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, width, height);

  // Decorative travel/orbit lines.
  ctx.save();
  ctx.strokeStyle = "rgba(233,196,106,.18)";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(width * 0.82, height * 0.18, 250, Math.PI * 0.1, Math.PI * 1.35);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(width * 0.82, height * 0.18, 330, Math.PI * 0.18, Math.PI * 1.18);
  ctx.stroke();
  ctx.restore();

  const margin = 64;
  ctx.fillStyle = "#E9C46A";
  ctx.font = "900 34px Arial,sans-serif";
  ctx.fillText("ROHI INTERNATIONAL TRAVELS", margin, 76);
  ctx.fillStyle = "rgba(255,255,255,.62)";
  ctx.font = "700 18px Arial,sans-serif";
  ctx.fillText("GROUP FARE  •  LIVE TRAVEL OFFER", margin, 106);

  // Hero route card.
  posterRoundRect(ctx, margin, 140, width - margin * 2, 250, 34);
  ctx.fillStyle = "rgba(255,255,255,.075)";
  ctx.fill();
  ctx.strokeStyle = "rgba(233,196,106,.28)";
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = "#E9C46A";
  ctx.font = "900 18px Arial,sans-serif";
  ctx.fillText("FLIGHT ROUTE", margin + 30, 178);

  const routeSize = posterFitFont(ctx, route, width - margin * 2 - 60, 72, 42);
  ctx.font = "900 " + routeSize + "px Arial,sans-serif";
  ctx.fillStyle = "#FFFFFF";
  const routeLines = posterWrap(ctx, route, width - margin * 2 - 60, 2);
  let routeY = 250;
  for (const line of routeLines) {
    ctx.fillText(line, margin + 30, routeY);
    routeY += routeSize * 1.08;
  }

  ctx.fillStyle = "rgba(255,255,255,.72)";
  ctx.font = "800 24px Arial,sans-serif";
  ctx.fillText(airline, margin + 30, 355);

  // Flight details block.
  const detailY = 425;
  posterRoundRect(ctx, margin, detailY, width - margin * 2, 360, 30);
  ctx.fillStyle = "#FFFFFF";
  ctx.fill();

  ctx.fillStyle = "#061A3A";
  ctx.font = "900 24px Arial,sans-serif";
  ctx.fillText("FLIGHT DETAILS", margin + 30, detailY + 42);

  let y = detailY + 88;
  ctx.font = "800 25px Arial,sans-serif";
  for (const line of details) {
    posterRoundRect(ctx, margin + 30, y - 28, width - margin * 2 - 60, 58, 16);
    ctx.fillStyle = "#F4F6F9";
    ctx.fill();
    ctx.fillStyle = "#061A3A";
    const lines = posterWrap(ctx, line, width - margin * 2 - 100, 1);
    ctx.fillText(lines[0] || line, margin + 50, y + 10);
    y += 70;
  }

  // Baggage + fare chips.
  const chipY = detailY + 282;
  const chipW = (width - margin * 2 - 90) / 2;
  posterRoundRect(ctx, margin + 30, chipY, chipW, 58, 18);
  ctx.fillStyle = "#E9C46A";
  ctx.fill();
  ctx.fillStyle = "#061A3A";
  ctx.font = "900 20px Arial,sans-serif";
  ctx.fillText("BAGGAGE  " + baggage, margin + 50, chipY + 37);

  posterRoundRect(ctx, margin + 60 + chipW, chipY, chipW, 58, 18);
  ctx.fillStyle = "#061A3A";
  ctx.fill();
  ctx.strokeStyle = "rgba(233,196,106,.65)";
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = "#E9C46A";
  ctx.font = "900 20px Arial,sans-serif";
  ctx.fillText("FARE  " + fareLine, margin + 80 + chipW, chipY + 37);

  // Strong CTA area.
  const ctaY = 825;
  posterRoundRect(ctx, margin, ctaY, width - margin * 2, 350, 34);
  ctx.fillStyle = "rgba(255,255,255,.055)";
  ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,.10)";
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = "#E9C46A";
  ctx.font = "900 22px Arial,sans-serif";
  

  ctx.fillStyle = "#FFFFFF";
  ctx.font = "900 44px Arial,sans-serif";
  
  ctx.font = "800 28px Arial,sans-serif";
  ctx.fillStyle = "rgba(255,255,255,.78)";
  

  return await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error("Browser could not export the free poster image."));
    }, "image/png", 1);
  });
}


async function buildFreeTextPoster(title: string, text: string): Promise<Blob> {
  const canvas = document.createElement("canvas");
  canvas.width = 1080;
  canvas.height = 1350;
  const ctx = canvas.getContext("2d", { alpha: false });
  if (!ctx) throw new Error("Canvas is not supported in this browser.");
  const bg = ctx.createLinearGradient(0, 0, 1080, 1350);
  bg.addColorStop(0, "#061A3A");
  bg.addColorStop(1, "#0B2A55");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 1080, 1350);
  ctx.fillStyle = "#E9C46A";
  ctx.font = "900 30px Arial,sans-serif";
  ctx.fillText("ROHI INTERNATIONAL TRAVELS", 64, 82);
  posterRoundRect(ctx, 48, 125, 984, 1120, 32);
  ctx.fillStyle = "rgba(255,255,255,.08)";
  ctx.fill();
  ctx.strokeStyle = "rgba(233,196,106,.45)";
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = "#E9C46A";
  ctx.font = "900 42px Arial,sans-serif";
  const titleLines = posterWrap(ctx, title.toUpperCase(), 880, 2);
  let y = 220;
  for (const line of titleLines) {
    ctx.fillText(line, 92, y);
    y += 58;
  }
  ctx.strokeStyle = "rgba(233,196,106,.45)";
  ctx.beginPath();
  ctx.moveTo(92, y + 12);
  ctx.lineTo(988, y + 12);
  ctx.stroke();

  const sourceLines = text.slice(0, 700).split(String.fromCharCode(10)).slice(0, 10);
  const wrapAtSize = (size: number) => {
    ctx.font = "700 " + size + "px Arial,sans-serif";
    const result: string[] = [];
    for (const sourceLine of sourceLines) {
      const words = sourceLine.split(/\s+/).filter(Boolean);
      if (!words.length) { result.push(""); continue; }
      let line = "";
      for (const word of words) {
        const candidate = line ? line + " " + word : word;
        if (line && ctx.measureText(candidate).width > 880) {
          result.push(line);
          line = word;
        } else line = candidate;
      }
      if (line) result.push(line);
    }
    return result;
  };
  let bodySize = 30;
  let bodyLines = wrapAtSize(bodySize);
  while (bodySize > 20 && bodyLines.length * (bodySize + 13) > 850) {
    bodySize -= 1;
    bodyLines = wrapAtSize(bodySize);
  }
  ctx.font = "700 " + bodySize + "px Arial,sans-serif";
  ctx.fillStyle = "#FFFFFF";
  y += 82;
  const lineHeight = bodySize + 13;
  for (const line of bodyLines) {
    if (y + lineHeight > 1190) break;
    if (line) ctx.fillText(line, 92, y);
    y += lineHeight;
  }
  return await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => blob ? resolve(blob) : reject(new Error("Could not export free campaign image.")), "image/png", 1);
  });
}

function countryBadge(city: string): string {
  const c = city.trim().toUpperCase();
  const pk = ["PK","KHI","LHE","ISB","PEW","MUX","LYP","SKT","UET","KARACHI","LAHORE","ISLAMABAD","PESHAWAR","MULTAN","FAISALABAD","SIALKOT","QUETTA"];
  const sa = ["SA","JED","RUH","DMM","MED","ELQ","RIYADH","JEDDAH","DAMMAM","MEDINA","MADINAH","MAKKAH","QASSIM"];
  const ae = ["AE","DXB","AUH","SHJ","DUBAI","ABU DHABI","ABUDHABI","SHARJAH"];
  if (pk.includes(c)) return "PK";
  if (sa.includes(c)) return "SA";
  if (ae.includes(c)) return "AE";
  if (["QA","DOH","DOHA"].includes(c)) return "QA";
  if (["KW","KWI","KUWAIT"].includes(c)) return "KW";
  if (["OM","MCT","MUSCAT"].includes(c)) return "OM";
  if (["BH","BAH","BAHRAIN"].includes(c)) return "BH";
  if (["TR","IST","SAW","ISTANBUL"].includes(c)) return "TR";
  return "";
}

const FLAG_BY_BADGE: Record<string, string> = {
  PK: "🇵🇰", SA: "🇸🇦", AE: "🇦🇪", QA: "🇶🇦", KW: "🇰🇼", OM: "🇴🇲", BH: "🇧🇭", TR: "🇹🇷",
};

function buildShareText(f: Fare): string {
  const badge = countryBadge(f.destination) || countryBadge(f.destination_code) || countryBadge(f.origin);
  const flag = FLAG_BY_BADGE[badge] ?? "✈️";
  const lines: string[] = [];

  const origin = (f.origin || "").toUpperCase();
  const dest = (f.destination || "").toUpperCase();

  lines.push(`🔥 *URGENT SEAT ALERT! ${origin} TO ${dest} DIRECT FLIGHTS!* 🔥`);
  lines.push("");
  lines.push(`${flag} *${origin} ${dest}*`);
  lines.push("");
  if (f.airline) lines.push(`${f.airline.toUpperCase()}`);
  lines.push("");

  const legs = flightLinesFor(f);
  if (legs.length) {
    legs.forEach((l) => lines.push(l.toUpperCase()));
  }

  const bag = (f.baggage ?? "").trim() || "20+10 KG";
  const fare = (f.price_text ?? "").trim();

  lines.push("");
  lines.push(`Baggage: ${bag}`);
  if (fare && !fare.toLowerCase().includes("fare on whatsapp")) {
    lines.push("");
    lines.push(`Fare: ${fare.toUpperCase()}`);
  }

  // No automatic agency/contact footer or portal link.

  return lines.join("\n");
}


function slugify(s: string) {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
}

/** Clipboard write that also works inside sandboxed preview iframes. */
async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch { /* fall through to legacy path */ }
  try {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.top = "-1000px";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    ta.setSelectionRange(0, ta.value.length);
    const ok = document.execCommand("copy");
    ta.remove();
    return ok;
  } catch { return false; }
}

function CopyBtn({ text, label = "Copy" }: { text: string; label?: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        const ok = await copyText(text);
        if (!ok) { window.prompt("Copy the text below (Ctrl/Cmd + C):", text); return; }
        setDone(true);
        setTimeout(() => setDone(false), 1400);
      }}
      className="inline-flex items-center gap-1.5 rounded-md border border-navy/15 bg-white px-2.5 py-1.5 text-[11px] font-bold uppercase tracking-wide text-navy hover:bg-secondary"
    >
      {done ? <Check className="h-3.5 w-3.5 text-success" /> : <CopyIcon className="h-3.5 w-3.5" />}
      {done ? "Copied" : label}
    </button>
  );
}


function sanitizedEmailHtml(html: string, emptyMessage: string) {
  return DOMPurify.sanitize(html || emptyMessage, {
    USE_PROFILES: { html: true },
    FORBID_TAGS: ["script", "iframe", "object", "embed", "form"],
  });
}

function sanitizeMarketingHtml(html: string, emptyMessage: string) {
  return DOMPurify.sanitize(html || emptyMessage, {
    USE_PROFILES: { html: true },
    FORBID_TAGS: ["script", "iframe", "object", "embed", "form"],
  });
}

function MarketingPage() {
  const router = useRouter();
  const logout = useServerFn(adminLogout);
  const { data: fares = [] } = useQuery(faresQuery);
  const [tab, setTab] = useState<"studio" | "saved" | "email" | "social">("studio");

  async function onLogout() {
    try { await logout(); } catch {}
    router.navigate({ to: "/admin" });
  }

  return (
    <div className="min-h-screen bg-background animate-premium-fade">
      <header className="border-b border-[rgba(255,255,255,0.10)] bg-navy text-white">
        <div className="mx-auto flex max-w-[1600px] items-center justify-between px-4 py-4">
          <div className="flex items-center gap-3">
            <Plane className="h-5 w-5 -rotate-45 text-white" />
            <div>
              <p className="font-sans text-lg font-semibold">Admin Panel</p>
              <p className="text-[11px] font-medium text-white/70">Marketing studio</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <AdminHeaderExtras />
            <a href="/" className="inline-flex items-center gap-1.5 rounded-full border border-[#3d3d3a] bg-[#262624] px-3 py-1.5 text-[13px] font-medium text-white transition-colors hover:border-[#55554f] hover:bg-[#34342f]"><Home className="h-3.5 w-3.5" /> Home</a>
            <button onClick={onLogout} className="inline-flex items-center gap-2 rounded-lg bg-[var(--accent)] px-3 py-1.5 text-[13px] font-medium text-white transition-colors hover:bg-[var(--accent-hover)]">
              <LogOut className="h-3.5 w-3.5" /> Logout
            </button>
          </div>
        </div>
        <AdminTabs />
      </header>

      <div className="mx-auto max-w-[1400px] px-4 py-6 space-y-4">
        {/* AdminNotifications is now globally mounted in __root */}
        <div className="mb-2">
          <div className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-gold" />
            <h1 className="font-sans text-2xl font-black text-navy">Marketing Studio</h1>
          </div>
          <p className="mt-1 max-w-3xl text-sm text-muted-foreground">
            Create, automate, save, and send marketing campaigns from one place.
          </p>
        </div>

        <div className="mb-5 flex flex-wrap gap-2">
          {([
            ["studio", "Marketing Studio", Sparkles],
            ["saved", "Saved Campaigns", Bookmark],
            ["email", "Email Marketing", Megaphone],
            ["social", "Social Media", Share2],
          ] as const).map(([id, label, Icon]) => (
            <button key={id} onClick={() => setTab(id)} className={"inline-flex min-h-9 items-center gap-1.5 rounded-full px-3.5 text-[11px] font-extrabold uppercase tracking-wide transition-all " + (tab === id ? "bg-navy text-white shadow-sm" : "border border-navy/15 bg-white text-navy hover:bg-navy hover:text-white")}>
              <Icon className="h-3.5 w-3.5" /> {label}
            </button>
          ))}
        </div>

        {tab === "studio" && <GroupFaresStudio fares={fares} />}
        {tab === "saved" && <SavedList />}
        {tab === "email" && <EmailNewsletter fares={fares} />}
        {tab === "social" && <SocialMediaTab fares={fares} />}
      </div>
    </div>
  );
}

/* ---------------------------- FREE COPY / MEDIA STUDIO ---------------------------- */

function GroupFaresStudio({ fares }: { fares: Fare[] }) {
  const [q, setQ] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(fares.find((f) => !f.is_deleted)?.id ?? null);
  const [language, setLanguage] = useState<"english" | "urdu" | "roman-urdu" | "mixed">("mixed");
  const [tone, setTone] = useState<"viral" | "premium" | "urgent" | "friendly">("urgent");
  const [shareFare, setShareFare] = useState(false);
  const [copy, setCopy] = useState<MarketingCopy | null>(null);
  const [image, setImage] = useState<string | null>(null);
  const [video, setVideo] = useState<string | null>(null);
  const [videoExt, setVideoExt] = useState<"mp4" | "webm">("mp4");
  const [busy, setBusy] = useState<null | "copy" | "image" | "auto">(null);
  const [error, setError] = useState<string | null>(null);
  const [lastGeneratedAt, setLastGeneratedAt] = useState<string | null>(null);
  const [instructions, setInstructions] = useState("");
  const [instructionsOpen, setInstructionsOpen] = useState(false);
  const [shareState, setShareState] = useState<"shared" | "copied" | "text-only" | "failed" | null>(null);

  const liveFares = fares.filter((f) => !f.is_deleted);
  const list = liveFares.filter((f) => {
    const hay = [f.origin, f.destination, f.origin_code, f.destination_code, f.airline, f.flight_date, f.group_type, f.category].join(" ").toLowerCase();
    return hay.includes(q.trim().toLowerCase());
  });
  const fare = liveFares.find((f) => f.id === selectedId) ?? list[0] ?? null;

  function defaultInstructions(f: Fare) {
    const route = (f.origin_code || f.origin) + " → " + (f.destination_code || f.destination);
    const details = flightLinesFor(f).join("\n") || (fmtDate(f.flight_date) + " " + route);
    return [
      "Create a ROHI INTERNATIONAL TRAVELS Group Fare marketing pack.",
      "Group Fare: " + route,
      "Airline: " + (f.airline || "Airline").toUpperCase(),
      "Flight details:\n" + details,
      "Baggage: " + ((f.baggage || "").trim() || "Baggage as listed"),
      "Fare: " + ((f.price_text || "").trim() || "FARE ON WHATSAPP"),
      f.seats ? "Seats: " + f.seats : "",
      "",
      "Required WhatsApp-ready message structure:",
      "💥 *Lowest Fares | All Airlines Available* 💥",
      "WEB & GDS",
      "ROHI INTERNATIONAL TRAVELS",
      "📲 *Book Now*",
      "*" + AGENCY_PHONE + "*",
      "",
      "Use only the supplied live fare details. Never invent fare, seats, dates, baggage, availability or airline claims.",
    ].filter(Boolean).join("\n");
  }

  function promptForFare(f: Fare) {
    return instructions.trim() || defaultInstructions(f);
  }

  useEffect(() => {
    if (fare && !instructions.trim()) setInstructions(defaultInstructions(fare));
    // Keep editable instructions aligned to the selected fare; preserve manual edits while staying on the same fare.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedId]);

  function displayText(f: Fare) {
    const route = ((f.origin_code || f.origin) + " → " + (f.destination_code || f.destination)).toUpperCase();
    const lines = [
      "💥 *" + route + " — GROUP FARE* 💥",
      (f.airline || "").toUpperCase(),
      ...flightLinesFor(f).map((l) => l.toUpperCase()),
      "BAGGAGE: " + (f.baggage || "AS LISTED").toUpperCase(),
      f.price_text ? "FARE: " + formatFareAmount(f.price_text).toUpperCase() : "FARE: ON WHATSAPP",
      f.seats ? "SEATS: " + String(f.seats).toUpperCase() : "",
      "",
      "*" + AGENCY_NAME + "*",
      "📲 *Book Now*",
      "*" + AGENCY_PHONE + "*",
    ];
    return lines.filter(Boolean).join("\n");
  }

  async function generateAll(f: Fare) {
    // FREE PACK: deliberately uses only the browser-local poster renderer + MediaRecorder.
    // It must never call AI/server generation, so selecting a fare or pressing this button
    // does not consume AI image/copy credits.
    setError(null); setBusy("auto"); setImage(null); setVideo(null);
    try {
      const poster = await buildFreePoster(f, shareFare);
      if (!poster) throw new Error("Could not build the free local image. Try again.");
      const posterUrl = URL.createObjectURL(poster);
      setImage(posterUrl);

      try {
        const reel = await buildReel({
          images: [posterUrl],
          headline: (f.origin_code || f.origin) + " → " + (f.destination_code || f.destination),
          route: (f.origin || f.origin_code) + " → " + (f.destination || f.destination_code),
          airline: f.airline || "GROUP FARE",
          flightDetails: flightLinesFor(f),
          baggage: f.baggage || undefined,
          fare: shareFare && f.price_text && !/whatsapp/i.test(f.price_text) ? formatFareAmount(f.price_text) : undefined,
          seats: f.seats ? String(f.seats) : undefined,
          cta: "WhatsApp ROHI for booking & assistance",
          seconds: 12,
          music: true,
        });
        setVideoExt(reel.ext);
        setVideo(URL.createObjectURL(reel.blob));
      } catch (reelError) {
        setVideo(null);
        const message = reelError instanceof Error ? reelError.message : "Unknown browser recording error.";
        setError("Free image created successfully, but the local reel could not be recorded: " + message);
      }
      setLastGeneratedAt(new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not generate the free marketing pack.");
    } finally { setBusy(null); }
  }

  // FREE AUTO BUILD: changing the selected fare rebuilds image + reel locally.
  // No AI/server generation is called, so this never consumes AI credits.
  useEffect(() => {
    setCopy(null);
    setImage(null);
    setVideo(null);
    if (fare) void generateAll(fare);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedId]);

  async function generateCopyOnly() {
    if (!fare) return;
    setError(null); setBusy("copy");
    try {
      setCopy(freeCopyForFare(fare, language, tone, shareFare));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not generate free copy.");
    } finally {
      setBusy(null);
    }
  }

  async function regenerateImage() {
    if (!fare) return;
    setError(null); setBusy("image");
    try {
      const poster = await buildFreePoster(fare, shareFare);
      setImage(URL.createObjectURL(poster));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not rebuild the free image.");
    } finally {
      setBusy(null);
    }
  }

  async function saveCurrentCampaign() {
    if (!fare) return;
    const savedImage = image ? await dataUrlFromObjectUrl(image) : undefined;
    const generated = copy || freeCopyForFare(fare, language, tone, shareFare);
    const snapshot: SavedItem = {
      id: crypto.randomUUID(),
      createdAt: new Date().toISOString(),
      title: ((fare.origin || fare.origin_code) + " → " + (fare.destination || fare.destination_code)).toUpperCase() + " · " + (fare.airline || "Group Fare"),
      text: generated.status,
      image: savedImage,
      serviceId: "group-air-tickets",
      serviceTitle: "Group Air Tickets",
      channel: "status",
      language,
      tone,
      shareFare,
      status: generated.status,
      broadcast: generated.broadcast,
      community: generated.community,
      hashtags: generated.hashtags,
      imagePrompt: generated.imagePrompt,
      fareSnapshot: {
        id: fare.id,
        origin: fare.origin,
        destination: fare.destination,
        origin_code: fare.origin_code,
        destination_code: fare.destination_code,
        airline: fare.airline,
        flight_date: fare.flight_date,
        flight_details: fare.flight_details,
        baggage: fare.baggage,
        price_text: fare.price_text,
        seats: fare.seats,
        vendor_fare: fare.vendor_fare,
        vendor_name: fare.vendor_name,
      },
    };
    const existing = loadSaved();
    const next = [snapshot, ...existing.filter((x) => x.id !== snapshot.id)].slice(0, 50);
    try {
      await upsertMarketingCampaigns({ data: { campaigns: [snapshot] } });
      window.localStorage.setItem(SAVED_KEY, JSON.stringify(next));
      setLastGeneratedAt("Saved to website " + new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }));
    } catch (e) {
      try { window.localStorage.setItem(SAVED_KEY, JSON.stringify(next.map((x) => ({ ...x, image: undefined })))); } catch { /* cloud save error is shown below */ }
      setError(e instanceof Error ? "Cloud save failed: " + e.message : "Cloud save failed. Please try again.");
    }
  }

  const text = fare
    ? (shareFare
      ? (copy?.status?.trim() || displayText(fare))
      : (copy?.status?.trim() || displayText(fare)).replace(/\n?FARE:\s*[^\n]*/gi, ""))
    : "";
  const field = "w-full rounded-xl border border-navy/10 bg-white px-3 py-2.5 text-sm text-navy outline-none focus:border-gold";
  const label = "mb-1.5 block text-[10px] font-black uppercase tracking-[0.14em] text-navy/55";

  return (
    <div className="space-y-4">
      <section className="overflow-hidden rounded-2xl border border-navy/10 bg-white shadow-sm">
        <div className="flex flex-col gap-4 border-b border-navy/10 bg-navy p-5 text-white lg:flex-row lg:items-center lg:justify-between">
          <div>
            <div className="flex items-center gap-2"><Megaphone className="h-5 w-5 text-gold" /><h2 className="text-lg font-black">Group Fares Available</h2></div>
            <p className="mt-1 text-xs text-white/65">Select a live group fare. Free image + reel generation runs locally in your browser — no AI credits.</p>
          </div>
          <div className="rounded-xl border border-white/15 bg-white/10 px-4 py-2 text-right"><div className="text-[9px] font-black uppercase tracking-[0.15em] text-white/55">Live Group Fares</div><div className="text-xl font-black">{liveFares.length}</div></div>
        </div>

        <div className="grid gap-4 p-4 lg:grid-cols-[minmax(260px,0.85fr)_minmax(360px,1.15fr)]">
          <section className="overflow-hidden rounded-xl border border-navy/10 bg-secondary/20">
            <div className="border-b border-navy/10 p-3">
              <div className="mb-2 flex items-center justify-between"><h3 className="text-xs font-black uppercase tracking-widest text-navy">Group fare</h3><span className="text-[10px] font-bold text-muted-foreground">{list.length} shown</span></div>
              <div className="relative"><Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-muted-foreground" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search route, airline, date" className={field + " pl-9"} /></div>
              <div className="mt-3 grid grid-cols-[minmax(0,1.45fr)_minmax(90px,0.8fr)_minmax(80px,0.75fr)_minmax(80px,0.75fr)] gap-2 px-2 text-[8px] font-black uppercase tracking-wider text-muted-foreground"><span>Flight Details</span><span>Baggage</span><span>V.FARE</span><span>VENDOR</span></div>
            </div>
            <div className="max-h-[540px] overflow-y-auto p-2">
              {list.map((f) => {
                const active = f.id === fare?.id;
                return <button key={f.id} type="button" onClick={() => { setSelectedId(f.id); setCopy(null); setImage(null); setVideo(null); setError(null); }} className={"mb-2 flex w-full items-center gap-3 rounded-xl border p-3 text-left transition-all " + (active ? "border-gold bg-gold/10 shadow-sm" : "border-transparent bg-white hover:border-navy/10 hover:shadow-sm")}>
                  <span className="flex h-10 w-12 shrink-0 items-center justify-center rounded-lg border border-navy/10 bg-white p-1"><AirlineLogo name={f.airline} height={26} /></span>
                  <span className="grid min-w-0 flex-1 grid-cols-[minmax(0,1.45fr)_minmax(90px,0.8fr)_minmax(80px,0.75fr)_minmax(80px,0.75fr)] items-center gap-2"><span className="min-w-0"><span className="block truncate text-[10px] font-normal text-navy/55">{f.origin_code} → {f.destination_code}</span><span className="block truncate text-[11px] font-black uppercase text-navy">{f.origin || f.origin_code} → {f.destination || f.destination_code}</span><span className="mt-0.5 block truncate text-[9px] font-semibold text-muted-foreground">{f.airline}</span><span className="block truncate text-[8px] text-muted-foreground">{flightLinesFor(f).join(" | ")}</span></span><span className="truncate text-[10px] font-bold text-navy">{f.baggage || "—"}</span><span className="truncate text-[10px] font-black text-navy">{f.vendor_fare || "—"}</span><span className="truncate text-[10px] font-bold text-navy">{f.vendor_name || "—"}</span></span>
                </button>;
              })}
              {list.length === 0 && <p className="p-6 text-center text-xs text-muted-foreground">No live group fares match your search.</p>}
            </div>
          </section>

          <section className="space-y-4">
            {fare ? <>
              <div className="rounded-xl border border-navy/10 bg-secondary/20 p-4">
                <div className="mb-3 flex flex-wrap items-start justify-between gap-3"><div className="min-w-0"><p className="text-[9px] font-black uppercase tracking-[0.15em] text-muted-foreground">Selected group fare</p><p className="mt-1 text-[11px] font-normal text-navy/55">{fare.origin_code} → {fare.destination_code}</p><h3 className="mt-0.5 text-base font-black uppercase text-navy">{fare.origin || fare.origin_code} → {fare.destination || fare.destination_code}</h3><p className="mt-1 text-xs font-bold text-navy/65">{fare.airline}</p></div><div className="flex items-center gap-2"><CopyBtn text={text} label="Copy WhatsApp Status" /><label className="flex items-center gap-2 rounded-xl border border-navy/10 bg-white px-3 py-1.5 cursor-pointer"><input type="checkbox" checked={shareFare} onChange={(e) => setShareFare(e.target.checked)} className="h-4 w-4 accent-navy" /><span><span className="block text-[9px] font-black uppercase tracking-wide text-navy">Enable fare sharing</span><span className="block text-[8px] font-semibold text-muted-foreground">{shareFare ? "Fare/price may be included." : "OFF — fare is NEVER shared."}</span></span></label><span className="rounded-full bg-gold/15 px-3 py-1.5 text-[9px] font-black uppercase tracking-widest text-navy">Live</span></div></div>
                <div className="space-y-3"><div><div className="grid gap-2 sm:grid-cols-2">{flightLinesFor(fare).map((line, i) => <div key={line + i} className="rounded-lg bg-white px-3 py-2 text-[11px] font-bold text-navy shadow-sm">{line}</div>)}</div></div><div className="rounded-lg border border-navy/10 bg-white px-3 py-2.5 text-[11px] font-black text-navy shadow-sm"><span className="text-muted-foreground">BAGGAGE:</span> {fare.baggage || "As listed"}</div><div className="rounded-lg border border-navy/10 bg-white px-3 py-2.5 text-[11px] font-black text-navy shadow-sm"><span className="text-muted-foreground">FARE:</span> {formatFareAmount(fare.price_text || "On WhatsApp")}</div></div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <label><span className={label}>Auto tone + language</span><div className="grid grid-cols-2 gap-2"><select value={tone} onChange={(e) => setTone(e.target.value as typeof tone)} className={field}><option value="urgent">Urgent</option><option value="viral">Viral</option><option value="premium">Premium</option><option value="friendly">Friendly</option></select><select value={language} onChange={(e) => setLanguage(e.target.value as typeof language)} className={field}><option value="mixed">Urdu + English</option><option value="english">English</option><option value="urdu">Urdu</option><option value="roman-urdu">Roman Urdu</option></select></div></label>
                <div><span className={label}>Actions</span><div className="grid grid-cols-2 gap-2"><button type="button" disabled={!!busy} onClick={() => { setInstructions(instructions || defaultInstructions(fare)); setInstructionsOpen(true); }} className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl border border-navy/15 bg-white px-3 text-[10px] font-black uppercase tracking-wide text-navy disabled:opacity-50"><Wand2 className="h-4 w-4" /> Instructions</button><button type="button" disabled={!!busy} onClick={() => void generateAll(fare)} className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl bg-navy px-3 text-[10px] font-black uppercase tracking-wide text-white disabled:opacity-50">{busy === "auto" ? <RefreshCw className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />} {image || video ? "Regenerate Free Pack" : "Generate Free Pack"}</button></div></div>
              </div>

              <div className="grid gap-4 xl:grid-cols-2">
                <div className="rounded-xl border border-navy/10 bg-white p-4 shadow-sm">
                  <div className="mb-3 flex items-center justify-between"><div><p className="text-[9px] font-black uppercase tracking-[0.15em] text-muted-foreground">Free Image</p><h3 className="mt-1 text-sm font-black text-navy">FREE local generation</h3></div><button type="button" disabled={!!busy} onClick={() => void regenerateImage()} className="inline-flex items-center gap-1.5 rounded-lg border border-navy/10 px-2.5 py-1.5 text-[10px] font-black uppercase text-navy disabled:opacity-50"><RefreshCw className={"h-3.5 w-3.5 " + (busy === "image" ? "animate-spin" : "")} /> Rebuild Free</button></div>
                  {image ? <img src={image} alt={(fare.origin || "") + " to " + (fare.destination || "") + " group fare"} className="max-h-[440px] w-full rounded-xl border border-navy/10 object-contain bg-secondary/20" /> : <div className="flex min-h-[300px] items-center justify-center rounded-xl border border-dashed border-navy/15 bg-secondary/20 text-center text-xs text-muted-foreground">Press “Generate Free Pack” to build the image + reel locally.</div>}
                  {image && <div className="mt-3 flex flex-wrap gap-2"><button type="button" onClick={() => download(image, "rohi-group-fare-" + slugify((fare.origin_code || "") + "-" + (fare.destination_code || "")) + ".png")} className="inline-flex items-center gap-1.5 rounded-lg border border-navy/10 px-3 py-2 text-[10px] font-black uppercase text-navy"><Download className="h-4 w-4" /> Download</button><button type="button" disabled={shareState === "copied" || shareState === "shared"} onClick={async () => { setShareState(null); const result = await shareImageAndCaption(image, text); setShareState(result); setTimeout(() => setShareState(null), 2200); }} className="inline-flex items-center gap-1.5 rounded-lg bg-[#25D366] px-3 py-2 text-[10px] font-black uppercase text-white disabled:opacity-60"><MessageCircle className="h-4 w-4" /> {shareState === "shared" ? "Shared" : shareState === "copied" ? "Image + Caption Copied" : shareState === "text-only" ? "Caption Copied" : "Share Image + Caption"}</button></div>}
                </div>

                <div className="rounded-xl border border-navy/10 bg-white p-4 shadow-sm">
                  <div className="mb-3 flex items-center justify-between"><div className="flex items-center gap-2"><Film className="h-4 w-4 text-gold" /><div><p className="text-[9px] font-black uppercase tracking-[0.15em] text-muted-foreground">Free Reel / Video</p><h3 className="text-sm font-black text-navy">FREE local generation</h3></div></div>{video && <button type="button" onClick={() => download(video, "rohi-group-fare-" + slugify((fare.origin_code || "") + "-" + (fare.destination_code || "")) + "." + videoExt)} className="inline-flex items-center gap-1.5 rounded-lg border border-navy/10 px-3 py-2 text-[10px] font-black uppercase text-navy"><Download className="h-4 w-4" /> Download Video</button>}</div>
                  {video ? <video src={video} controls playsInline className="max-h-[520px] w-full rounded-xl bg-black object-contain" /> : <div className="flex min-h-[300px] items-center justify-center rounded-xl border border-dashed border-navy/15 bg-secondary/20 text-center text-xs text-muted-foreground">Click “Regenerate Free Pack” to rebuild the free image + reel.</div>}
                </div>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-secondary/40 px-4 py-3"><div><p className="text-[9px] font-black uppercase tracking-[0.15em] text-muted-foreground">Changes Daily Auto</p><p className="text-xs font-semibold text-navy">Live fare data is read from the admin fare list each time this studio opens.</p></div>{lastGeneratedAt && <span className="text-[10px] font-bold text-muted-foreground">Generated {lastGeneratedAt}</span>}</div>
            </> : <div className="flex min-h-[520px] items-center justify-center rounded-xl border border-dashed border-navy/15 bg-secondary/20 p-8 text-center"><div><Plane className="mx-auto h-10 w-10 -rotate-45 text-navy/30" /><h3 className="mt-3 text-sm font-black text-navy">No live group fares available</h3><p className="mt-1 text-xs text-muted-foreground">Add or activate a fare in the admin fare manager and it will appear here automatically.</p></div></div>}
          </section>
        </div>
      </section>
      {instructionsOpen && fare && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-navy/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-3xl rounded-2xl bg-white p-5 shadow-2xl">
            <div className="mb-3 flex items-center justify-between gap-3">
              <div><p className="text-[9px] font-black uppercase tracking-[0.15em] text-muted-foreground">Free Instructions</p><h3 className="text-lg font-black text-navy">Customize free marketing instructions</h3></div>
              <button type="button" onClick={() => setInstructionsOpen(false)} className="rounded-lg border border-navy/10 px-3 py-1.5 text-xs font-bold text-navy">Close</button>
            </div>
            <textarea value={instructions} onChange={(e) => setInstructions(e.target.value)} className="h-[360px] w-full rounded-xl border border-navy/15 bg-secondary/20 p-4 font-mono text-xs leading-relaxed text-navy outline-none focus:border-gold" />
            <div className="mt-3 flex flex-wrap justify-end gap-2">
              <button type="button" onClick={() => setInstructions(defaultInstructions(fare))} className="rounded-xl border border-navy/15 bg-white px-4 py-2 text-xs font-bold text-navy">Reset Default</button>
              <button type="button" onClick={() => { setInstructionsOpen(false); void generateCopyOnly(); }} className="rounded-xl bg-navy px-4 py-2 text-xs font-black uppercase tracking-wide text-white">Save & Generate Free Copy</button>
            </div>
          </div>
        </div>
      )}
      {error && <div className="rounded-xl border border-destructive/20 bg-destructive/5 px-4 py-3 text-xs font-semibold text-destructive">{error}</div>}
    </div>
  );
}

function TextCard({ icon: Icon, title, text }: { icon: React.ComponentType<{ className?: string }>; title: string; text: string }) {
  return (
    <section className="flex flex-col rounded-2xl border border-navy/10 bg-white p-4 shadow-sm">
      <div className="mb-2 flex items-center justify-between gap-2">
        <p className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-widest text-navy">
          <Icon className="h-3.5 w-3.5 text-gold" /> {title}
        </p>
        <CopyBtn text={text} />
      </div>
      <pre className="flex-1 whitespace-pre-wrap break-words font-sans text-[13px] leading-relaxed text-navy">{text}</pre>
      <button onClick={() => openWhatsApp(text)}
        className="mt-3 inline-flex items-center justify-center gap-1.5 rounded-md bg-whatsapp px-3 py-2 text-[11px] font-bold uppercase tracking-wide text-whatsapp-foreground">
        <MessageCircle className="h-3.5 w-3.5" /> Send on WhatsApp
      </button>
    </section>
  );
}

function limitWhatsAppStatus(value: string): string {
  return value.slice(0, 700).split("\n").slice(0, 10).join("\n");
}

function SavedList() {
  const [items, setItems] = useState<SavedItem[]>([]);
  const [storageReady, setStorageReady] = useState(false);
  const [serviceId, setServiceId] = useState("all");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [campaignTitle, setCampaignTitle] = useState("");
  const [selectedServiceId, setSelectedServiceId] = useState("group-air-tickets");
  const [draftText, setDraftText] = useState("");
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [serviceItems, setServiceItems] = useState<MarketingService[]>(loadServices());
  const [editingServiceId, setEditingServiceId] = useState<string | null>(null);
  const [editingServiceTitle, setEditingServiceTitle] = useState("");
  const [editingServiceDescription, setEditingServiceDescription] = useState("");
  const [language, setLanguage] = useState<"english" | "urdu" | "roman-urdu" | "mixed">("mixed");
  const [tone, setTone] = useState<"viral" | "premium" | "urgent" | "friendly">("urgent");
  const [shareFare, setShareFare] = useState(false);
  const [image, setImage] = useState<string | null>(null);
  const [video, setVideo] = useState<string | null>(null);
  const [videoExt, setVideoExt] = useState<"mp4" | "webm">("mp4");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function hydrateCampaigns() {
      const localItems = loadSaved();
      try {
        const cloudItems = await listMarketingCampaigns() as SavedItem[];
        const cloudIds = new Set(cloudItems.map((item) => item.id));
        const localOnly = localItems.filter((item) => !cloudIds.has(item.id));
        if (localOnly.length) await upsertMarketingCampaigns({ data: { campaigns: localOnly } });
        const mergedById = new Map<string, SavedItem>();
        cloudItems.forEach((item) => mergedById.set(item.id, item));
        localOnly.forEach((item) => mergedById.set(item.id, item));
        const merged = [...mergedById.values()].sort((a, b) => (b.createdAt || "").localeCompare(a.createdAt || ""));
        if (cancelled) return;
        setItems(merged);
        setSelectedId(merged[0]?.id ?? null);
        window.localStorage.setItem(SAVED_KEY, JSON.stringify(merged));
        setStorageReady(true);
      } catch (e) {
        if (cancelled) return;
        setItems(localItems);
        setSelectedId(localItems[0]?.id ?? null);
        setError(e instanceof Error ? "Could not load campaigns from the website: " + e.message : "Could not load cloud campaigns.");
        setStorageReady(true);
      }
    }
    void hydrateCampaigns();
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    if (!storageReady) return;
    try { window.localStorage.setItem(SAVED_KEY, JSON.stringify(items)); } catch { /* browser cache is optional */ }
  }, [items, storageReady]);

  const selected = items.find((x) => x.id === selectedId) ?? null;
  const services = serviceItems;
  const filtered = items.filter((x) => serviceId === "all" || x.serviceId === serviceId);

  function persistServices(next: MarketingService[]) {
    setServiceItems(next);
    window.localStorage.setItem(SERVICE_KEY, JSON.stringify(next));
  }
  function startEditService(s: MarketingService) {
    setEditingServiceId(s.id);
    setEditingServiceTitle(s.title);
    setEditingServiceDescription(s.description);
  }
  function saveServiceEdit() {
    if (!editingServiceId || !editingServiceTitle.trim()) return;
    const next = serviceItems.map((s) => s.id === editingServiceId ? { ...s, title: editingServiceTitle.trim(), description: editingServiceDescription.trim() || s.description } : s);
    persistServices(next);
    const edited = next.find((s) => s.id === editingServiceId);
    if (edited) {
      const updated = items.map((x) => x.serviceId === edited.id ? { ...x, serviceTitle: edited.title } : x);
      setItems(updated);
      window.localStorage.setItem(SAVED_KEY, JSON.stringify(updated));
    }
    setEditingServiceId(null);
  }
  function addService() {
    const title = prompt("Service name:");
    if (!title?.trim()) return;
    const description = prompt("Service description:", "Create and manage campaigns for this service.") || "";
    const id = title.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") + "-" + Date.now().toString(36);
    persistServices([...serviceItems, { id, title: title.trim(), description: description.trim() }]);
    setServiceId(id);
    setSelectedId(null);
  }
  function deleteService(s: MarketingService) {
    const count = items.filter((x) => x.serviceId === s.id).length;
    if (!confirm(count ? "Delete this service? Its saved campaigns will remain under All Campaigns but will no longer be assigned to this service." : "Delete this service?")) return;
    persistServices(serviceItems.filter((x) => x.id !== s.id));
    if (count) {
      const next = items.map((x) => x.serviceId === s.id ? { ...x, serviceId: undefined, serviceTitle: undefined } : x);
      setItems(next);
      window.localStorage.setItem(SAVED_KEY, JSON.stringify(next));
    }
    if (serviceId === s.id) {
      setServiceId("all");
      setSelectedId(items[0]?.id ?? null);
    }
  }

  function openService(id: string) {
    setServiceId(id);
    // Open the newest campaign saved in this service so its image and video load right away.
    const first = items.find((x) => x.serviceId === id);
    setSelectedId(first?.id ?? null);
  }

  async function createServiceCampaign(service: MarketingService) {
    setError(null);
    setSaveMessage(null);
    const statusText = limitWhatsAppStatus(serviceStatusText(service));
    const item: SavedItem = {
      id: "svc-" + service.id + "-" + Date.now().toString(36),
      createdAt: new Date().toISOString(),
      title: service.title,
      text: statusText,
      status: statusText,
      serviceId: service.id,
      serviceTitle: service.title,
      channel: "status",
      language: "mixed",
      tone: "urgent",
      shareFare: false,
    };
    try {
      await upsertMarketingCampaigns({ data: { campaigns: [item] } });
      const next = [item, ...items];
      setItems(next);
      try { window.localStorage.setItem(SAVED_KEY, JSON.stringify(next)); } catch { /* browser cache is optional */ }
      setSelectedId(item.id);
      setSaveMessage("Campaign saved to the website. Edit the text, then press Save.");
    } catch (e) {
      setError(e instanceof Error ? "Could not save campaign: " + e.message : "Could not save campaign.");
    }
  }

  function serviceStatusText(service: MarketingService): string {
    return [
      `📢 *${service.title.toUpperCase()}*`,
      "",
      service.description.trim(),
      // No automatic agency/contact footer.
    ].join(String.fromCharCode(10));
  }

  useEffect(() => {
    if (!selected) return;
    setCampaignTitle(selected.title || "");
    setSelectedServiceId(selected.serviceId || "group-air-tickets");
    setDraftText(limitWhatsAppStatus(selected.status ?? selected.text ?? ""));
    setLanguage(selected.language || "mixed");
    setTone(selected.tone || "urgent");
    setShareFare(Boolean(selected.shareFare));
    setImage(selected.image || null);
    setVideo(null);
    setVideoExt("mp4");
    setError(null);
    setSaveMessage(null);
  }, [selectedId]);

  function currentFare(): Fare | null {
    const s = selected?.fareSnapshot;
    if (!s?.origin && !s?.origin_code) return null;
    return s as Fare;
  }

  function freeCopy() {
    const f = currentFare();
    if (!f) return null;
    return freeCopyForFare(f, language, tone, shareFare);
  }

  const generated = freeCopy();
  const liveText = draftText;

  async function saveSelectedChanges() {
    if (!selected) return;
    setError(null);
    setSaveMessage(null);
    try {
      const service = services.find((s) => s.id === selectedServiceId);
      const savedImage = image?.startsWith("blob:") ? await dataUrlFromObjectUrl(image) : image || selected.image;
      const campaignWithoutInstructions = Object.fromEntries(Object.entries(selected).filter(([key]) => key !== "instructions")) as SavedItem;
      const updatedItem: SavedItem = {
        ...campaignWithoutInstructions,
        title: campaignTitle.trim() || selected.title,
        serviceId: selectedServiceId,
        serviceTitle: service?.title || selectedServiceId,
        language,
        tone,
        shareFare,
        channel: "status",
        status: draftText,
        broadcast: undefined,
        community: undefined,
        hashtags: generated?.hashtags || selected.hashtags,
        imagePrompt: generated?.imagePrompt || selected.imagePrompt,
        text: draftText,
        image: savedImage || selected.image,
      };
      const next = items.map((x) => x.id === selected.id ? updatedItem : x);
      await upsertMarketingCampaigns({ data: { campaigns: [updatedItem] } });
      window.localStorage.setItem(SAVED_KEY, JSON.stringify(next));
      setItems(next);
      setSaveMessage("Changes saved to the website and available across devices.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not save campaign changes. Browser storage may be full.");
    }
  }

  async function generateFreeImage() {
    if (!selected) return;
    setBusy(true); setError(null);
    try {
      const campaignText = limitWhatsAppStatus(draftText || selected.status || selected.text || "");
      const blob = await buildFreeTextPoster(campaignTitle || selected.title, campaignText);
      setImage(URL.createObjectURL(blob));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not generate the free image.");
    } finally { setBusy(false); }
  }

  async function generateFreeReel() {
    if (!selected) return;
    setBusy(true); setError(null);
    try {
      const campaignText = limitWhatsAppStatus(draftText || selected.status || selected.text || "");
      let imageUrl = image;
      if (!imageUrl) {
        const blob = await buildFreeTextPoster(campaignTitle || selected.title, campaignText);
        imageUrl = URL.createObjectURL(blob);
        setImage(imageUrl);
      }
      const reel = await buildReel({
        images: [imageUrl],
        headline: campaignTitle || selected.title,
        seconds: 12,
        music: true,
        cleanArtworkOnly: true,
      });
      setVideoExt(reel.ext);
      setVideo(URL.createObjectURL(reel.blob));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not generate the free reel/video.");
    } finally { setBusy(false); }
  }

  async function generateFreeMedia(_savedShareFare?: boolean, textOverride?: string) {
    if (!selected) return;
    setBusy(true); setError(null); setImage(null); setVideo(null);
    try {
      const campaignText = limitWhatsAppStatus(textOverride ?? draftText ?? selected.status ?? selected.text ?? "");
      const blob = await buildFreeTextPoster(selected.title, campaignText);
      const imageUrl = URL.createObjectURL(blob);
      setImage(imageUrl);
      const reel = await buildReel({
        images: [imageUrl],
        headline: selected.title,
        seconds: 12,
        music: true,
        cleanArtworkOnly: true,
      });
      setVideoExt(reel.ext);
      setVideo(URL.createObjectURL(reel.blob));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not generate the free media.");
    } finally { setBusy(false); }
  }

  useEffect(() => {
    if (!selected) {
      setImage(null);
      setVideo(null);
      return;
    }
    setCampaignTitle(selected.title);
    setLanguage(selected.language || "mixed");
    setTone(selected.tone || "urgent");
    const savedShareFare = Boolean(selected.shareFare);
    setShareFare(savedShareFare);
    setImage(null);
    setVideo(null);
    void generateFreeMedia(savedShareFare, selected.status || selected.text || "");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedId]);


  async function removeSelected() {
    if (!selected) return;
    if (!confirm("Delete this saved campaign from the website?")) return;
    try {
      await deleteMarketingCampaign({ data: { id: selected.id } });
      const next = items.filter((x) => x.id !== selected.id);
      setItems(next);
      window.localStorage.setItem(SAVED_KEY, JSON.stringify(next));
      setSelectedId(next[0]?.id ?? null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not delete this campaign.");
    }
  }

  const [query, setQuery] = useState("");
  const q = query.trim().toLowerCase();
  const visible = q ? filtered.filter((x) => (x.title + " " + (x.serviceTitle || "") + " " + (x.text || "")).toLowerCase().includes(q)) : filtered;
  const lineCount = draftText ? draftText.split("\n").length : 0;
  const field = "w-full rounded-[10px] border border-[#E7E5E4] bg-white px-3 py-2.5 text-sm text-[#1C1917] outline-none focus:border-[#D97757] focus:ring-2 focus:ring-[#D97757]/20";
  const lbl = "mb-1.5 block text-[10px] font-semibold uppercase tracking-[0.08em] text-[#78716C]";
  const panel = "overflow-hidden rounded-[20px] border border-[#E7E5E4] bg-[#FAF9F5] shadow-[0_12px_40px_-28px_rgba(20,20,19,0.45)]";
  const ghostBtn = "inline-flex items-center justify-center gap-2 rounded-full border border-[#E7E5E4] bg-white px-4 py-2.5 text-[11px] font-bold uppercase tracking-[0.04em] text-[#141413] transition-colors hover:border-[#D97757] hover:text-[#D97757] disabled:opacity-50";
  const darkBtn = "inline-flex items-center justify-center gap-2 rounded-full bg-[#141413] px-4 py-2.5 text-[11px] font-bold uppercase tracking-[0.04em] text-[#FAF9F5] transition-colors hover:bg-[#1C1917] disabled:opacity-50";
  const accentBtn = "inline-flex items-center justify-center gap-2 rounded-full bg-[#D97757] px-4 py-2.5 text-[11px] font-bold uppercase tracking-[0.04em] text-white transition-colors hover:bg-[#c66748] disabled:opacity-50";
  const Rule = ({ ok, children }: { ok: boolean; children: React.ReactNode }) => (
    <span className={"inline-flex items-center gap-1.5 text-[11px] font-semibold " + (ok ? "text-[#1C1917]" : "text-[#D97757]")}>
      <CheckCircle2 className={"h-3.5 w-3.5 " + (ok ? "text-emerald-600" : "text-[#D97757]")} /> {children}
    </span>
  );
  return (
    <div className="space-y-4">
      {/* Header */}
      <header className="flex flex-wrap items-center justify-between gap-3 rounded-[20px] border border-[#E7E5E4] bg-[#FAF9F5] px-5 py-4 sm:px-6">
        <div className="flex items-center gap-3.5">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#D97757] text-white shadow-sm"><Megaphone className="h-6 w-6" /></span>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-[#141413] sm:text-2xl">Saved Campaigns</h1>
            <p className="mt-0.5 text-xs text-[#78716C] sm:text-sm">Pick any saved campaign, edit its WhatsApp Status and download its image or video, anytime.</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className="rounded-full border border-[#E7E5E4] bg-white px-3 py-1.5 text-[11px] font-semibold text-[#1C1917]"><span className="font-bold text-[#D97757]">{items.length}</span> saved</span>
          {selected && <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-[11px] font-semibold text-emerald-800"><CheckCircle2 className="h-3.5 w-3.5" /> 1 selected</span>}
        </div>
      </header>
      {!selected && error && <p role="alert" className="rounded-xl border border-destructive/20 bg-destructive/5 px-4 py-3 text-xs text-destructive">{error}</p>}

      <div className="grid items-start gap-4 xl:grid-cols-[minmax(280px,0.95fr)_minmax(380px,1.3fr)_minmax(300px,1fr)]">

        {/* ── Library: services + campaigns ── */}
        <section className={panel + " flex max-h-[84vh] min-h-[540px] flex-col"}>
          <div className="space-y-3 border-b border-[#E7E5E4] bg-white p-4">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#78716C]" />
              <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search campaigns…" aria-label="Search campaigns" className={field + " pl-9"} />
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-semibold uppercase tracking-[0.08em] text-[#78716C]">Services</span>
              <button type="button" onClick={addService} className="inline-flex items-center gap-1 rounded-full bg-[#141413] px-2.5 py-1 text-[10px] font-bold uppercase text-[#FAF9F5] hover:bg-[#1C1917]"><Plus className="h-3 w-3" /> Add</button>
            </div>
            <div className="flex max-h-32 flex-wrap gap-1.5 overflow-y-auto">
              <button type="button" onClick={() => { setServiceId("all"); if (!selectedId && items[0]) setSelectedId(items[0].id); }} className={"rounded-full px-3 py-1.5 text-[11px] font-semibold transition-colors " + (serviceId === "all" ? "bg-[#141413] text-[#FAF9F5]" : "bg-[#F4EFEA] text-[#1C1917] hover:bg-[#E7E5E4]")}>
                All · {items.length}
              </button>
              {services.map((s) => {
                const count = items.filter((x) => x.serviceId === s.id).length;
                const on = serviceId === s.id;
                return (
                  <span key={s.id} className={"group inline-flex items-center rounded-full text-[11px] font-semibold transition-colors " + (on ? "bg-[#141413] text-[#FAF9F5]" : "bg-[#F4EFEA] text-[#1C1917] hover:bg-[#E7E5E4]")}>
                    <button type="button" onClick={() => openService(s.id)} title={s.description} className="max-w-[150px] truncate py-1.5 pl-3 pr-1">{s.title} · {count}</button>
                    <button type="button" title="Edit service" onClick={() => startEditService(s)} className="rounded-full p-1 opacity-60 hover:opacity-100"><Pencil className="h-3 w-3" /></button>
                    <button type="button" title="Delete service" onClick={() => deleteService(s)} className="mr-1 rounded-full p-1 opacity-60 hover:text-[#D97757] hover:opacity-100"><Trash2 className="h-3 w-3" /></button>
                  </span>
                );
              })}
            </div>
            {editingServiceId && (
              <div className="space-y-1.5 rounded-xl border border-[#D97757]/40 bg-[#FAF9F5] p-2.5">
                <input value={editingServiceTitle} onChange={(e) => setEditingServiceTitle(e.target.value)} placeholder="Service name" className={field + " py-1.5 text-xs font-semibold"} />
                <input value={editingServiceDescription} onChange={(e) => setEditingServiceDescription(e.target.value)} placeholder="Description" className={field + " py-1.5 text-xs"} />
                <div className="flex gap-1.5"><button type="button" onClick={saveServiceEdit} className={darkBtn + " flex-1 py-1.5"}>Save</button><button type="button" onClick={() => setEditingServiceId(null)} className={ghostBtn + " py-1.5"}>Cancel</button></div>
              </div>
            )}
          </div>

          <div className="flex-1 space-y-2 overflow-y-auto p-3">
            {visible.map((item) => {
              const on = item.id === selectedId;
              return (
                <button type="button" key={item.id} onClick={() => setSelectedId(item.id)} aria-pressed={on}
                  className={"flex w-full items-center gap-3 rounded-2xl border p-2.5 text-left transition-all " + (on ? "border-[#D97757] bg-white shadow-sm ring-2 ring-[#D97757]/20" : "border-[#E7E5E4] bg-white/70 hover:border-[#D97757]/50 hover:bg-white")}>
                  <span className={"flex h-5 w-5 shrink-0 items-center justify-center rounded-md border " + (on ? "border-[#D97757] bg-[#D97757] text-white" : "border-[#E7E5E4] bg-white")}>{on && <Check className="h-3.5 w-3.5" />}</span>
                  {item.image
                    ? <img src={item.image} alt="" className="h-14 w-16 shrink-0 rounded-xl object-cover" />
                    : <span className="flex h-14 w-16 shrink-0 items-center justify-center rounded-xl bg-[#141413] text-[#D97757]"><Plane className="h-6 w-6 -rotate-12" /></span>}
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-bold text-[#141413]">{item.title}</span>
                    <span className="mt-0.5 block truncate text-[11px] text-[#78716C]">{item.serviceTitle || "Marketing campaign"}</span>
                    <span className="block text-[11px] text-[#78716C]">Created {formatDateShort(item.createdAt)}{item.fareSnapshot?.flight_date ? " · Flight " + fmtDate(item.fareSnapshot.flight_date) : ""}</span>
                  </span>
                  <span className={"shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold " + (on ? "bg-emerald-50 text-emerald-700" : "bg-[#F4EFEA] text-[#78716C]")}>{on ? "Active" : "Saved"}</span>
                </button>
              );
            })}
            {visible.length === 0 && <p className="p-6 text-center text-xs text-[#78716C]">{!storageReady ? "Loading campaigns from the website…" : q ? "No campaigns match your search." : "No saved campaigns in this service yet."}</p>}
          </div>
        </section>

        {/* ── Editor ── */}
        <section className={panel}>
          <div className="flex items-center justify-between gap-3 bg-[#141413] px-5 py-3.5 text-[#FAF9F5]">
            <span className="inline-flex items-center gap-2 text-sm font-bold"><Pencil className="h-4 w-4 text-[#D97757]" /> {selected ? "Edit campaign" : serviceId !== "all" ? "Service status" : "Edit campaign"}</span>
            {selected && <span className="text-xs font-semibold tabular-nums text-[#E7E5E4]">{lineCount} / 10 lines · <span className={draftText.length >= 700 ? "text-[#D97757]" : "text-emerald-400"}>{draftText.length}</span> / 700</span>}
          </div>
          <div className="space-y-4 p-4 sm:p-5">
            {serviceId !== "all" && !selected ? (
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div><p className={lbl + " mb-0"}>WhatsApp Status</p><h2 className="text-base font-bold text-[#141413]">{services.find((s) => s.id === serviceId)?.title}</h2></div>
                  <CopyBtn text={serviceStatusText(services.find((s) => s.id === serviceId) || { id: "", title: "", description: "" })} label="Copy Status" />
                </div>
                <pre className="whitespace-pre-wrap rounded-xl border border-[#E7E5E4] bg-white p-4 font-sans text-[13px] leading-relaxed text-[#1C1917]">{serviceStatusText(services.find((s) => s.id === serviceId) || { id: "", title: "", description: "" })}</pre>
                <div className="rounded-xl border border-dashed border-[#D97757]/50 bg-white p-3">
                  <p className="text-xs font-semibold text-[#141413]">No campaign saved in this service yet.</p>
                  <p className="mt-0.5 text-[11px] text-[#78716C]">A service is only a folder. Save a campaign into it to get its image and video, or move an existing campaign here with the Service dropdown and press Save.</p>
                  <button type="button" onClick={() => { const svc = services.find((s) => s.id === serviceId); if (svc) void createServiceCampaign(svc); }} className={accentBtn + " mt-2.5"}><Save className="h-4 w-4" /> Save as campaign &amp; build media</button>
                </div>
                {error && <p role="alert" className="rounded-lg bg-destructive/10 p-2 text-[11px] text-destructive">{error}</p>}
              </div>
            ) : selected ? <>
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="block"><span className={lbl}>Campaign name</span><input value={campaignTitle} onChange={(e) => setCampaignTitle(e.target.value)} className={field} placeholder="Campaign name" /></label>
                <label className="block"><span className={lbl}>Service</span><select value={selectedServiceId} onChange={(e) => setSelectedServiceId(e.target.value)} className={field}>{services.map((s) => <option key={s.id} value={s.id}>{s.title}</option>)}</select></label>
                <label className="block"><span className={lbl}>Tone</span><select value={tone} onChange={(e) => setTone(e.target.value as typeof tone)} className={field}><option value="urgent">Urgent</option><option value="viral">Viral</option><option value="premium">Premium</option><option value="friendly">Friendly</option></select></label>
                <label className="block"><span className={lbl}>Language</span><select value={language} onChange={(e) => setLanguage(e.target.value as typeof language)} className={field}><option value="mixed">Urdu + English</option><option value="english">English</option><option value="urdu">Urdu</option><option value="roman-urdu">Roman Urdu</option></select></label>
              </div>

              <div>
                <span className={lbl}>WhatsApp Status text</span>
                <textarea value={draftText} maxLength={700} rows={9} onChange={(e) => setDraftText(limitWhatsAppStatus(e.target.value))} className="min-h-[220px] w-full resize-y rounded-xl border border-[#E7E5E4] bg-white p-4 font-sans text-[14px] leading-relaxed text-[#1C1917] outline-none focus:border-[#D97757] focus:ring-2 focus:ring-[#D97757]/20" placeholder="Write your WhatsApp Status — up to 10 lines and 700 characters." />
                <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1">
                  <Rule ok={lineCount <= 10}>Max 10 lines</Rule>
                  <Rule ok={draftText.length <= 700}>Max 700 characters</Rule>
                  <Rule ok={true}>No auto footer</Rule>
                </div>
              </div>

              <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-[#E7E5E4] bg-white px-3 py-2.5">
                <input type="checkbox" checked={shareFare} onChange={(e) => setShareFare(e.target.checked)} className="h-4 w-4 accent-[#D97757]" />
                <span><span className="block text-xs font-semibold text-[#141413]">Share fare in the campaign</span><span className="block text-[11px] text-[#78716C]">{shareFare ? "Fare may be included." : "Off: the fare is never shown."}</span></span>
              </label>

              <div className="grid grid-cols-2 gap-2">
                <CopyBtn text={liveText} label="Copy Text" />
                <button type="button" onClick={() => openWhatsApp(liveText)} className="inline-flex items-center justify-center gap-2 rounded-full bg-[#25D366] px-3 py-2.5 text-[11px] font-bold uppercase text-white hover:opacity-95"><MessageCircle className="h-4 w-4" /> Post to WhatsApp</button>
              </div>

              {saveMessage && <p className="rounded-lg bg-emerald-50 px-3 py-2 text-[11px] font-semibold text-emerald-800">{saveMessage}</p>}
              {error && <p role="alert" className="rounded-lg bg-destructive/10 p-2 text-[11px] text-destructive">{error}</p>}

              <div className="flex flex-wrap items-center gap-2 border-t border-[#E7E5E4] pt-4">
                <button type="button" onClick={() => setDraftText("")} className={ghostBtn}><RefreshCw className="h-4 w-4" /> Clear</button>
                <button type="button" onClick={removeSelected} className={ghostBtn + " hover:!border-destructive hover:!text-destructive"}><Trash2 className="h-4 w-4" /> Delete</button>
                <div className="ml-auto flex flex-wrap gap-2">
                  <button type="button" onClick={() => void saveSelectedChanges()} className={darkBtn}><Save className="h-4 w-4" /> Save</button>
                  <button type="button" onClick={() => void generateFreeMedia()} disabled={busy} className={accentBtn}>{busy ? <RefreshCw className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />} Generate media</button>
                </div>
              </div>
            </> : (
              <div className="flex min-h-[440px] items-center justify-center text-center">
                <div><span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#F4EFEA] text-[#D97757]"><Bookmark className="h-7 w-7" /></span><p className="mt-3 text-sm font-semibold text-[#141413]">Choose a saved campaign</p><p className="mt-1 text-xs text-[#78716C]">Pick one from the list to edit and download it.</p></div>
              </div>
            )}
          </div>
        </section>

        {/* ── Live preview + downloads ── */}
        <section className={panel + " xl:sticky xl:top-4"}>
          <div className="flex items-center justify-between gap-2 border-b border-[#E7E5E4] bg-white px-4 py-3.5">
            <span className="inline-flex items-center gap-2 text-sm font-bold text-[#141413]"><ImageIcon className="h-4 w-4 text-[#D97757]" /> Live preview</span>
            {selected && <div className="flex gap-1">
              <button type="button" disabled={busy} onClick={() => void generateFreeImage()} title="Rebuild image" className="rounded-full border border-[#E7E5E4] p-1.5 text-[#1C1917] hover:border-[#D97757] hover:text-[#D97757] disabled:opacity-50"><RefreshCw className="h-3.5 w-3.5" /></button>
              <button type="button" disabled={busy} onClick={() => void generateFreeReel()} title="Rebuild video" className="rounded-full border border-[#E7E5E4] p-1.5 text-[#1C1917] hover:border-[#D97757] hover:text-[#D97757] disabled:opacity-50"><Film className="h-3.5 w-3.5" /></button>
            </div>}
          </div>
          <div className="space-y-3 p-4">
            {!selected ? (
              <div className="flex min-h-[300px] items-center justify-center rounded-2xl border border-dashed border-[#E7E5E4] bg-white px-6 text-center text-xs text-[#78716C]">{serviceId !== "all" && filtered.length === 0 ? "This service has no saved campaign yet. Save one to build its image and video." : "Pick a saved campaign to build its image and video."}</div>
            ) : <>
              {image
                ? <img src={image} alt="Campaign poster preview" className="max-h-[440px] w-full rounded-2xl border border-[#E7E5E4] bg-white object-contain" />
                : <div className="flex min-h-[260px] items-center justify-center rounded-2xl border border-dashed border-[#E7E5E4] bg-white text-xs text-[#78716C]"><RefreshCw className="mr-2 h-4 w-4 animate-spin text-[#D97757]" /> Building image…</div>}
              {video
                ? <video src={video} controls playsInline className="max-h-[420px] w-full rounded-2xl bg-[#141413] object-contain" />
                : <div className="flex min-h-[120px] items-center justify-center rounded-2xl border border-dashed border-[#E7E5E4] bg-white text-xs text-[#78716C]"><Film className="mr-2 h-4 w-4 text-[#D97757]" /> Building video…</div>}
              <div className="grid grid-cols-2 gap-2">
                <button type="button" disabled={!image} onClick={() => image && download(image, "rohi-" + slugify(selected?.title || "saved-campaign") + ".png")} className={darkBtn}><Download className="h-4 w-4" /> Image</button>
                <button type="button" disabled={!video} onClick={() => video && download(video, "rohi-" + slugify(selected?.title || "saved-campaign") + "." + videoExt)} className={accentBtn}><Film className="h-4 w-4" /> Video</button>
              </div>
            </>}
          </div>
        </section>
      </div>
    </div>
  );
}

/* --------------------------- SOCIAL MEDIA TAB --------------------------- */

const PLATFORM_META: Record<SocialPlatform, { label: string; icon: typeof Facebook; color: string }> = {
  facebook: { label: "Facebook", icon: Facebook, color: "#1877F2" },
  instagram: { label: "Instagram", icon: Instagram, color: "#E4405F" },
  twitter: { label: "X (Twitter)", icon: Twitter, color: "#141413" },
  linkedin: { label: "LinkedIn", icon: Linkedin, color: "#0A66C2" },
  whatsapp: { label: "WhatsApp", icon: MessageCircle, color: "#25D366" },
};

function captionFromFare(f: Fare): string {
  return [
    `✈️ ${f.origin} → ${f.destination} — ${f.airline}`,
    f.flight_date ? `Travel Date: ${fmtDate(f.flight_date)}` : "",
    f.price_text ? `Fare: ${f.price_text}` : "Fare on WhatsApp",
    f.baggage ? `Baggage: ${f.baggage}` : "",
    f.seats ? `Seats: ${f.seats} left — limited availability!` : "Limited seats — book now!",
    "",
    "📞 " + AGENCY_PHONE + " | ROHI INTERNATIONAL TRAVELS",
  ].filter(Boolean).join("\n");
}

function captionFromEmailMarketing(fares: Fare[]): string {
  const top = fares.filter((f) => !f.is_deleted).slice(0, 3);
  const lines = top.map((f) => `• ${f.origin} → ${f.destination} (${f.airline}) — ${f.price_text || "Fare on WhatsApp"}`);
  return [
    "Exclusive Group Fare Updates — Rohi International Travels",
    "",
    ...lines,
    "",
    "Book now on rohitravels.com or WhatsApp us at " + AGENCY_PHONE,
  ].join("\n");
}

function SocialMediaTab({ fares }: { fares: Fare[] }) {
  const svcList = useServerFn(listSocialAccounts);
  const svcCreate = useServerFn(createSocialAccount);
  const svcUpdate = useServerFn(updateSocialAccount);
  const svcDelete = useServerFn(deleteSocialAccount);
  const postsList = useServerFn(listSocialPosts);
  const postPublish = useServerFn(publishSocialPost);
  const postDelete = useServerFn(deleteSocialPost);

  const [accounts, setAccounts] = useState<SocialAccount[]>([]);
  const [posts, setPosts] = useState<SocialPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formPlatform, setFormPlatform] = useState<SocialPlatform>("facebook");
  const [formLabel, setFormLabel] = useState("");
  const [formCreds, setFormCreds] = useState<Record<string, string>>({});
  const [savingAccount, setSavingAccount] = useState(false);

  const [content, setContent] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [source, setSource] = useState<"manual" | "group_fares" | "saved_campaign" | "email_marketing">("manual");
  const [publishing, setPublishing] = useState(false);
  const [lastResults, setLastResults] = useState<SocialPost["results"] | null>(null);
  const [showFareSource, setShowFareSource] = useState(false);
  const [showSavedSource, setShowSavedSource] = useState(false);

  async function refresh() {
    setLoading(true);
    try {
      const [a, p] = await Promise.all([svcList().catch(() => []), postsList().catch(() => [])]);
      setAccounts(a);
      setPosts(p);
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => { refresh(); }, []);

  function resetForm() {
    setShowAddForm(false);
    setEditingId(null);
    setFormPlatform("facebook");
    setFormLabel("");
    setFormCreds({});
  }

  function startEdit(a: SocialAccount) {
    setEditingId(a.id);
    setFormPlatform(a.platform);
    setFormLabel(a.label);
    setFormCreds(a.credentials || {});
    setShowAddForm(true);
  }

  async function saveAccount() {
    if (!formLabel.trim()) return;
    setSavingAccount(true);
    try {
      if (editingId) {
        await svcUpdate({ data: { id: editingId, label: formLabel, credentials: formCreds } });
      } else {
        await svcCreate({ data: { platform: formPlatform, label: formLabel, credentials: formCreds } });
      }
      resetForm();
      await refresh();
    } catch (e: any) {
      alert(e.message ?? "Failed to save platform.");
    } finally {
      setSavingAccount(false);
    }
  }

  async function toggleActive(a: SocialAccount) {
    await svcUpdate({ data: { id: a.id, is_active: !a.is_active } });
    await refresh();
  }

  async function removeAccount(a: SocialAccount) {
    if (!confirm(`Remove "${a.label}"? This cannot be undone.`)) return;
    await svcDelete({ data: { id: a.id } });
    await refresh();
  }

  async function onPostToAll() {
    if (!content.trim()) return;
    setPublishing(true);
    setLastResults(null);
    try {
      const { results } = await postPublish({
        data: { content, image_url: imageUrl || undefined, source },
      });
      setLastResults(results);
      for (const r of results) {
        if (r.status === "manual" && r.post_url) {
          window.open(r.post_url, "_blank", "noopener,noreferrer");
        }
      }
      await refresh();
    } catch (e: any) {
      alert(e.message ?? "Failed to post.");
    } finally {
      setPublishing(false);
    }
  }

  async function removePost(id: string) {
    if (!confirm("Delete this post from the log?")) return;
    await postDelete({ data: { id } });
    await refresh();
  }

  const savedItems = loadSaved();
  const activeCount = accounts.filter((a) => a.is_active).length;

  return (
    <div className="space-y-8">
      {/* Connected platforms */}
      <div>
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-bold uppercase tracking-widest text-navy">Connected Platforms</h2>
          {!showAddForm && (
            <button
              onClick={() => { resetForm(); setShowAddForm(true); }}
              className="inline-flex items-center gap-2 rounded-lg bg-navy px-4 py-2 text-[11px] font-bold uppercase text-white"
            >
              <Plus className="h-3.5 w-3.5 text-gold" /> Add Platform
            </button>
          )}
        </div>

        {showAddForm && (
          <div className="mt-4 rounded-xl border border-border bg-white p-5 shadow-sm">
            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-bold uppercase tracking-widest text-navy/70">Platform</label>
                <select
                  value={formPlatform}
                  disabled={!!editingId}
                  onChange={(e) => { setFormPlatform(e.target.value as SocialPlatform); setFormCreds({}); }}
                  className="w-full rounded-md border border-border bg-white px-3 py-2.5 text-sm text-navy outline-none focus:border-gold disabled:opacity-60"
                >
                  {(Object.keys(PLATFORM_META) as SocialPlatform[]).map((p) => (
                    <option key={p} value={p}>{PLATFORM_META[p].label}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold uppercase tracking-widest text-navy/70">Account Label</label>
                <input
                  type="text"
                  value={formLabel}
                  onChange={(e) => setFormLabel(e.target.value)}
                  placeholder="e.g. Rohi Travels Main Page"
                  className="w-full rounded-md border border-border bg-white px-3 py-2.5 text-sm text-navy outline-none focus:border-gold"
                />
              </div>
            </div>

            <div className="mt-4 grid gap-4 md:grid-cols-2">
              {PLATFORM_FIELDS[formPlatform].map((field) => (
                <div key={field.key}>
                  <label className="mb-1 block text-xs font-bold uppercase tracking-widest text-navy/70">{field.label}</label>
                  <input
                    type="text"
                    value={formCreds[field.key] ?? ""}
                    onChange={(e) => setFormCreds((c) => ({ ...c, [field.key]: e.target.value }))}
                    placeholder={field.placeholder}
                    className="w-full rounded-md border border-border bg-white px-3 py-2.5 text-sm text-navy outline-none focus:border-gold"
                  />
                </div>
              ))}
            </div>

            <div className="mt-4 flex items-center gap-2">
              <button
                onClick={saveAccount}
                disabled={savingAccount || !formLabel.trim()}
                className="inline-flex items-center gap-2 rounded-lg bg-navy px-4 py-2 text-[11px] font-bold uppercase text-white disabled:opacity-60"
              >
                <Save className="h-3.5 w-3.5 text-gold" /> {savingAccount ? "Saving…" : editingId ? "Save Changes" : "Connect Platform"}
              </button>
              <button onClick={resetForm} className="rounded-lg border border-navy/15 px-4 py-2 text-[11px] font-bold uppercase text-navy hover:bg-secondary">
                Cancel
              </button>
            </div>
          </div>
        )}

        {!loading && accounts.length === 0 && !showAddForm && (
          <p className="mt-4 text-sm text-muted-foreground">No platforms connected yet — add one to start posting.</p>
        )}

        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {accounts.map((a) => {
            const meta = PLATFORM_META[a.platform];
            const Icon = meta.icon;
            return (
              <div key={a.id} className="rounded-xl border border-border bg-white p-4 shadow-sm">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full" style={{ backgroundColor: `${meta.color}1A`, color: meta.color }}>
                      <Icon className="h-4 w-4" />
                    </span>
                    <div>
                      <p className="text-sm font-bold text-navy">{a.label}</p>
                      <p className="text-[11px] font-semibold uppercase tracking-wide text-navy/50">{meta.label}</p>
                    </div>
                  </div>
                  <button
                    onClick={() => toggleActive(a)}
                    title={a.is_active ? "Active — click to pause" : "Paused — click to activate"}
                    className={`flex h-7 w-7 items-center justify-center rounded-full ${a.is_active ? "bg-success-soft text-success" : "bg-secondary text-navy/40"}`}
                  >
                    <Power className="h-3.5 w-3.5" />
                  </button>
                </div>
                {a.last_status && (
                  <p className={`mt-3 flex items-center gap-1 text-[11px] font-semibold ${a.last_status === "failed" ? "text-error" : "text-success"}`}>
                    {a.last_status === "failed" ? <AlertCircle className="h-3 w-3" /> : <CheckCircle2 className="h-3 w-3" />}
                    Last post: {a.last_status === "failed" ? (a.last_error || "failed") : a.last_status}
                  </p>
                )}
                <div className="mt-3 flex items-center gap-2">
                  <button onClick={() => startEdit(a)} className="inline-flex items-center gap-1 rounded-md border border-navy/15 px-2.5 py-1.5 text-[11px] font-bold uppercase text-navy hover:bg-secondary">
                    <Pencil className="h-3 w-3" /> Edit
                  </button>
                  <button onClick={() => removeAccount(a)} className="inline-flex items-center gap-1 rounded-md border border-error/30 px-2.5 py-1.5 text-[11px] font-bold uppercase text-error hover:bg-error-soft">
                    <Trash2 className="h-3 w-3" /> Delete
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Composer */}
      <div className="rounded-xl border border-border bg-white p-5 shadow-sm">
        <h2 className="text-xs font-bold uppercase tracking-widest text-navy">Compose Post / Status Update</h2>

        <div className="mt-3 flex flex-wrap gap-2">
          <button
            onClick={() => { setContent(""); setImageUrl(""); setSource("manual"); }}
            className={"inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-bold uppercase " + (source === "manual" ? "bg-navy text-white" : "border border-navy/15 text-navy hover:bg-secondary")}
          >
            <Pencil className="h-3 w-3" /> Manual
          </button>
          <div className="relative">
            <button
              onClick={() => { setShowFareSource((v) => !v); setShowSavedSource(false); }}
              className={"inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-bold uppercase " + (source === "group_fares" ? "bg-navy text-white" : "border border-navy/15 text-navy hover:bg-secondary")}
            >
              <Plane className="h-3 w-3 -rotate-45" /> From Group Fares
            </button>
            {showFareSource && (
              <div className="absolute left-0 top-full z-10 mt-1 max-h-64 w-72 overflow-y-auto rounded-lg border border-border bg-white p-2 shadow-lg">
                {fares.filter((f) => !f.is_deleted).length === 0 && <p className="p-2 text-xs text-muted-foreground">No live fares.</p>}
                {fares.filter((f) => !f.is_deleted).map((f) => (
                  <button
                    key={f.id}
                    onClick={() => { setContent(captionFromFare(f)); setSource("group_fares"); setShowFareSource(false); }}
                    className="block w-full rounded-md px-2.5 py-2 text-left text-xs hover:bg-secondary"
                  >
                    <span className="font-bold text-navy">{f.origin} → {f.destination}</span>
                    <span className="block text-muted-foreground">{f.airline} · {f.price_text || "Fare on WhatsApp"}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
          <div className="relative">
            <button
              onClick={() => { setShowSavedSource((v) => !v); setShowFareSource(false); }}
              className={"inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-bold uppercase " + (source === "saved_campaign" ? "bg-navy text-white" : "border border-navy/15 text-navy hover:bg-secondary")}
            >
              <Bookmark className="h-3 w-3" /> From Saved Campaigns
            </button>
            {showSavedSource && (
              <div className="absolute left-0 top-full z-10 mt-1 max-h-64 w-72 overflow-y-auto rounded-lg border border-border bg-white p-2 shadow-lg">
                {savedItems.length === 0 && <p className="p-2 text-xs text-muted-foreground">No saved campaigns.</p>}
                {savedItems.map((s) => (
                  <button
                    key={s.id}
                    onClick={() => { setContent(s.text); setImageUrl(s.image ?? ""); setSource("saved_campaign"); setShowSavedSource(false); }}
                    className="block w-full rounded-md px-2.5 py-2 text-left text-xs hover:bg-secondary"
                  >
                    <span className="font-bold text-navy">{s.title}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
          <button
            onClick={() => { setContent(captionFromEmailMarketing(fares)); setSource("email_marketing"); }}
            className={"inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-bold uppercase " + (source === "email_marketing" ? "bg-navy text-white" : "border border-navy/15 text-navy hover:bg-secondary")}
          >
            <Megaphone className="h-3 w-3" /> From Email Marketing
          </button>
        </div>

        <textarea
          value={content}
          onChange={(e) => setContent(e.target.value)}
          rows={6}
          placeholder="Write your post or status update…"
          className="mt-3 w-full resize-none rounded-md border border-border bg-white px-3 py-2 text-sm text-navy outline-none focus:border-gold"
        />
        <div className="mt-3">
          <label className="mb-1 block text-xs font-bold uppercase tracking-widest text-navy/70">
            Image URL <span className="font-normal normal-case tracking-normal text-muted-foreground">(required for Instagram)</span>
          </label>
          <input
            type="text"
            value={imageUrl}
            onChange={(e) => setImageUrl(e.target.value)}
            placeholder="https://…"
            className="w-full rounded-md border border-border bg-white px-3 py-2.5 text-sm text-navy outline-none focus:border-gold"
          />
        </div>

        <button
          onClick={onPostToAll}
          disabled={publishing || !content.trim() || activeCount === 0}
          className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-md bg-navy px-4 py-3 text-sm font-bold uppercase tracking-widest text-white transition hover:bg-gold hover:text-navy disabled:opacity-60"
        >
          <Share2 className="h-4 w-4" /> {publishing ? "Posting…" : `Post to All Platforms (${activeCount})`}
        </button>
        {activeCount === 0 && <p className="mt-2 text-xs text-muted-foreground">Connect and activate at least one platform above.</p>}

        {lastResults && (
          <div className="mt-4 space-y-2">
            {lastResults.map((r) => {
              const meta = PLATFORM_META[r.platform];
              const Icon = meta.icon;
              return (
                <div key={r.account_id} className={`flex items-center gap-2.5 rounded-lg border p-2.5 text-xs ${r.status === "failed" ? "border-error/30 bg-error-soft" : "border-success/30 bg-success-soft"}`}>
                  <Icon className="h-3.5 w-3.5 shrink-0" style={{ color: meta.color }} />
                  <span className="font-bold text-navy">{r.label}</span>
                  <span className={r.status === "failed" ? "text-error" : "text-success"}>{r.message}</span>
                  {r.post_url && r.status === "success" && (
                    <a href={r.post_url} target="_blank" rel="noopener noreferrer" className="ml-auto text-navy/60 hover:text-navy"><ExternalLink className="h-3.5 w-3.5" /></a>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Post log */}
      <div>
        <h2 className="text-xs font-bold uppercase tracking-widest text-navy">Recent Posts</h2>
        {posts.length === 0 && <p className="mt-3 text-sm text-muted-foreground">No posts yet.</p>}
        <div className="mt-3 space-y-3">
          {posts.map((p) => (
            <div key={p.id} className="rounded-xl border border-border bg-white p-4 shadow-sm">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="whitespace-pre-wrap text-sm text-navy line-clamp-3">{p.content}</p>
                  <p className="mt-1 text-[11px] font-semibold uppercase tracking-wide text-navy/40">
                    {p.source.replace("_", " ")} · {formatDateTimeShort(p.created_at)}
                  </p>
                </div>
                <button onClick={() => removePost(p.id)} className="shrink-0 text-navy/40 hover:text-error"><X className="h-4 w-4" /></button>
              </div>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {p.results.map((r) => {
                  const meta = PLATFORM_META[r.platform];
                  const Icon = meta.icon;
                  return (
                    <span key={r.account_id} className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${r.status === "failed" ? "bg-error-soft text-error" : "bg-success-soft text-success"}`}>
                      <Icon className="h-3 w-3" /> {meta.label}
                    </span>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}


function EmailNewsletter({ fares }: { fares: Fare[] }) {
  const sendEmail = useServerFn(sendMarketingEmail);
  const validateEmail = useServerFn(validateEmailStatus);

  const [emailList, setEmailList] = useState("");
  const [subject, setSubject] = useState("Exclusive Group Fare Updates - Rohi International Travels");
  const [content, setContent] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ successCount: number; failedCount: number } | null>(null);
  const [preview, setPreview] = useState(false);
  const [attachments, setAttachments] = useState<{ name: string; type: string; data: string }[]>([]);
  const [showRecipientBox, setShowRecipientBox] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    // Default template
    const fareItems = fares.slice(0, 10).map(f => {
      const legs = flightLinesFor(f);
      const flightDetailsHtml = legs.map(l => `<p style="margin: 2px 0; font-size: 11px; color: #444; font-family: monospace;">${l.toUpperCase()}</p>`).join("");
      
      return `
        <div style="border-bottom: 1px solid #eee; padding: 15px 0;">
          <h3 style="margin: 0; color: #001f3f; font-size: 16px;">${f.origin} to ${f.destination}</h3>
          <p style="margin: 5px 0; color: #666; font-size: 13px;"><strong>${f.airline}</strong></p>
          <div style="margin: 8px 0; background: #f8f8f8; padding: 10px; border-radius: 4px;">
            <p style="margin: 0 0 5px; font-size: 10px; text-transform: uppercase; color: #999; font-weight: bold; letter-spacing: 1px;">Flight Details</p>
            ${flightDetailsHtml}
          </div>
          <div style="display: flex; justify-content: space-between; align-items: center; margin-top: 10px;">
            <div>
              <p style="margin: 0; font-weight: bold; color: #D4AF37; font-size: 18px;">${f.price_text}</p>
              <p style="margin: 2px 0 0; font-size: 11px; color: #888;">Baggage: ${f.baggage || '30+7 KG'}</p>
            </div>
          </div>
        </div>
      `;
    }).join("");

    setContent(`
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #ddd; border-radius: 8px; overflow: hidden;">
        <div style="background-color: #001f3f; color: white; padding: 30px; text-align: center;">
          <h1 style="margin: 0; font-size: 24px;">ROHI INTERNATIONAL TRAVELS</h1>
          <p style="margin: 10px 0 0; opacity: 0.8; font-size: 14px;">Your Trusted Partner for Better Fares Since 1991</p>
        </div>
        <div style="padding: 30px;">
          <h2 style="color: #001f3f; margin-top: 0;">Latest Group Fare Updates</h2>
          <p>Dear Valued Partner,</p>
          <p>We are pleased to share our latest exclusive group fares. These seats are limited and available on a first-come, first-served basis.</p>
          
          <div style="margin: 30px 0;">
            ${fareItems}
          </div>

          <div style="text-align: center; margin-top: 40px;">
            <a href="https://rohitravels.com" style="background-color: #D4AF37; color: #001f3f; padding: 15px 30px; text-decoration: none; border-radius: 5px; font-weight: bold; display: inline-block;">BOOK NOW ON PORTAL</a>
          </div>
        </div>
        <div style="background-color: #f9f9f9; padding: 20px; text-align: center; font-size: 12px; color: #999;">
          <p>Sardar Market, Shahi Road, Rahim Yar Khan | 0305 6622988</p>
          <p>&copy; 2026 Rohi International Travels. All rights reserved.</p>
        </div>
      </div>
    `);
  }, [fares]);

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const files = e.target.files;
    if (!files) return;

    const newAttachments = [...attachments];
    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      const reader = new FileReader();
      reader.onload = (event) => {
        const data = event.target?.result as string;
        newAttachments.push({
          name: file.name,
          type: file.type,
          data: data.split(",")[1], // Base64 part only
        });
        setAttachments([...newAttachments]);
      };
      reader.readAsDataURL(file);
    }
  }

  function removeAttachment(index: number) {
    setAttachments(prev => prev.filter((_, i) => i !== index));
  }

  async function handleSend() {
    const rawEmails = emailList.split(/[\n,;]+/).map(e => e.trim()).filter(e => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e));
    const uniqueEmails = Array.from(new Set(rawEmails));

    if (uniqueEmails.length === 0) {
      alert("Please enter at least one valid email address.");
      return;
    }

    setBusy(true);
    setResult(null);

    try {
      const validatedEmails: string[] = [];
      for (const email of uniqueEmails) {
        const { isValid } = await validateEmail({ data: { email } });
        if (isValid) validatedEmails.push(email);
      }

      if (validatedEmails.length === 0) {
        alert("No valid or active emails found in the list.");
        setBusy(false);
        return;
      }

      const res = await sendEmail({
        data: {
          emails: validatedEmails,
          subject,
          html: content,
          attachments: attachments.length > 0 ? attachments : undefined
        }
      });
      setResult(res);
      setPreview(false);
    } catch (e) {
      console.error("[EmailMarketing] Error in handleSend:", e);
      alert(`Failed to send emails: ${e instanceof Error ? e.message : "Unknown error"}. Please try again.`);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_450px]">
      <div className="space-y-5">
        <section className="rounded-2xl border border-navy/10 bg-white p-6 shadow-sm">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-sm font-bold uppercase tracking-widest text-navy">Recipient List</h2>
            <div className="flex gap-2">
              <button
                onClick={async () => {
                  const { listAgentsAdmin } = await import("@/lib/agent-admin.functions");
                  try {
                    const agents = await listAgentsAdmin();
                    const emails = agents.map(a => a.email).join(", ");
                    setEmailList(prev => prev ? `${prev}, ${emails}` : emails);
                  } catch (e) {
                    alert("Failed to fetch agent list");
                  }
                }}
                className="text-[10px] font-black uppercase text-gold hover:underline"
              >
                Auto-fetch Agents
              </button>
              <button
                onClick={() => setShowRecipientBox(!showRecipientBox)}
                className="text-[10px] font-black uppercase text-navy/50 hover:text-navy hover:underline"
              >
                {showRecipientBox ? "Hide Box" : "Show Saved List"}
              </button>
            </div>
          </div>
          
          <textarea
            value={emailList}
            onChange={(e) => setEmailList(e.target.value)}
            placeholder="Enter email addresses (separated by commas, semicolons, or new lines)"
            className="h-40 w-full rounded-lg border border-navy/15 p-3 text-sm outline-none focus:border-gold"
          />
          
          {showRecipientBox && (
            <div className="mt-4 rounded-lg bg-secondary/30 p-4 border border-navy/5">
              <div className="flex items-center justify-between mb-2">
                <span className="text-[10px] font-black uppercase tracking-widest text-navy/60">Saved Lists</span>
                <button 
                  onClick={() => {
                    const saved = localStorage.getItem("rohi-saved-email-lists") || "[]";
                    const lists = JSON.parse(saved);
                    const name = prompt("Name this list:");
                    if (name) {
                      lists.push({ name, emails: emailList });
                      localStorage.setItem("rohi-saved-email-lists", JSON.stringify(lists));
                      alert("List saved!");
                    }
                  }}
                  className="text-[9px] font-bold uppercase text-navy hover:underline"
                >
                  Save Current List
                </button>
              </div>
              <div className="flex flex-wrap gap-2">
                {JSON.parse(localStorage.getItem("rohi-saved-email-lists") || "[]").map((list: any, idx: number) => (
                  <button
                    key={idx}
                    onClick={() => setEmailList(list.emails)}
                    className="rounded-full bg-white px-3 py-1 text-[10px] font-bold text-navy shadow-sm hover:bg-gold hover:text-white"
                  >
                    {list.name}
                  </button>
                ))}
              </div>
            </div>
          )}

          <p className="mt-2 text-[10px] text-muted-foreground italic">
            * Emails are sent individually (BCC style). Format: example@mail.com, another@mail.com; next@mail.com
          </p>
        </section>

        <section className="rounded-2xl border border-navy/10 bg-white p-6 shadow-sm">
          <h2 className="mb-4 text-sm font-bold uppercase tracking-widest text-navy">Email Subject</h2>
          <input
            type="text"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            className="w-full rounded-lg border border-navy/15 p-3 text-sm outline-none focus:border-gold"
          />
        </section>

        <section className="rounded-2xl border border-navy/10 bg-white p-6 shadow-sm">
          <h2 className="mb-4 text-sm font-bold uppercase tracking-widest text-navy">Email Content (HTML)</h2>
          <textarea
            value={content}
            onChange={(e) => setContent(e.target.value)}
            className="h-96 w-full rounded-lg border border-navy/15 p-3 font-sans tabular-nums text-xs outline-none focus:border-gold"
          />
        </section>

        <section className="rounded-2xl border border-navy/10 bg-white p-6 shadow-sm">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-sm font-bold uppercase tracking-widest text-navy">Attachments</h2>
            <button
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 text-[10px] font-black uppercase text-gold hover:underline"
            >
              <Upload className="h-3 w-3" /> Add Files
            </button>
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleFileChange}
              multiple
              className="hidden"
            />
          </div>
          
          {attachments.length > 0 ? (
            <div className="flex flex-wrap gap-2">
              {attachments.map((file, i) => (
                <div key={i} className="flex items-center gap-2 rounded-lg bg-secondary/50 px-3 py-1.5 text-xs text-navy">
                  <span className="max-w-[150px] truncate font-bold">{file.name}</span>
                  <button onClick={() => removeAttachment(i)} className="text-destructive hover:scale-110">
                    <Trash2 className="h-3 w-3" />
                  </button>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-[10px] text-muted-foreground italic">No files attached</p>
          )}
        </section>
      </div>

      <div className="space-y-5">
        <section className="sticky top-6 rounded-2xl border border-navy/10 bg-white p-6 shadow-sm">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-sm font-bold uppercase tracking-widest text-navy">Live Preview</h2>
            <button
              onClick={() => setPreview(!preview)}
              className="text-[10px] font-black uppercase text-gold hover:underline"
            >
              {preview ? "Edit Template" : "Full Preview"}
            </button>
          </div>

          <div aria-label="Live email preview" className="h-[500px] w-full overflow-y-auto rounded-lg border border-navy/5 bg-gray-50 p-3">
            <iframe title="Live email preview" sandbox="" className="min-h-full w-full border-0 bg-white" srcDoc={sanitizeMarketingHtml(content, "<p style='padding:24px;font-family:Arial,sans-serif;color:#777'>Start editing the HTML to see a live preview.</p>")} />
          </div>

          <div className="mt-6 space-y-3">
            <button
              onClick={handleSend}
              disabled={busy}
              className="w-full rounded-xl bg-gold py-4 text-xs font-black uppercase tracking-widest text-gold-foreground shadow-lg hover:brightness-105 disabled:opacity-50"
            >
              {busy ? <RefreshCw className="mx-auto h-4 w-4 animate-spin" /> : "SEND EMAIL NOW"}
            </button>
            
            {result && (
              <div className="rounded-lg bg-success-soft p-3 text-center text-[11px] font-bold text-success">
                ✓ Sent to {result.successCount} recipients ({result.failedCount} failed)
              </div>
            )}
          </div>
        </section>
      </div>

      {preview && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-navy/60 p-4 backdrop-blur-sm">
          <div className="h-[90vh] w-full max-w-2xl overflow-hidden rounded-3xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b p-4">
              <span className="text-xs font-bold uppercase tracking-widest text-navy">Email Preview</span>
              <button onClick={() => setPreview(false)} className="rounded-full p-2 hover:bg-gray-100">
                <Trash2 className="h-4 w-4 text-navy" />
              </button>
            </div>
            <div className="h-full overflow-y-auto bg-white p-4">
              <iframe title="Full live email preview" sandbox="" className="min-h-full w-full border-0 bg-white" srcDoc={sanitizeMarketingHtml(content, "<p style='padding:24px;font-family:Arial,sans-serif;color:#777'>No email content yet.</p>")} />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}


/* ---------------------- 3-COLUMN AUTOMATED STUDIO ---------------------- */

type Channel = "status" | "broadcast" | "community";

function statusTextFor(f: Fare): string {
  // WhatsApp Status skeleton — drops the urgent header and signature block.
  const full = buildShareText(f).split("\n");
  const start = full.findIndex((l) => l.includes("*") && !l.includes("URGENT"));
  const end = full.findIndex((l) => l.startsWith(`*${AGENCY_NAME}`));
  const body = full.slice(start < 0 ? 0 : start, end < 0 ? undefined : end).join("\n").trim();
  return body;
}

function communityTextFor(f: Fare): string {
  const full = buildShareText(f).split("\n");
  const end = full.findIndex((l) => l.startsWith(`*${AGENCY_NAME}`));
  const body = full.slice(0, end < 0 ? undefined : end).join("\n").trim();
  return body;
}

function AutomatedStudio({ fares }: { fares: Fare[] }) {
  const genCopy = useServerFn(generateMarketingCopy);
  const genImage = useServerFn(generateMarketingImage);
  const [q, setQ] = useState("");
  const [group, setGroup] = useState("all");
  const [selectedId, setSelectedId] = useState<string | null>(fares[0]?.id ?? null);
  const [channel, setChannel] = useState<Channel>("broadcast");
  const [language, setLanguage] = useState<"english" | "urdu" | "roman-urdu" | "mixed">("mixed");
  const [tone, setTone] = useState<"viral" | "premium" | "urgent" | "friendly">("viral");
  const [format, setFormat] = useState<"status" | "square" | "poster">("status");
  const [useAi, setUseAi] = useState(false);
  const [aiCopy, setAiCopy] = useState<MarketingCopy | null>(null);
  const [image, setImage] = useState<string | null>(null);
  const [busy, setBusy] = useState<null | "copy" | "image">(null);
  const [error, setError] = useState<string | null>(null);

  const groups = Array.from(new Set(fares.map((f) => (f.group_type || f.category || "").toUpperCase()).filter(Boolean)));
  const list = fares.filter((f) => {
    const g = (f.group_type || f.category || "").toUpperCase();
    if (group !== "all" && g !== group) return false;
    const hay = `${f.origin} ${f.destination} ${f.origin_code} ${f.destination_code} ${f.airline} ${f.flight_date}`.toLowerCase();
    return hay.includes(q.trim().toLowerCase());
  });
  const fare = fares.find((f) => f.id === selectedId) ?? null;

  useEffect(() => { setAiCopy(null); setImage(null); setError(null); }, [selectedId]);

  const templateText = fare
    ? channel === "status" ? statusTextFor(fare) : channel === "community" ? communityTextFor(fare) : buildShareText(fare)
    : "";
  const text = useAi && aiCopy ? aiCopy[channel] : templateText;

  function brief(f: Fare) {
    return [
      `Route: ${f.origin} (${f.origin_code}) → ${f.destination} (${f.destination_code})`,
      `Airline: ${f.airline}`,
      `Flight legs:\n${flightLinesFor(f).join("\n")}`,
      `Baggage: ${f.baggage || "20+10 KG"}`,
      f.price_text && !/whatsapp/i.test(f.price_text) ? `Fare: ${f.price_text}` : "Fare: on WhatsApp",
      f.seats ? `Seats left: ${f.seats}` : "",
    ].filter(Boolean).join("\n");
  }

  async function runCopy() {
    if (!fare) return;
    setBusy("copy"); setError(null);
    try { setAiCopy(await genCopy({ data: { prompt: brief(fare), language, tone } })); setUseAi(true); }
    catch (e) { setError(e instanceof Error ? e.message : "Could not write copy"); }
    finally { setBusy(null); }
  }

  async function runImage() {
    if (!fare) return;
    setBusy("image"); setError(null);
    try {
      const res = await genImage({ data: { prompt: aiCopy?.imagePrompt || brief(fare), format, withText: true } });
      setImage(res.dataUrl);
    } catch (e) { setError(e instanceof Error ? e.message : "Could not create poster"); }
    finally { setBusy(null); }
  }

  const field = "w-full rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-accent/40";
  const label = "mb-1 block text-[10px] font-bold uppercase tracking-widest text-muted-foreground";

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(260px,1fr)_minmax(280px,1fr)_minmax(320px,1.3fr)]">
      {/* Column 1 — live group fares */}
      <section className="flex max-h-[80vh] flex-col overflow-hidden rounded-xl border border-border bg-card">
        <div className="space-y-2 border-b border-border p-4">
          <h2 className="text-sm font-bold text-foreground">1. Pick a group fare <span className="text-muted-foreground">({list.length})</span></h2>
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search route, airline, date" className={`${field} pl-8`} />
          </div>
          <select value={group} onChange={(e) => setGroup(e.target.value)} className={field} aria-label="Group type">
            <option value="all">All groups</option>
            {groups.map((g) => <option key={g} value={g}>{g}</option>)}
          </select>
        </div>
        <ul className="flex-1 divide-y divide-border overflow-y-auto">
          {list.map((f) => {
            const active = f.id === selectedId;
            return (
              <li key={f.id}>
                <button type="button" onClick={() => setSelectedId(f.id)}
                  className={`flex w-full items-center gap-3 px-4 py-3 text-left transition ${active ? "bg-accent/10 ring-1 ring-inset ring-accent" : "hover:bg-secondary"}`}>
                  <span className="flex h-9 w-12 shrink-0 items-center justify-center rounded border border-border bg-background p-1">
                    <AirlineLogo name={f.airline} height={24} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-bold uppercase text-foreground">{f.origin_code} → {f.destination_code}</span>
                    <span className="block truncate text-[11px] text-muted-foreground">{f.airline} · {fmtDate(f.flight_date)}{f.seats ? ` · ${f.seats} seats` : ""}</span>
                  </span>
                  <span className="shrink-0 text-right text-[11px] font-bold text-accent">{/whatsapp/i.test(f.price_text) ? "On request" : f.price_text}</span>
                </button>
              </li>
            );
          })}
          {list.length === 0 && <li className="p-6 text-center text-sm text-muted-foreground">No fares match.</li>}
        </ul>
      </section>

      {/* Column 2 — automation controls */}
      <section className="space-y-4 rounded-xl border border-border bg-card p-4">
        <h2 className="text-sm font-bold text-foreground">2. Automate the post</h2>
        <div>
          <span className={label}>Channel</span>
          <div className="grid grid-cols-3 gap-1 rounded-lg bg-secondary p-1">
            {(["status", "broadcast", "community"] as const).map((c) => (
              <button key={c} type="button" onClick={() => setChannel(c)}
                className={`rounded-md px-2 py-1.5 text-xs font-bold capitalize ${channel === c ? "bg-foreground text-background" : "text-foreground hover:bg-background"}`}>{c}</button>
            ))}
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <label><span className={label}>Language</span>
            <select value={language} onChange={(e) => setLanguage(e.target.value as typeof language)} className={field}>
              <option value="mixed">Urdu + English</option><option value="english">English</option>
              <option value="urdu">Urdu</option><option value="roman-urdu">Roman Urdu</option>
            </select>
          </label>
          <label><span className={label}>Tone</span>
            <select value={tone} onChange={(e) => setTone(e.target.value as typeof tone)} className={field}>
              <option value="viral">Viral</option><option value="premium">Premium</option>
              <option value="urgent">Urgent</option><option value="friendly">Friendly</option>
            </select>
          </label>
        </div>
        <label className="block"><span className={label}>Poster size</span>
          <select value={format} onChange={(e) => setFormat(e.target.value as typeof format)} className={field}>
            <option value="status">Status (9:16)</option><option value="square">Square (1:1)</option><option value="poster">Landscape</option>
          </select>
        </label>
        <div className="flex items-center justify-between rounded-lg border border-border px-3 py-2">
          <span className="text-xs font-semibold text-foreground">Use AI copy {aiCopy ? "" : "(generate first)"}</span>
          <input type="checkbox" checked={useAi} disabled={!aiCopy} onChange={(e) => setUseAi(e.target.checked)} className="h-4 w-4 accent-[var(--accent)]" aria-label="Use AI copy" />
        </div>
        <div className="grid gap-2">
          <button type="button" disabled={!fare || !!busy} onClick={runCopy}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-md bg-foreground px-4 text-sm font-bold text-background disabled:opacity-50">
            {busy === "copy" ? <RefreshCw className="h-4 w-4 animate-spin" /> : <Wand2 className="h-4 w-4" />} Write AI copy
          </button>
          <button type="button" disabled={!fare || !!busy} onClick={runImage}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-md border border-foreground bg-background px-4 text-sm font-bold text-foreground disabled:opacity-50">
            {busy === "image" ? <RefreshCw className="h-4 w-4 animate-spin" /> : <ImageIcon className="h-4 w-4" />} Create poster
          </button>
        </div>
        {error && <p className="rounded-md bg-destructive/10 p-2 text-xs text-destructive">{error}</p>}
        {aiCopy?.hashtags && <p className="text-[11px] leading-relaxed text-muted-foreground">{aiCopy.hashtags}</p>}
      </section>

      {/* Column 3 — live preview */}
      <section className="space-y-3 rounded-xl border border-border bg-card p-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-bold text-foreground">3. Preview & share</h2>
          {fare && (
            <div className="flex gap-1.5">
              <CopyBtn text={text} />
              <button type="button" onClick={() => openWhatsApp(text)}
                className="inline-flex items-center gap-1.5 rounded-md bg-accent px-2.5 py-1.5 text-[11px] font-bold uppercase text-accent-foreground">
                <MessageCircle className="h-3.5 w-3.5" /> WhatsApp
              </button>
            </div>
          )}
        </div>
        {fare ? (
          <>
            <div className="rounded-lg bg-secondary p-3">
              <pre className="max-h-[42vh] overflow-y-auto whitespace-pre-wrap rounded-lg bg-background p-3 font-sans text-[13px] leading-relaxed text-foreground shadow-sm">{text}</pre>
            </div>
            {image ? (
              <div className="space-y-2">
                <img src={image} alt={`${fare.origin} to ${fare.destination} poster`} className="w-full rounded-lg border border-border" />
                <button type="button" onClick={() => download(image, `rohi-${slugify(`${fare.origin_code}-${fare.destination_code}-${fare.flight_date}`)}.png`)}
                  className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-md border border-border bg-background text-xs font-bold text-foreground hover:bg-secondary">
                  <Download className="h-4 w-4" /> Download poster
                </button>
              </div>
            ) : (
              <p className="rounded-lg border border-dashed border-border p-4 text-center text-xs text-muted-foreground">Poster preview appears here after “Create poster”.</p>
            )}
          </>
        ) : (
          <p className="p-6 text-center text-sm text-muted-foreground">Select a fare to preview.</p>
        )}
      </section>
    </div>
  );
}

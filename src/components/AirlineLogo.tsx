import { useEffect, useMemo, useState } from "react";

// Official HD airline logos hosted locally in public/airlines/ (crisp SVG vectors and high-res transparent PNGs)
export const OFFICIAL_HD_LOGOS: Record<string, string> = {
  OV: "/airlines/salamair.png",
  F3: "/airlines/flyadeal.svg",
  XY: "/airlines/flynas.svg",
  FZ: "/airlines/flydubai.svg",
  PF: "/airlines/airsial.png",
  PA: "/airlines/airblue.svg",
  PK: "/airlines/pia.svg",
  "9P": "/airlines/flyjinnah.png",
  G9: "/airlines/airarabia.svg",
  SV: "/airlines/saudia.svg",
  J9: "/airlines/jazeera.svg",
  EK: "/airlines/emirates.svg",
  QR: "/airlines/qatar.svg",
  EY: "/airlines/etihad.svg",
  GF: "/airlines/gulfair.svg",
  KU: "/airlines/kuwait.svg",
  WY: "/airlines/omanair.png",
  ER: "/airlines/sereneair.svg",
  TK: "/airlines/turkish.svg",
};

export const AIRLINE_IATA: Record<string, string> = {
  // Direct IATA 2-letter codes
  OV: "OV", F3: "F3", XY: "XY", FZ: "FZ", PF: "PF", PA: "PA", PK: "PK", "9P": "9P",
  G9: "G9", SV: "SV", J9: "J9", EK: "EK", QR: "QR", EY: "EY", GF: "GF", KU: "KU",
  WY: "WY", ER: "ER", TK: "TK",

  // Airline names & normalized variations
  FLYNAS: "XY", NAS: "XY", NASAIR: "XY",
  FLYADEAL: "F3", ADEAL: "F3",
  SAUDIA: "SV", SAUDI: "SV", SAUDIARABIAN: "SV", SAUDIARABIANAIRLINES: "SV",
  PIA: "PK", PAKISTANINTERNATIONAL: "PK", PAKISTANINTERNATIONALAIRLINES: "PK", PAKISTANINTAIRLINES: "PK",
  EMIRATES: "EK", EMIRATESAIRLINES: "EK",
  ETIHAD: "EY", ETIHADAIRWAYS: "EY",
  QATAR: "QR", QATARAIRWAYS: "QR",
  AIRARABIA: "G9", ARABIA: "G9",
  FLYDUBAI: "FZ",
  OMAN: "WY", OMANAIR: "WY",
  SALAMAIR: "OV", SALAM: "OV", SALAMAIRWAYS: "OV",
  GULF: "GF", GULFAIR: "GF",
  KUWAIT: "KU", KUWAITAIRWAYS: "KU",
  TURKISH: "TK", TURKISHAIRLINES: "TK",
  SERENE: "ER", SERENEAIR: "ER",
  AIRBLUE: "PA", BLUE: "PA",
  AIRSIAL: "PF", SIAL: "PF", SIALAIR: "PF",
  JAZEERA: "J9", JAZEERAAIRWAYS: "J9",
  FLYJINNAH: "9P", JINNAH: "9P", JINNAHAIRLINES: "9P",
};

export const DYNAMIC_AIRLINE_IATA: Record<string, string> = {};

export function airlineIata(name: string | null | undefined): string | null {
  const compact = String(name ?? "").toUpperCase().replace(/[^A-Z0-9]/g, "");
  if (!compact) return null;
  return DYNAMIC_AIRLINE_IATA[compact] ?? AIRLINE_IATA[compact] ?? (compact.length === 2 ? compact : null);
}

export function AirlineLogo({
  name,
  height = 40,
  className = "",
  loading = "lazy",
}: {
  name: string;
  height?: number;
  className?: string;
  loading?: "lazy" | "eager";
}) {
  const code = airlineIata(name);
  const sources = useMemo(() => {
    if (!code) return [];
    const list: string[] = [];
    // 1. Official local HD vector/transparent asset (instant, 0 network dependency, 0 CORS/hotlink block)
    if (OFFICIAL_HD_LOGOS[code]) {
      list.push(OFFICIAL_HD_LOGOS[code]);
    }
    // 2. High-res vector fallback
    list.push(`https://assets.duffel.com/img/airlines/for-light-background/full-color-logo/${code}.svg`);
    // 3. Fallback CDN
    if (code === "PF") {
      list.push("https://upload.wikimedia.org/wikipedia/commons/5/55/AirSial.png");
    } else {
      list.push(`https://images.kiwi.com/airlines/128/${code}.png`);
    }
    return list.filter((source, index, all): source is string => Boolean(source) && all.indexOf(source) === index);
  }, [code]);

  const [index, setIndex] = useState(0);
  useEffect(() => setIndex(0), [sources]);

  const src = sources[index];
  if (!src) {
    return (
      <span className={`px-1 text-center text-[10px] font-bold uppercase tracking-wider text-navy leading-tight ${className}`}>
        {name || "Airline"}
      </span>
    );
  }

  return (
    <img
      src={src}
      alt={`${name} official logo`}
      title={name}
      loading={loading}
      decoding="async"
      width={180}
      height={72}
      style={{ maxHeight: height }}
      className={`inline-block h-auto max-w-full object-contain filter drop-shadow-[0_1px_1px_rgba(0,0,0,0.06)] transition-all duration-150 ${className}`}
      onError={() => setIndex((current) => current + 1)}
    />
  );
}

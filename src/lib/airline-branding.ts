export const AIRLINE_LOGOS: Record<string, string> = {
  PK: "/airlines/pia.svg",
  PA: "/airlines/airblue.svg",
  FZ: "/airlines/flydubai.svg",
  OV: "/airlines/salamair.png",
  "9P": "/airlines/flyjinnah.png",
  J9: "/airlines/jazeera.svg",
  XY: "/airlines/flynas.svg",
  PF: "/airlines/airsial.png",
  ER: "/airlines/sereneair.svg",
  F3: "/airlines/flyadeal.svg",
  G9: "/airlines/airarabia.svg",
  SV: "/airlines/saudia.svg",
  EK: "/airlines/emirates.svg",
  EY: "/airlines/etihad.svg",
  QR: "/airlines/qatar.svg",
  GF: "/airlines/gulfair.svg",
  KU: "/airlines/kuwait.svg",
  TK: "/airlines/turkish.svg",
  WY: "/airlines/omanair.png",
};

const AIRLINE_IATA_BY_NAME: Record<string, string> = {
  PIA: "PK", PAKISTANINTERNATIONALAIRLINES: "PK", PAKISTANINTERNATIONAL: "PK",
  AIRBLUE: "PA", FLYDUBAI: "FZ", SALAMAIR: "OV", FLYJINNAH: "9P",
  JAZEERA: "J9", JAZEERAAIRWAYS: "J9", FLYNAS: "XY", AIRSIAL: "PF",
  SERENEAIR: "ER", SERENE: "ER", FLYADEAL: "F3", AIRARABIA: "G9",
  ETIHAD: "EY", ETIHADAIRWAYS: "EY", GULFAIR: "GF", GULF: "GF",
  KUWAITAIRWAYS: "KU", OMANAIR: "WY", OMAN: "WY", QATARAIRWAYS: "QR",
  QATAR: "QR", SAUDIA: "SV", SAUDIARABIANAIRLINES: "SV",
  TURKISHAIRLINES: "TK", TURKISH: "TK", EMIRATES: "EK",
};

export function airlineIataCode(name: string | null | undefined, code?: string | null | undefined): string {
  const explicit = String(code ?? "").trim().toUpperCase();
  if (explicit && explicit !== "--") return explicit;
  const normalizedName = String(name ?? "").trim().toUpperCase().replace(/[^A-Z0-9]/g, "");
  return AIRLINE_IATA_BY_NAME[normalizedName] ?? "";
}

export function airlineLogoUrl(code: string | null | undefined, name?: string | null | undefined): string | null {
  const normalized = airlineIataCode(name, code);
  return AIRLINE_LOGOS[normalized] ?? (normalized ? `https://images.kiwi.com/airlines/128/${normalized}.png` : null);
}

export const AIRLINE_SHEET_LOGOS: Record<string, string> = {
  FZ: "https://thumb.wikimedia.org/wikipedia/commons/thumb/f/f1/Fly_Dubai_logo_2010_05.svg/500px-Fly_Dubai_logo_2010_05.svg.png",
  PF: "https://upload.wikimedia.org/wikipedia/commons/5/55/AirSial.png",
  J9: "https://thumb.wikimedia.org/wikipedia/commons/thumb/6/6d/Jazeera_Airways_logo.svg/500px-Jazeera_Airways_logo.svg.png",
  F3: "https://thumb.wikimedia.org/wikipedia/commons/thumb/7/73/Flyadeal_Logo.svg/500px-Flyadeal_Logo.svg.png",
};

export function airlineSheetLogoUrl(code: string | null | undefined, name?: string | null | undefined): string {
  const normalized = airlineIataCode(name, code);
  if (!normalized) return "";
  if (AIRLINE_SHEET_LOGOS[normalized]) return AIRLINE_SHEET_LOGOS[normalized];
  return `https://images.kiwi.com/airlines/128/${normalized}.png`;
}

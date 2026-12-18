/** Money is integer piasters (EGP x 100) everywhere. Formatting only happens at the edge. */
export type Locale = "ar" | "en";

export function formatEGP(piasters: number, locale: Locale): string {
  const pounds = piasters / 100;
  const digits = Number.isInteger(pounds) ? 0 : 2;
  const n = new Intl.NumberFormat(locale === "ar" ? "ar-EG" : "en-EG", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(pounds);
  return locale === "ar" ? `${n} ج.م` : `EGP ${n}`;
}

export function formatNumber(n: number, locale: Locale): string {
  return new Intl.NumberFormat(locale === "ar" ? "ar-EG" : "en-EG").format(n);
}

export function formatTime(d: Date | string, locale: Locale): string {
  return new Intl.DateTimeFormat(locale === "ar" ? "ar-EG" : "en-GB", {
    hour: "numeric",
    minute: "2-digit",
    timeZone: "Africa/Cairo",
  }).format(new Date(d));
}

export function formatDate(d: Date | string, locale: Locale): string {
  return new Intl.DateTimeFormat(locale === "ar" ? "ar-EG" : "en-GB", {
    day: "numeric",
    month: "short",
    timeZone: "Africa/Cairo",
  }).format(new Date(d));
}

/** Cairo calendar day (YYYY-MM-DD) for a timestamp; the business day for pickup codes. */
export function cairoDay(d: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Cairo" }).format(d);
}

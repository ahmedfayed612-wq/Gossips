export const locales = ["ar", "en"] as const;
export type Locale = (typeof locales)[number];
export const defaultLocale: Locale = "ar";
export const isLocale = (v: string | undefined | null): v is Locale => v === "ar" || v === "en";
export const dirOf = (l: Locale) => (l === "ar" ? "rtl" : "ltr");
/** Pick the bilingual column for a locale: pick(row, "name", "ar") -> row.nameAr */
export function pick<T extends Record<string, unknown>>(row: T, base: string, locale: Locale): string {
  const key = `${base}${locale === "ar" ? "Ar" : "En"}`;
  return String(row[key] ?? "");
}

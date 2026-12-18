/** Zod-free so the browser can use it without pulling in the validation library. */
const ARABIC_DIGITS = "٠١٢٣٤٥٦٧٨٩";
const PERSIAN_DIGITS = "۰۱۲۳۴۵۶۷۸۹";

export function toLatinDigits(s: string): string {
  return s.replace(/[٠-٩۰-۹]/g, (d) => {
    const a = ARABIC_DIGITS.indexOf(d);
    return String(a >= 0 ? a : PERSIAN_DIGITS.indexOf(d));
  });
}

/** Egyptian mobile -> E.164 (+201XXXXXXXXX), or null. Accepts 01x, +20, 0020, 20, Arabic digits. */
export function normalizeEgyptPhone(input: string): string | null {
  let d = toLatinDigits(input).replace(/[\s\-().]/g, "");
  if (d.startsWith("+")) d = d.slice(1);
  if (d.startsWith("0020")) d = d.slice(2);
  if (d.startsWith("20") && d.length === 12) d = "0" + d.slice(2);
  if (/^01[0125]\d{8}$/.test(d)) return "+2" + d;
  return null;
}


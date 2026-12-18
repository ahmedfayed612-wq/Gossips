import ar from "./ar";
import en, { type Dict } from "./en";
import type { Locale } from "./config";

export type { Dict };
export * from "./config";

export function getDict(locale: Locale): Dict {
  return locale === "ar" ? ar : en;
}

/** Fill {placeholders}: fmt("Ready in ~{min} min", { min: 6 }) */
export function fmt(template: string, vars: Record<string, string | number> = {}): string {
  return template.replace(/\{(\w+)\}/g, (_, k: string) => (k in vars ? String(vars[k]) : `{${k}}`));
}

import "server-only";
import QRCode from "qrcode";
import { headers } from "next/headers";

export async function siteOrigin(): Promise<string> {
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host");
  const proto = h.get("x-forwarded-proto") ?? "https";
  return host ? `${proto}://${host}` : (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000");
}

export function qrSvg(url: string): Promise<string> {
  return QRCode.toString(url, { type: "svg", margin: 0, errorCorrectionLevel: "M", color: { dark: "#2B2522", light: "#00000000" } });
}

/** Every QR we print carries its own UTM so attribution can tell them apart. */
export const qrLinks = {
  table: (origin: string, token: string, label: string) => `${origin}/t/${token}?utm_source=table_qr&utm_medium=qr&utm_campaign=dine_in&utm_content=${encodeURIComponent(label)}`,
  cupSticker: (origin: string) => `${origin}/menu?mode=pickup&utm_source=cup_sticker&utm_medium=qr&utm_campaign=skip_the_line`,
  counterSign: (origin: string) => `${origin}/menu?mode=pickup&utm_source=counter_sign&utm_medium=qr&utm_campaign=skip_the_line`,
};

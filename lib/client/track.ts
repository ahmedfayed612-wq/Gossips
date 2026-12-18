"use client";
/** First-touch UTM capture + a tiny analytics beacon. No third-party scripts. */
const UTM_KEY = "gs_utm";
const SID_KEY = "gs_sid";

export type Utm = { source?: string | null; medium?: string | null; campaign?: string | null; content?: string | null };

export function captureUtm(): void {
  try {
    const p = new URLSearchParams(window.location.search);
    const source = p.get("utm_source");
    if (!source) return;
    const existing = window.localStorage.getItem(UTM_KEY);
    if (existing && JSON.parse(existing).exp > Date.now()) return; // first touch wins for 7 days
    const utm: Utm & { exp: number } = {
      source,
      medium: p.get("utm_medium"),
      campaign: p.get("utm_campaign"),
      content: p.get("utm_content"),
      exp: Date.now() + 7 * 864e5,
    };
    window.localStorage.setItem(UTM_KEY, JSON.stringify(utm));
  } catch {
    /* ignore */
  }
}

export function getUtm(): Utm | null {
  try {
    const raw = window.localStorage.getItem(UTM_KEY);
    if (!raw) return null;
    const u = JSON.parse(raw);
    if (u.exp < Date.now()) return null;
    return { source: u.source, medium: u.medium, campaign: u.campaign, content: u.content };
  } catch {
    return null;
  }
}

function sessionId(): string {
  try {
    let sid = window.sessionStorage.getItem(SID_KEY);
    if (!sid) {
      sid = Math.random().toString(36).slice(2) + Date.now().toString(36);
      window.sessionStorage.setItem(SID_KEY, sid);
    }
    return sid;
  } catch {
    return "";
  }
}

export function track(name: "page_view" | "menu_view" | "add_to_cart" | "checkout_start" | "payment_failed" | "qr_scan" | "pairing_shown" | "pairing_accepted", props: Record<string, unknown> = {}) {
  try {
    const body = JSON.stringify({ name, path: window.location.pathname, sessionId: sessionId(), utm: getUtm(), props });
    if (navigator.sendBeacon) navigator.sendBeacon("/api/events", new Blob([body], { type: "application/json" }));
    else void fetch("/api/events", { method: "POST", body, keepalive: true, headers: { "content-type": "application/json" } });
  } catch {
    /* analytics must never break ordering */
  }
}

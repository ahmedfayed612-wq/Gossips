/**
 * Realtime interface. The board and the order-status page subscribe through this one
 * function. Today it polls a JSON endpoint (REALTIME_MODE=poll, the default). Neon Realtime
 * is in preview; when it is enabled, a "neon" transport can be added here without touching
 * the pages. Polling pauses while the tab is hidden and backs off on errors.
 */
export type Unsubscribe = () => void;

export function subscribeJson<T>(
  url: string,
  onData: (data: T) => void,
  opts: { intervalMs?: number; onError?: (e: unknown) => void } = {},
): Unsubscribe {
  const base = opts.intervalMs ?? 3000;
  let stopped = false;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let delay = base;
  let etag = "";

  const tick = async () => {
    if (stopped) return;
    if (typeof document !== "undefined" && document.visibilityState === "hidden") {
      timer = setTimeout(tick, base);
      return;
    }
    try {
      const res = await fetch(url, { cache: "no-store", headers: etag ? { "if-none-match": etag } : {} });
      if (res.status === 200) {
        etag = res.headers.get("etag") ?? "";
        onData((await res.json()) as T);
      } else if (res.status !== 304) {
        throw new Error(`HTTP ${res.status}`);
      }
      delay = base;
    } catch (e) {
      opts.onError?.(e);
      delay = Math.min(delay * 2, 30_000);
    }
    if (!stopped) timer = setTimeout(tick, delay);
  };

  const onVisible = () => {
    if (document.visibilityState === "visible") {
      clearTimeout(timer);
      tick();
    }
  };
  if (typeof document !== "undefined") document.addEventListener("visibilitychange", onVisible);
  tick();
  return () => {
    stopped = true;
    clearTimeout(timer);
    if (typeof document !== "undefined") document.removeEventListener("visibilitychange", onVisible);
  };
}

"use client";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { MenuCategory, MenuItem } from "@/lib/data/menu";
import type { Dict } from "@/lib/i18n/en";
import { fmt } from "@/lib/i18n";
import type { Locale } from "@/lib/i18n/config";
import { formatEGP, formatNumber } from "@/lib/money";
import { cart, useCart, type Channel } from "@/lib/client/cart";
import { captureUtm, track } from "@/lib/client/track";
import { Wordmark } from "@/components/ui/Wordmark";
import { LangSwitch } from "@/components/ui/LangSwitch";
import { ItemPhoto } from "./ItemPhoto";
import { ItemSheet, type SheetResult } from "./ItemSheet";
import { CartSheet } from "./CartSheet";
import { lineTotal } from "./cart-math";

export type Zone = { id: string; nameAr: string; nameEn: string; feePiasters: number; minOrderPiasters: number };

export function MenuView({
  locale,
  t,
  categories,
  readyIn,
  pickupPaused,
  deliveryEnabled,
  zones,
  table,
  initialChannel,
  charm,
}: {
  locale: Locale;
  t: Dict;
  categories: MenuCategory[];
  readyIn: number;
  pickupPaused: boolean;
  deliveryEnabled: boolean;
  zones: Zone[];
  table: { token: string; label: string } | null;
  initialChannel: Channel | null;
  charm: { name: string; left: number; itemIds: string[] } | null;
}) {
  const ar = locale === "ar";
  const state = useCart();
  const items = useMemo(() => new Map(categories.flatMap((c) => c.items).map((i) => [i.id, i])), [categories]);
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState<{ item: MenuItem; lineKey?: string } | null>(null);
  const [cartOpen, setCartOpen] = useState(false);
  const [activeCat, setActiveCat] = useState<string | undefined>(categories[0]?.id);
  const [modeOpen, setModeOpen] = useState(false);
  const tabsRef = useRef<HTMLDivElement>(null);

  // Lock in the mode from the entry point (table QR, "Skip the line", "Delivery").
  useEffect(() => {
    captureUtm();
    if (table) {
      cart.setMode({ channel: "dine_in", tableToken: table.token, tableLabel: table.label });
      track("qr_scan", { table: table.label });
    } else if (initialChannel && initialChannel !== "dine_in") {
      const cur = cart.get().mode;
      if (cur.channel !== initialChannel) cart.setMode({ channel: initialChannel });
    } else if (cart.get().mode.channel === "dine_in" && !cart.get().mode.tableToken) {
      cart.setMode({ channel: "pickup" });
    }
    track("menu_view");
  }, [table, initialChannel]);

  // Highlight the category in view: the last section whose top has reached the bottom of the sticky header.
  useEffect(() => {
    const els = categories.map((c) => document.getElementById(`cat-${c.slug}`)).filter(Boolean) as HTMLElement[];
    let frame = 0;
    const update = () => {
      frame = 0;
      const headerH = document.querySelector<HTMLElement>("[data-menu-header]")?.offsetHeight ?? 0;
      let current = els[0];
      for (const el of els) if (el.getBoundingClientRect().top - headerH <= 24) current = el;
      if (current) setActiveCat(current.getAttribute("data-cat") ?? undefined);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [categories]);

  useEffect(() => {
    const tab = tabsRef.current?.querySelector<HTMLElement>(`[data-tab="${activeCat}"]`);
    tab?.scrollIntoView({ block: "nearest", inline: "center", behavior: "smooth" });
  }, [activeCat]);

  const q = query.trim().toLowerCase();
  const filtered = useMemo(
    () =>
      categories
        .map((c) => ({ ...c, items: q ? c.items.filter((i) => `${i.nameEn} ${i.nameAr}`.toLowerCase().includes(q)) : c.items }))
        .filter((c) => c.items.length),
    [categories, q],
  );

  const count = state.lines.reduce((s, l) => s + l.quantity, 0);
  const total = state.lines.reduce((s, l) => s + lineTotal(l, items.get(l.itemId)), 0);
  const mode = state.mode;
  const zone = zones.find((z) => z.id === mode.zoneId);
  const needsArea = mode.channel === "delivery" && !zone;

  const onSubmit = useCallback(
    (r: SheetResult) => {
      if (!open) return;
      if (open.lineKey) cart.update(open.lineKey, r);
      else {
        cart.add({ itemId: open.item.id, ...r });
        track("add_to_cart", { item: open.item.slug });
      }
      setOpen(null);
    },
    [open],
  );

  const modeLabel =
    mode.channel === "dine_in"
      ? fmt(t.menu.modes.dine_in, { table: mode.tableLabel ?? "" })
      : mode.channel === "delivery"
        ? `${t.menu.modes.delivery}${zone ? `${ar ? "، " : ", "}${ar ? zone.nameAr : zone.nameEn}` : ""}`
        : `${t.menu.modes.pickup}${ar ? "، " : ", "}${fmt(t.menu.asap, { min: formatNumber(readyIn, locale) })}`;

  return (
    <div className="mx-auto min-h-dvh max-w-2xl pb-32">
      <header data-menu-header className="sticky top-0 z-30 border-b border-line bg-paper/95 backdrop-blur-sm">
        <div className="flex items-center justify-between px-4 pt-3">
          <Link href={`/${locale}`} aria-label={t.nav.home} className="flex min-h-11 items-center">
            <Wordmark className="h-5 w-auto" />
          </Link>
          <LangSwitch locale={locale} label={t.nav.switchLang} />
        </div>
        <div className="flex items-center justify-between gap-3 px-4 py-2">
          <p className="num truncate text-sm">
            <span className="me-1 inline-block size-2 rounded-full bg-blush align-middle" aria-hidden />
            {modeLabel}
          </p>
          {mode.channel !== "dine_in" && (
            <button className="min-h-11 shrink-0 text-sm underline underline-offset-4" onClick={() => setModeOpen((v) => !v)} aria-expanded={modeOpen}>
              {t.menu.changeMode}
            </button>
          )}
        </div>
        {(modeOpen || needsArea) && mode.channel !== "dine_in" && (
          <div className="space-y-3 border-t border-line px-4 py-3">
            <p className="text-sm font-semibold">{t.menu.pickMode}</p>
            <div className="flex gap-2">
              {(["pickup", "delivery"] as const).map((c) => (
                <button
                  key={c}
                  onClick={() => {
                    cart.setMode({ channel: c, zoneId: c === "delivery" ? mode.zoneId : undefined });
                    if (c === "pickup") setModeOpen(false);
                  }}
                  disabled={c === "delivery" && !deliveryEnabled}
                  className={`fast min-h-11 flex-1 rounded-full border px-4 text-sm ${mode.channel === c ? "border-ink bg-ink text-paper" : "border-line"} disabled:opacity-40`}
                >
                  {t.menu.modes[c]}
                </button>
              ))}
            </div>
            {mode.channel === "pickup" && pickupPaused && <p className="text-sm">{t.menu.pausedPickup}</p>}
            {mode.channel === "delivery" &&
              (deliveryEnabled && zones.length ? (
                <div>
                  <p className="label mb-2">{t.menu.deliveryArea}</p>
                  <div className="grid gap-2">
                    {zones.map((z) => (
                      <button
                        key={z.id}
                        onClick={() => {
                          cart.setMode({ channel: "delivery", zoneId: z.id });
                          setModeOpen(false);
                        }}
                        className={`fast flex min-h-12 items-center justify-between rounded-xl border px-3 text-start text-sm ${mode.zoneId === z.id ? "border-ink bg-blush/40" : "border-line"}`}
                      >
                        <span>{ar ? z.nameAr : z.nameEn}</span>
                        <span className="num text-xs text-ink-soft">
                          {fmt(t.menu.deliveryMin, { min: formatEGP(z.minOrderPiasters, locale), fee: formatEGP(z.feePiasters, locale) })}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                <p className="text-sm">{t.menu.noDelivery}</p>
              ))}
          </div>
        )}
        <div className="px-4 pb-2">
          <label className="sr-only" htmlFor="menu-search">
            {t.menu.search}
          </label>
          <input
            id="menu-search"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t.menu.search}
            className="h-11 w-full rounded-full border border-line bg-white/60 px-4 text-base"
          />
        </div>
        {!q && (
          <nav ref={tabsRef} className="scrollbar-none flex gap-1 overflow-x-auto px-3 pb-2" aria-label={t.menu.title}>
            {categories.map((c) => (
              <a
                key={c.id}
                data-tab={c.id}
                href={`#cat-${c.slug}`}
                className={`fast min-h-10 shrink-0 rounded-full px-3 py-2 text-sm ${activeCat === c.id ? "bg-ink text-paper" : "text-ink"}`}
              >
                {ar ? c.nameAr : c.nameEn}
              </a>
            ))}
          </nav>
        )}
      </header>

      <main className="px-4">
        {filtered.length === 0 && <p className="py-16 text-center text-ink-soft">{t.menu.empty}</p>}
        {filtered.map((c) => (
          <section key={c.id} id={`cat-${c.slug}`} data-cat={c.id} className="scroll-mt-48 pt-6">
            <h2 className="label mb-1">{ar ? c.nameAr : c.nameEn}</h2>
            <ul className="divide-y divide-line">
              {c.items.map((item, idx) => {
                const name = ar ? item.nameAr : item.nameEn;
                const label = item.isSignature ? t.menu.signature : item.isSeasonal ? t.menu.seasonal : null;
                return (
                  <li key={item.id}>
                    <button
                      disabled={item.soldOut}
                      onClick={() => setOpen({ item })}
                      className="fast flex min-h-24 w-full items-center gap-4 py-3 text-start active:opacity-70 disabled:cursor-not-allowed"
                    >
                      <ItemPhoto
                        item={item}
                        locale={locale}
                        className={`size-20 shrink-0 rounded-xl ${item.soldOut ? "opacity-40 grayscale" : ""}`}
                        sizes="80px"
                        priority={c === filtered[0] && idx < 3}
                      />
                      <span className="min-w-0 flex-1">
                        <span className={`serif block text-[1.4rem] leading-tight ${item.soldOut ? "text-ink-soft" : ""}`}>{name}</span>
                        {label && <span className="mt-1 block text-xs text-ink-soft">{label}</span>}
                        {item.isSeasonal && charm && charm.left > 0 && charm.itemIds.includes(item.id) && (
                          <span className="mt-0.5 block text-xs text-ink-soft">+ {charm.name}</span>
                        )}
                      </span>
                      <span className="num shrink-0 text-sm">{item.soldOut ? t.menu.soldOut : formatEGP(item.pricePiasters, locale)}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </main>

      {count > 0 && !cartOpen && !open && (
        <div className="fixed inset-x-0 bottom-0 z-30 mx-auto max-w-2xl px-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
          <button onClick={() => setCartOpen(true)} className="fast flex min-h-14 w-full items-center justify-between rounded-full bg-ink px-6 text-paper shadow-sm active:scale-[0.99]">
            <span className="flex items-center gap-2.5 font-semibold">
              <span className="num grid size-6 place-items-center rounded-full bg-blush text-xs text-ink">{formatNumber(count, locale)}</span>
              {t.cart.view}
            </span>
            <span className="num">{formatEGP(total, locale)}</span>
          </button>
        </div>
      )}

      {open && (
        <ItemSheet
          key={open.item.id + (open.lineKey ?? "")}
          item={open.item}
          locale={locale}
          t={t}
          charm={charm && charm.itemIds.includes(open.item.id) ? { name: charm.name, left: charm.left } : null}
          initial={open.lineKey ? state.lines.find((l) => l.key === open.lineKey) : undefined}
          onClose={() => setOpen(null)}
          onSubmit={onSubmit}
        />
      )}
      {cartOpen && (
        <CartSheet
          locale={locale}
          t={t}
          items={items}
          onClose={() => setCartOpen(false)}
          onEdit={(lineKey) => {
            const line = state.lines.find((l) => l.key === lineKey);
            const item = line && items.get(line.itemId);
            if (item) {
              setCartOpen(false);
              setOpen({ item, lineKey });
            }
          }}
          onAddPairing={(item) => {
            cart.add({ itemId: item.id, quantity: 1, modifierIds: item.defaults, notes: "" });
            cart.acceptPairing();
            track("pairing_accepted", { item: item.slug });
          }}
          minOrder={mode.channel === "delivery" ? zone?.minOrderPiasters ?? 0 : 0}
        />
      )}
    </div>
  );
}

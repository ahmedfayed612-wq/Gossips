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
import { Stitch } from "@/components/ui/Stitch";
import { Wordmark } from "@/components/ui/Wordmark";
import { LangSwitch } from "@/components/ui/LangSwitch";
import { ItemPhoto } from "./ItemPhoto";
import { ItemSheet, type SheetResult } from "./ItemSheet";
import { CheckoutLink, OrderLines } from "./OrderPanel";
import { Sheet } from "./Sheet";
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
  initialItem,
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
  /** Slug from ?item=, for links that lead straight to one drink. */
  initialItem: string | null;
}) {
  const ar = locale === "ar";
  const state = useCart();
  const items = useMemo(() => new Map(categories.flatMap((c) => c.items).map((i) => [i.id, i])), [categories]);
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState<{ item: MenuItem; lineKey?: string } | null>(() => {
    const item = initialItem ? [...items.values()].find((i) => i.slug === initialItem) : undefined;
    return item && !item.soldOut ? { item } : null;
  });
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

  const minOrder = mode.channel === "delivery" ? (zone?.minOrderPiasters ?? 0) : 0;
  const editLine = (lineKey: string) => {
    const line = state.lines.find((l) => l.key === lineKey);
    const item = line && items.get(line.itemId);
    if (!item) return;
    setCartOpen(false);
    setOpen({ item, lineKey });
  };

  const search = (
    <div className="relative">
      <label className="sr-only" htmlFor="menu-search">
        {t.menu.search}
      </label>
      <input id="menu-search" type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t.menu.search} className="field !min-h-11" />
    </div>
  );

  return (
    <div className="min-h-dvh bg-paper pb-32 lg:pb-16">
      <header data-menu-header className="sticky top-0 z-30 bg-olive text-thread">
        <div className="mx-auto max-w-[86rem] lg:px-10">
          <div className="flex items-center gap-3 px-4 pt-2 lg:px-0 lg:py-3">
            <Link href={`/${locale}`} aria-label={t.nav.home} className="flex min-h-11 items-center">
              <Wordmark className="h-6 lg:h-8" />
            </Link>
            <div className="ms-6 hidden min-w-0 flex-1 items-center gap-4 lg:flex">
              <ModeLine label={modeLabel} action={mode.channel === "dine_in" ? null : t.menu.changeMode} open={modeOpen} onToggle={() => setModeOpen((v) => !v)} />
              <div className="ms-auto w-72 text-ink">{search}</div>
            </div>
            <LangSwitch locale={locale} label={t.nav.switchLang} className="ms-auto lg:ms-0" />
          </div>
          <div className="px-4 lg:hidden">
            <ModeLine label={modeLabel} action={mode.channel === "dine_in" ? null : t.menu.changeMode} open={modeOpen} onToggle={() => setModeOpen((v) => !v)} />
          </div>
          {(modeOpen || needsArea) && mode.channel !== "dine_in" && (
            <div className="max-w-2xl px-4 pt-1 pb-4 lg:px-0">
              <p className="font-semibold">{t.menu.pickMode}</p>
              <div className="mt-3 flex gap-2">
                {(["pickup", "delivery"] as const).map((c) => (
                  <button
                    key={c}
                    onClick={() => {
                      cart.setMode({ channel: c, zoneId: c === "delivery" ? mode.zoneId : undefined });
                      if (c === "pickup") setModeOpen(false);
                    }}
                    disabled={c === "delivery" && !deliveryEnabled}
                    aria-pressed={mode.channel === c}
                    className={`btn btn-sm flex-1 ${mode.channel === c ? "btn-thread" : "btn-line"}`}
                  >
                    {t.menu.modes[c]}
                  </button>
                ))}
              </div>
              {mode.channel === "pickup" && pickupPaused && <p className="mt-3">{t.menu.pausedPickup}</p>}
              {mode.channel === "delivery" &&
                (deliveryEnabled && zones.length ? (
                  <div className="mt-4">
                    <p className="font-semibold">{t.menu.deliveryArea}</p>
                    <div className="mt-2 grid gap-2">
                      {zones.map((z) => (
                        <button
                          key={z.id}
                          onClick={() => {
                            cart.setMode({ channel: "delivery", zoneId: z.id });
                            setModeOpen(false);
                          }}
                          aria-pressed={mode.zoneId === z.id}
                          className={`fast flex min-h-13 flex-wrap items-center justify-between gap-x-4 rounded-xl px-4 py-2 text-start ${mode.zoneId === z.id ? "bg-thread text-ink" : "bg-olive-deep"}`}
                        >
                          <span className="font-medium">{ar ? z.nameAr : z.nameEn}</span>
                          <span className="num text-sm">{fmt(t.menu.deliveryMin, { min: formatEGP(z.minOrderPiasters, locale), fee: formatEGP(z.feePiasters, locale) })}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                ) : (
                  <p className="mt-3">{t.menu.noDelivery}</p>
                ))}
            </div>
          )}
          {!q && (
            <nav ref={tabsRef} className="scrollbar-none flex gap-1 overflow-x-auto px-3 pt-1 lg:hidden" aria-label={t.menu.title}>
              {categories.map((c) => (
                <a
                  key={c.id}
                  data-tab={c.id}
                  href={`#cat-${c.slug}`}
                  aria-current={activeCat === c.id || undefined}
                  className={`flex min-h-11 shrink-0 items-center border-b-4 px-2.5 ${activeCat === c.id ? "border-deer font-semibold" : "border-transparent text-thread-soft"}`}
                >
                  {ar ? c.nameAr : c.nameEn}
                </a>
              ))}
            </nav>
          )}
        </div>
      </header>

      <div className="mx-auto max-w-[86rem] px-4 lg:grid lg:grid-cols-[11rem_minmax(0,1fr)_22rem] lg:gap-12 lg:px-10">
        <nav className="sticky top-24 hidden self-start pt-10 lg:block" aria-label={t.menu.title}>
          <ul>
            {categories.map((c) => (
              <li key={c.id}>
                <a href={`#cat-${c.slug}`} aria-current={activeCat === c.id || undefined} className={`flex min-h-11 items-center border-s-4 ps-4 ${activeCat === c.id ? "border-deer font-bold" : "border-transparent text-ink-soft hover:text-ink"}`}>
                  {ar ? c.nameAr : c.nameEn}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <main className="min-w-0">
          <div className="pt-4 lg:hidden">{search}</div>
          {filtered.length === 0 && (
            <div className="py-16 text-center">
              <p>{t.menu.empty}</p>
              <button onClick={() => setQuery("")} className="btn btn-sm btn-line mt-4">
                {t.menu.clear}
              </button>
            </div>
          )}
          {filtered.map((c) => (
            <section key={c.id} id={`cat-${c.slug}`} data-cat={c.id} className="scroll-mt-32 pt-10 lg:scroll-mt-20">
              <h2 className="title text-3xl lg:text-4xl">{ar ? c.nameAr : c.nameEn}</h2>
              <ul className="mt-4 grid grid-cols-2 gap-x-3 gap-y-7 sm:gap-x-5 md:grid-cols-3 lg:grid-cols-2 xl:grid-cols-3">
                {c.items.map((item) =>
                  item.isSeasonal && item.photoUrl && !item.soldOut ? (
                    <Feature key={item.id} item={item} locale={locale} t={t} onOpen={() => setOpen({ item })} />
                  ) : (
                    <Card key={item.id} item={item} locale={locale} t={t} charm={charm && charm.left > 0 && charm.itemIds.includes(item.id) ? charm.name : null} onOpen={() => setOpen({ item })} />
                  ),
                )}
              </ul>
            </section>
          ))}
          <p className="mt-14 text-sm text-ink-soft">{t.menu.photos}</p>
        </main>

        <aside className="sticky top-24 hidden max-h-[calc(100dvh-7rem)] flex-col self-start pt-10 lg:flex" aria-label={t.cart.title}>
          <h2 className="title text-2xl">{t.cart.title}</h2>
          <div className="min-h-0 flex-1 overflow-y-auto pe-1">
            <OrderLines locale={locale} t={t} items={items} onEdit={editLine} />
          </div>
          <div className="pt-4">
            <CheckoutLink locale={locale} t={t} items={items} minOrder={minOrder} />
          </div>
        </aside>
      </div>

      {count > 0 && !cartOpen && !open && (
        <div className="fixed inset-x-0 bottom-0 z-30 px-4 pb-[max(1rem,env(safe-area-inset-bottom))] lg:hidden">
          <button onClick={() => setCartOpen(true)} className="btn btn-olive mx-auto flex w-full max-w-lg justify-between shadow-[0_10px_30px_-8px_rgb(42_26_18/0.6)]">
            <span className="flex items-center gap-3">
              <span className="num grid size-7 place-items-center rounded-lg bg-deer text-sm text-ink">{formatNumber(count, locale)}</span>
              {t.cart.view}
            </span>
            <span className="num font-normal">{formatEGP(total, locale)}</span>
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
        <Sheet label={t.cart.title} closeLabel={t.item.close} onClose={() => setCartOpen(false)} footer={count > 0 ? <CheckoutLink locale={locale} t={t} items={items} minOrder={minOrder} /> : undefined}>
          <div className="px-5 pt-6 pb-6">
            <h2 className="title pe-12 text-3xl">{t.cart.title}</h2>
            <OrderLines locale={locale} t={t} items={items} onEdit={editLine} />
          </div>
        </Sheet>
      )}
    </div>
  );
}

function ModeLine({ label, action, open, onToggle }: { label: string; action: string | null; open: boolean; onToggle: () => void }) {
  return (
    <div className="flex min-w-0 items-center gap-4">
      <p className="num min-w-0 truncate">{label}</p>
      {action && (
        <button className="link min-h-11 shrink-0" onClick={onToggle} aria-expanded={open}>
          {action}
        </button>
      )}
    </div>
  );
}

function Card({ item, locale, t, charm, onOpen }: { item: MenuItem; locale: Locale; t: Dict; charm: string | null; onOpen: () => void }) {
  const ar = locale === "ar";
  const desc = ar ? item.descriptionAr : item.descriptionEn;
  const label = item.isSignature ? t.menu.signature : item.isSeasonal ? t.menu.seasonal : null;
  return (
    <li>
      <button disabled={item.soldOut} onClick={onOpen} className="group flex h-full w-full flex-col text-start disabled:cursor-not-allowed">
        <span className={`relative block aspect-[5/4] w-full overflow-hidden rounded-2xl bg-olive ${item.soldOut ? "opacity-45 grayscale" : ""}`}>
          {item.photoUrl ? (
            <ItemPhoto item={item} locale={locale} className="size-full" sizes="(min-width: 1280px) 15rem, (min-width: 768px) 30vw, 46vw" />
          ) : (
            <Stitch art="snowflake" className="absolute inset-0 m-auto h-1/2 text-olive-lit" />
          )}
          {!item.soldOut && (
            <span aria-hidden className="fast absolute end-2 bottom-2 grid size-10 place-items-center rounded-xl bg-thread text-ink group-hover:bg-paper">
              <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round">
                <path d="M12 5v14M5 12h14" />
              </svg>
            </span>
          )}
        </span>
        <span className="mt-2.5 block leading-snug font-bold sm:text-lg">{ar ? item.nameAr : item.nameEn}</span>
        {desc && <span className="mt-0.5 block text-sm text-ink-soft sm:text-base">{desc}</span>}
        <span className="mt-1 flex flex-wrap gap-x-3">
          <span className={item.soldOut ? "font-semibold text-rust" : "num"}>{item.soldOut ? t.menu.soldOut : formatEGP(item.pricePiasters, locale)}</span>
          {label && !item.soldOut && <span className="text-rust">{label}</span>}
          {charm && <span className="text-rust">+ {charm}</span>}
        </span>
      </button>
    </li>
  );
}

/** The season's drink, given the room it deserves. */
function Feature({ item, locale, t, onOpen }: { item: MenuItem; locale: Locale; t: Dict; onOpen: () => void }) {
  const ar = locale === "ar";
  return (
    <li className="col-span-full">
      <button onClick={onOpen} className="group grid w-full items-center overflow-hidden rounded-3xl bg-olive text-start text-thread sm:grid-cols-[minmax(0,16rem)_1fr]">
        <ItemPhoto item={item} locale={locale} className="aspect-[4/3] w-full sm:aspect-square" sizes="(min-width: 640px) 16rem, 100vw" priority />
        <span className="block p-6">
          <span className="title block text-2xl lg:text-3xl">{ar ? item.nameAr : item.nameEn}</span>
          <span className="mt-2 block max-w-[40ch] leading-relaxed">{ar ? item.descriptionAr : item.descriptionEn}</span>
          <span className="mt-5 flex items-center justify-between gap-4">
            <span className="num text-xl">{formatEGP(item.pricePiasters, locale)}</span>
            <span className="btn btn-sm btn-thread">{t.season.order}</span>
          </span>
        </span>
      </button>
    </li>
  );
}

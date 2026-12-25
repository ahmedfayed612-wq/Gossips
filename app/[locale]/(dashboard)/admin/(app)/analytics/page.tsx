import Link from "next/link";
import { notFound } from "next/navigation";
import { sql } from "drizzle-orm";
import { BarList, DayBars, HeatGrid } from "@/components/admin/charts";
import { PageHead } from "@/components/admin/PageHead";
import { requirePage } from "@/lib/auth/page";
import { db } from "@/lib/db";
import { getDict } from "@/lib/i18n";
import { isLocale } from "@/lib/i18n/config";
import { formatEGP, formatNumber } from "@/lib/money";

export const dynamic = "force-dynamic";

const COUNTED = sql`status not in ('cancelled', 'refunded', 'payment_pending', 'payment_failed')`;

export default async function Page({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<{ range?: string }> }) {
  const [{ locale }, { range }] = await Promise.all([params, searchParams]);
  if (!isLocale(locale)) notFound();
  await requirePage("analytics:view", locale);
  const t = getDict(locale);
  const ar = locale === "ar";
  const days = range === "30" ? 30 : range === "1" ? 1 : 7;
  const since = sql`(date_trunc('day', now() at time zone 'Africa/Cairo') - make_interval(days => ${days - 1})) at time zone 'Africa/Cairo'`;

  const [totals, channels, top, attribution, heat, repeat, funnel, daily] = await Promise.all([
    db.execute<{ revenue: number; orders: number; pairing: number }>(sql`
      select coalesce(sum(total_piasters),0)::int revenue, count(*)::int orders, count(*) filter (where pairing_accepted)::int pairing
      from orders where created_at >= ${since} and ${COUNTED}`),
    db.execute<{ channel: string; orders: number; revenue: number }>(sql`
      select channel::text, count(*)::int orders, coalesce(sum(total_piasters),0)::int revenue
      from orders where created_at >= ${since} and ${COUNTED} group by 1 order by 2 desc`),
    db.execute<{ name_en: string; name_ar: string; qty: number }>(sql`
      select oi.name_en, oi.name_ar, sum(oi.quantity)::int qty from order_items oi join orders o on o.id = oi.order_id
      where o.created_at >= ${since} and o.status not in ('cancelled','refunded','payment_pending','payment_failed')
      group by 1,2 order by 3 desc limit 8`),
    db.execute<{ source: string; campaign: string; orders: number; revenue: number }>(sql`
      select coalesce(utm_source,'') source, coalesce(utm_campaign,'') campaign, count(*)::int orders, coalesce(sum(total_piasters),0)::int revenue
      from orders where created_at >= ${since} and ${COUNTED} group by 1,2 order by 4 desc limit 12`),
    db.execute<{ dow: number; hr: number; n: number }>(sql`
      select extract(dow from created_at at time zone 'Africa/Cairo')::int dow, extract(hour from created_at at time zone 'Africa/Cairo')::int hr, count(*)::int n
      from orders where created_at >= now() - interval '30 days' and ${COUNTED} group by 1,2`),
    db.execute<{ customers: number; repeaters: number }>(sql`
      select count(*)::int customers, count(*) filter (where n > 1)::int repeaters
      from (select customer_id, count(*) n from orders where customer_id is not null and ${COUNTED} group by 1) x`),
    db.execute<{ name: string; n: number }>(sql`
      select name, count(*)::int n from analytics_events where created_at >= ${since}
      and name in ('menu_view','add_to_cart','checkout_start','order_placed','pairing_shown','pairing_accepted') group by 1`),
    db.execute<{ day: string; revenue: number }>(sql`
      select to_char(d.day, 'YYYY-MM-DD') as day, coalesce(sum(o.total_piasters), 0)::int as revenue
      from generate_series(
        date_trunc('day', now() at time zone 'Africa/Cairo') - make_interval(days => ${days - 1}),
        date_trunc('day', now() at time zone 'Africa/Cairo'), interval '1 day') as d(day)
      left join orders o on (o.created_at at time zone 'Africa/Cairo')::date = d.day::date
        and o.status not in ('cancelled', 'refunded', 'payment_pending', 'payment_failed')
      group by d.day order by d.day`),
  ]);
  const tot = totals.rows[0] ?? { revenue: 0, orders: 0, pairing: 0 };
  const aov = tot.orders ? Math.round(tot.revenue / tot.orders) : 0;
  const rep = repeat.rows[0] ?? { customers: 0, repeaters: 0 };
  const f = Object.fromEntries(funnel.rows.map((r) => [r.name, r.n])) as Record<string, number>;
  const pct = (a: number, b: number) => (b ? `${formatNumber(Math.round((a / b) * 100), locale)}%` : "—");
  const summary = encodeURIComponent(
    `GO&SIPS · ${days === 1 ? "Today" : `${days} days`}\nRevenue: ${formatEGP(tot.revenue, "en")}\nOrders: ${tot.orders}\nAvg order: ${formatEGP(aov, "en")}\nTop: ${top.rows.slice(0, 3).map((r) => `${r.name_en} (${r.qty})`).join(", ")}`,
  );

  const lang = ar ? "ar-EG" : "en-GB";
  const day = (iso: string, o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(lang, { ...o, timeZone: "UTC" }).format(new Date(`${iso}T12:00:00Z`));
  // 2026-02-01 is a Sunday: gives localized weekday names for day-of-week 0 to 6.
  const weekday = (dow: number) => day(`2026-02-0${dow + 1}`, { weekday: "long" });
  const count = new Map(heat.rows.map((h) => [`${h.dow}-${h.hr}`, h.n]));
  // The café's day runs 09:00 to 02:00, so the grid does too.
  const hours = [9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 0, 1, 2].map((hour) => ({ hour, label: formatNumber(hour, locale) }));
  const channelName: Record<string, string> = { pickup: t.menu.modes.pickup, delivery: t.menu.modes.delivery, dine_in: t.ways.table.name };
  const steps = ["menu_view", "add_to_cart", "checkout_start", "order_placed"] as const;
  const stats = [
    { label: t.admin.analytics.orders, value: formatNumber(tot.orders, locale) },
    { label: t.admin.analytics.aov, value: formatEGP(aov, locale) },
    { label: t.admin.analytics.pairing, value: pct(f.pairing_accepted ?? tot.pairing, f.pairing_shown ?? tot.orders) },
    { label: t.admin.analytics.repeat, value: pct(rep.repeaters, rep.customers) },
  ];
  const h2 = "mb-5 text-xl font-bold";

  return (
    <div className="max-w-6xl">
      <PageHead title={t.admin.nav.analytics}>
        <nav className="flex rounded-xl bg-paper-deep p-1" aria-label={t.admin.nav.analytics}>
          {[
            ["1", t.admin.analytics.today],
            ["7", t.admin.analytics.week],
            ["30", t.admin.analytics.month],
          ].map(([v, l]) => (
            <Link key={v} href={`?range=${v}`} aria-current={String(days) === v || undefined} className={`flex min-h-10 items-center rounded-lg px-4 ${String(days) === v ? "bg-olive font-semibold text-thread" : ""}`}>
              {l}
            </Link>
          ))}
        </nav>
        <a href={`https://wa.me/?text=${summary}`} target="_blank" rel="noopener noreferrer" className="btn btn-sm btn-line">
          {t.admin.analytics.share}
        </a>
      </PageHead>

      <section className="overflow-hidden rounded-3xl bg-olive text-thread">
        <div aria-hidden className="knit knit-edge h-10" />
        <div className="flex flex-wrap items-end gap-x-14 gap-y-6 p-6 sm:p-8">
          <div className="me-auto">
            <p className="text-lg">{t.admin.analytics.revenue}</p>
            <p className="title mt-1 text-5xl lg:text-6xl">{formatEGP(tot.revenue, locale)}</p>
          </div>
          <dl className="grid grid-cols-2 gap-x-10 gap-y-5 sm:grid-cols-4">
            {stats.map((x) => (
              <div key={x.label}>
                <dt className="text-thread-soft">{x.label}</dt>
                <dd className="mt-0.5 text-2xl font-bold">{x.value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {tot.orders === 0 && <p className="mt-10 text-lg">{t.admin.analytics.noSales}</p>}

      {days > 1 && tot.orders > 0 && (
        <section className="mt-12">
          <h2 className={h2}>{t.admin.analytics.daily}</h2>
          <DayBars
            caption={t.admin.analytics.daily}
            days={daily.rows.map((d) => ({
              key: d.day,
              short: day(d.day, days === 7 ? { weekday: "short" } : { day: "numeric" }),
              long: day(d.day, { weekday: "long", day: "numeric", month: "long" }),
              value: d.revenue,
              text: formatEGP(d.revenue, locale),
            }))}
          />
        </section>
      )}

      <div className="mt-14 grid gap-x-16 gap-y-14 md:grid-cols-2">
        {top.rows.length > 0 && (
          <section>
            <h2 className={h2}>{t.admin.analytics.topItems}</h2>
            <BarList rows={top.rows.map((r) => ({ key: r.name_en, label: ar ? r.name_ar : r.name_en, value: r.qty, text: formatNumber(r.qty, locale) }))} />
          </section>
        )}
        <div className="space-y-14">
          {channels.rows.length > 0 && (
            <section>
              <h2 className={h2}>{t.admin.analytics.byChannel}</h2>
              <BarList rows={channels.rows.map((c) => ({ key: c.channel, label: channelName[c.channel] ?? c.channel, note: `${formatNumber(c.orders, locale)} ${t.admin.analytics.orders.toLowerCase()}`, value: c.revenue, text: formatEGP(c.revenue, locale) }))} />
            </section>
          )}
          <section>
            <h2 className={h2}>{t.admin.analytics.funnel}</h2>
            <BarList
              max={Math.max(1, f.menu_view ?? 0)}
              rows={steps.map((k, i) => ({ key: k, label: t.admin.analytics.steps[k], note: i > 0 && f.menu_view ? pct(f[k] ?? 0, f.menu_view) : undefined, value: f[k] ?? 0, text: formatNumber(f[k] ?? 0, locale) }))}
            />
          </section>
        </div>
      </div>

      <section className="mt-14">
        <h2 className={h2}>{t.admin.analytics.peak}</h2>
        <HeatGrid
          rows={[6, 0, 1, 2, 3, 4, 5].map((dow) => ({ key: dow, label: weekday(dow) }))}
          hours={hours}
          cell={(dow, hour) => {
            const n = count.get(`${dow}-${hour}`) ?? 0;
            return { n, title: `${weekday(dow)} ${formatNumber(hour, locale)}:00, ${formatNumber(n, locale)} ${t.admin.analytics.orders.toLowerCase()}` };
          }}
          less={ar ? "أهدى" : "Quieter"}
          more={ar ? "أزحم" : "Busier"}
        />
      </section>

      {attribution.rows.length > 0 && (
        <section className="mt-14">
          <h2 className={h2}>{t.admin.analytics.attribution}</h2>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[32rem]">
              <thead>
                <tr className="border-b-2 border-ink">
                  <th className="py-3 text-start">{t.admin.analytics.source}</th>
                  <th className="text-start">{t.admin.analytics.campaign}</th>
                  <th className="text-end">{t.admin.analytics.orders}</th>
                  <th className="text-end">{t.admin.analytics.revenue}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {attribution.rows.map((r, i) => (
                  <tr key={i}>
                    <td className="py-3">{r.source ? <bdi dir="ltr">{r.source}</bdi> : t.admin.analytics.direct}</td>
                    <td className="text-ink-soft">
                      <bdi dir="ltr">{r.campaign}</bdi>
                    </td>
                    <td className="num text-end">{formatNumber(r.orders, locale)}</td>
                    <td className="num text-end">{formatEGP(r.revenue, locale)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}

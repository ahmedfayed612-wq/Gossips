import Link from "next/link";
import { notFound } from "next/navigation";
import { sql } from "drizzle-orm";
import { requirePage } from "@/lib/auth/page";
import { db } from "@/lib/db";
import { getDict } from "@/lib/i18n";
import { isLocale } from "@/lib/i18n/config";
import { formatEGP, formatNumber } from "@/lib/money";

export const dynamic = "force-dynamic";

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-line p-4">
      <p className="micro">{label}</p>
      <p className="num serif mt-1 text-3xl">{value}</p>
    </div>
  );
}

const COUNTED = sql`status not in ('cancelled', 'refunded', 'payment_pending', 'payment_failed')`;

export default async function Page({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<{ range?: string }> }) {
  const [{ locale }, { range }] = await Promise.all([params, searchParams]);
  if (!isLocale(locale)) notFound();
  await requirePage("analytics:view", locale);
  const t = getDict(locale);
  const ar = locale === "ar";
  const days = range === "30" ? 30 : range === "1" ? 1 : 7;
  const since = sql`(date_trunc('day', now() at time zone 'Africa/Cairo') - make_interval(days => ${days - 1})) at time zone 'Africa/Cairo'`;

  const [totals, channels, top, attribution, heat, repeat, funnel] = await Promise.all([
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
      select coalesce(utm_source,'direct') source, coalesce(utm_campaign,'—') campaign, count(*)::int orders, coalesce(sum(total_piasters),0)::int revenue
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
  ]);
  const tot = totals.rows[0] ?? { revenue: 0, orders: 0, pairing: 0 };
  const aov = tot.orders ? Math.round(tot.revenue / tot.orders) : 0;
  const rep = repeat.rows[0] ?? { customers: 0, repeaters: 0 };
  const f = Object.fromEntries(funnel.rows.map((r) => [r.name, r.n])) as Record<string, number>;
  const maxHeat = Math.max(1, ...heat.rows.map((h) => h.n));
  const pct = (a: number, b: number) => (b ? `${formatNumber(Math.round((a / b) * 100), locale)}%` : "—");
  const summary = encodeURIComponent(
    `GO&SIPS · ${days === 1 ? "Today" : `${days} days`}\nRevenue: ${formatEGP(tot.revenue, "en")}\nOrders: ${tot.orders}\nAvg order: ${formatEGP(aov, "en")}\nTop: ${top.rows.slice(0, 3).map((r) => `${r.name_en} (${r.qty})`).join(", ")}`,
  );

  return (
    <div className="mx-auto max-w-5xl space-y-8">
      <div className="flex flex-wrap items-center gap-2">
        {[
          ["1", t.admin.analytics.today],
          ["7", t.admin.analytics.week],
          ["30", t.admin.analytics.month],
        ].map(([v, l]) => (
          <Link key={v} href={`?range=${v}`} className={`flex min-h-11 items-center rounded-full px-4 text-sm ${String(days) === v ? "bg-ink text-paper" : "border border-line"}`}>
            {l}
          </Link>
        ))}
        <a href={`https://wa.me/?text=${summary}`} target="_blank" rel="noopener noreferrer" className="ms-auto flex min-h-11 items-center rounded-full border border-ink px-4 text-sm">
          {ar ? "ابعت الملخص على واتساب" : "Send summary on WhatsApp"}
        </a>
      </div>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
        <Stat label={t.admin.analytics.revenue} value={formatEGP(tot.revenue, locale)} />
        <Stat label={t.admin.analytics.orders} value={formatNumber(tot.orders, locale)} />
        <Stat label={t.admin.analytics.aov} value={formatEGP(aov, locale)} />
        <Stat label={t.admin.analytics.pairing} value={pct(f.pairing_accepted ?? tot.pairing, f.pairing_shown ?? tot.orders)} />
        <Stat label={t.admin.analytics.repeat} value={pct(rep.repeaters, rep.customers)} />
      </div>

      <div className="grid gap-8 md:grid-cols-2">
        <section>
          <h2 className="micro mb-2">{t.admin.analytics.byChannel}</h2>
          <ul className="divide-y divide-line text-sm">
            {channels.rows.map((c) => (
              <li key={c.channel} className="flex justify-between py-2">
                <span>{t.menu.modes[c.channel as "pickup"]?.replace("{table}", "") ?? c.channel}</span>
                <span className="num">
                  {formatNumber(c.orders, locale)} · {formatEGP(c.revenue, locale)}
                </span>
              </li>
            ))}
          </ul>
        </section>
        <section>
          <h2 className="micro mb-2">{t.admin.analytics.topItems}</h2>
          <ol className="divide-y divide-line text-sm">
            {top.rows.map((r) => (
              <li key={r.name_en} className="flex justify-between py-2">
                <span>{ar ? r.name_ar : r.name_en}</span>
                <span className="num">{formatNumber(r.qty, locale)}</span>
              </li>
            ))}
          </ol>
        </section>
      </div>

      <section>
        <h2 className="micro mb-2">{t.admin.analytics.attribution}</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="micro">
              <tr>
                <th className="py-2 text-start">utm_source</th>
                <th className="text-start">utm_campaign</th>
                <th className="text-end">{t.admin.analytics.orders}</th>
                <th className="text-end">{t.admin.analytics.revenue}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {attribution.rows.map((r, i) => (
                <tr key={i}>
                  <td className="py-2" dir="ltr">
                    {r.source}
                  </td>
                  <td dir="ltr">{r.campaign}</td>
                  <td className="num text-end">{formatNumber(r.orders, locale)}</td>
                  <td className="num text-end">{formatEGP(r.revenue, locale)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section>
        <h2 className="micro mb-2">{t.admin.analytics.peak} (30d)</h2>
        <div className="overflow-x-auto">
          <div className="grid min-w-[640px] gap-[2px]" style={{ gridTemplateColumns: "3rem repeat(24, 1fr)" }} dir="ltr">
            {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d, dow) => (
              <div key={d} className="contents">
                <span className="micro self-center">{d}</span>
                {Array.from({ length: 24 }, (_, hr) => {
                  const n = heat.rows.find((h) => h.dow === dow && h.hr === hr)?.n ?? 0;
                  return <span key={hr} title={`${d} ${hr}:00 · ${n}`} className="h-5 rounded-[2px]" style={{ background: n ? `color-mix(in oklab, var(--gs-ink) ${Math.round((n / maxHeat) * 85) + 10}%, var(--gs-paper))` : "var(--gs-line)" }} />;
                })}
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="text-sm">
        <h2 className="micro mb-2">Funnel</h2>
        <p className="num" dir="ltr">
          menu_view {f.menu_view ?? 0} → add_to_cart {f.add_to_cart ?? 0} → checkout_start {f.checkout_start ?? 0} → order_placed {f.order_placed ?? 0}
        </p>
      </section>
    </div>
  );
}

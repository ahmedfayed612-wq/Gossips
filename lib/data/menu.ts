import "server-only";
import { and, asc, desc, eq, gte, inArray, lte, or, sql } from "drizzle-orm";
import { db, schema as s } from "@/lib/db";
import type { CatalogItem } from "@/lib/orders/pricing";
import { quoteMinutes, isPickupPaused } from "@/lib/orders/quote";

/** Public, customer-safe menu shape. */
export type MenuItem = CatalogItem & {
  slug: string;
  categoryId: string;
  descriptionAr: string;
  descriptionEn: string;
  photoUrl: string | null;
  isSignature: boolean;
  tags: string[];
  defaults: string[];
  pairing: { suggestedItemId: string; headlineAr: string; headlineEn: string } | null;
};
export type MenuCategory = { id: string; slug: string; nameAr: string; nameEn: string; items: MenuItem[] };

export async function getDefaultBranch() {
  const [b] = await db.select().from(s.branches).orderBy(asc(s.branches.createdAt)).limit(1);
  if (!b) throw new Error("No branch configured. Run npm run db:seed.");
  return b;
}

/** Loads the full catalog (items + groups + modifiers). Used by the menu UI and by pricing. */
export async function getCatalog(): Promise<{ categories: MenuCategory[]; items: Map<string, MenuItem> }> {
  const [cats, items, links, groups, mods, pairs] = await Promise.all([
    db.select().from(s.menuCategories).where(eq(s.menuCategories.active, true)).orderBy(asc(s.menuCategories.sort)),
    db.select().from(s.menuItems).where(eq(s.menuItems.active, true)).orderBy(asc(s.menuItems.sort)),
    db.select().from(s.itemModifierGroups).orderBy(asc(s.itemModifierGroups.sort)),
    db.select().from(s.modifierGroups),
    db.select().from(s.modifiers).where(eq(s.modifiers.active, true)).orderBy(asc(s.modifiers.sort)),
    db.select().from(s.itemPairings).orderBy(asc(s.itemPairings.sort)),
  ]);
  const groupById = new Map(groups.map((g) => [g.id, g]));
  const map = new Map<string, MenuItem>();
  for (const it of items) {
    const gs = links.filter((l) => l.itemId === it.id).map((l) => groupById.get(l.groupId)!).filter(Boolean);
    const ms = mods.filter((m) => gs.some((g) => g.id === m.groupId));
    const p = pairs.find((x) => x.itemId === it.id);
    map.set(it.id, {
      id: it.id,
      slug: it.slug,
      categoryId: it.categoryId,
      nameAr: it.nameAr,
      nameEn: it.nameEn,
      descriptionAr: it.descriptionAr,
      descriptionEn: it.descriptionEn,
      pricePiasters: it.pricePiasters,
      photoUrl: it.photoUrl,
      soldOut: it.soldOut,
      active: it.active,
      isDrink: it.isDrink,
      isSeasonal: it.isSeasonal,
      isSignature: it.isSignature,
      tags: it.tags,
      groups: gs.map((g) => ({ id: g.id, nameAr: g.nameAr, nameEn: g.nameEn, minSelect: g.minSelect, maxSelect: g.maxSelect })),
      modifiers: ms.map((m) => ({ id: m.id, groupId: m.groupId, nameAr: m.nameAr, nameEn: m.nameEn, priceDeltaPiasters: m.priceDeltaPiasters })),
      defaults: ms.filter((m) => m.isDefault).map((m) => m.id),
      pairing: p ? { suggestedItemId: p.suggestedItemId, headlineAr: p.headlineAr, headlineEn: p.headlineEn } : null,
    });
  }
  const categories = cats
    .map((c) => ({ id: c.id, slug: c.slug, nameAr: c.nameAr, nameEn: c.nameEn, items: [...map.values()].filter((i) => i.categoryId === c.id) }))
    .filter((c) => c.items.length > 0);
  return { categories, items: map };
}

/** Live ready-time quote and pickup pause state for the public site. */
export async function getQueueState() {
  const branch = await getDefaultBranch();
  const [{ n }] = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(s.orders)
    .where(and(eq(s.orders.branchId, branch.id), inArray(s.orders.status, ["placed", "accepted", "preparing"])));
  return {
    branch,
    openOrders: n,
    readyInMinutes: quoteMinutes({
      openOrders: n,
      avgPrepMinutes: branch.avgPrepMinutes,
      minQuoteMinutes: branch.minQuoteMinutes,
      parallelBaristas: branch.parallelBaristas,
      rushThreshold: branch.rushThreshold,
      rushExtraMinutes: branch.rushExtraMinutes,
    }),
    pickupPaused: isPickupPaused(branch.pickupPausedUntil),
  };
}

export async function getDeliveryZones(branchId: string) {
  return db
    .select()
    .from(s.deliveryZones)
    .where(and(eq(s.deliveryZones.branchId, branchId), eq(s.deliveryZones.active, true)))
    .orderBy(asc(s.deliveryZones.sort));
}

export async function getTableByToken(token: string) {
  if (!/^[A-Za-z0-9_-]{8,64}$/.test(token)) return null;
  const [t] = await db
    .select({ id: s.diningTables.id, label: s.diningTables.label, branchId: s.diningTables.branchId })
    .from(s.diningTables)
    .where(and(eq(s.diningTables.qrToken, token), eq(s.diningTables.active, true)));
  return t ?? null;
}

/** The season to show right now: a pinned one, else the one whose dates contain now. */
export async function getCurrentSeason() {
  const now = new Date();
  const [season] = await db
    .select()
    .from(s.seasons)
    .where(or(eq(s.seasons.pinned, true), and(lte(s.seasons.startsAt, now), gte(s.seasons.endsAt, now))))
    .orderBy(desc(s.seasons.pinned), asc(s.seasons.startsAt))
    .limit(1);
  if (!season) return null;
  return loadSeason(season);
}

export async function getSeasonBySlug(slug: string) {
  const [season] = await db.select().from(s.seasons).where(eq(s.seasons.slug, slug));
  return season ? loadSeason(season) : null;
}

async function loadSeason(season: typeof s.seasons.$inferSelect) {
  const [items, [stock], polls] = await Promise.all([
    db
      .select({ itemId: s.seasonItems.itemId })
      .from(s.seasonItems)
      .where(eq(s.seasonItems.seasonId, season.id))
      .orderBy(asc(s.seasonItems.sort)),
    db.select().from(s.charmStock).where(eq(s.charmStock.seasonId, season.id)),
    db.select().from(s.polls).where(and(eq(s.polls.seasonId, season.id), eq(s.polls.active, true))).limit(1),
  ]);
  return { season, itemIds: items.map((i) => i.itemId), charmsLeft: stock?.quantityLeft ?? 0, poll: polls[0] ?? null };
}

export async function getPollResults(pollId: string) {
  const options = await db.select().from(s.pollOptions).where(eq(s.pollOptions.pollId, pollId)).orderBy(asc(s.pollOptions.sort));
  const counts = await db
    .select({ optionId: s.pollVotes.optionId, n: sql<number>`count(*)::int` })
    .from(s.pollVotes)
    .where(eq(s.pollVotes.pollId, pollId))
    .groupBy(s.pollVotes.optionId);
  const total = counts.reduce((a, c) => a + c.n, 0);
  return {
    total,
    options: options.map((o) => ({ ...o, votes: counts.find((c) => c.optionId === o.id)?.n ?? 0 })),
  };
}

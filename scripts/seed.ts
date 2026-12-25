/**
 * Idempotent seed. Runs as the OWNER role (seeds are admin work, not app traffic).
 * Usage: npm run db:seed
 */
import { config } from "dotenv";
import { randomBytes } from "node:crypto";
import { Pool, neonConfig } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-serverless";
import { and, eq } from "drizzle-orm";
import ws from "ws";
import * as s from "../lib/db/schema";
import { EGP, categories, deliveryZones, modifierGroups, pairings } from "./seed-data";

config({ path: ".env.local" });
neonConfig.webSocketConstructor = ws;

const token = (bytes = 16) => randomBytes(bytes).toString("base64url");

async function main() {
  const url = process.env.DATABASE_URL_OWNER;
  if (!url) throw new Error("DATABASE_URL_OWNER is required");
  const pool = new Pool({ connectionString: url });
  const db = drizzle({ client: pool, schema: s });

  // ---- branch
  const branchValues = {
    slug: "obour",
    nameEn: "Gossips · Obour City", // TODO(gossips): exact mall name
    nameAr: "جوسيبس · العبور",
    addressEn: "Obour City, Qalyubia", // TODO(gossips): full address
    addressAr: "مدينة العبور، القليوبية",
    mallNoteEn: "Inside the mall, ground floor", // TODO(gossips): exact location in the mall
    mallNoteAr: "جوه المول، الدور الأرضي",
    pickupPointEn: "At the counter. Show your code.",
    pickupPointAr: "عند الكاونتر. ورّي الكود بتاعك.",
    // TODO(gossips): real opening hours
    hours: { sat: ["09:00", "01:00"], sun: ["09:00", "01:00"], mon: ["09:00", "01:00"], tue: ["09:00", "01:00"], wed: ["09:00", "01:00"], thu: ["09:00", "02:00"], fri: ["12:00", "02:00"] } as Record<string, [string, string]>,
    whatsappPhone: "", // TODO(gossips): WhatsApp number in E.164 without +
  };
  await db.insert(s.branches).values(branchValues).onConflictDoNothing({ target: s.branches.slug });
  const [branch] = await db.select().from(s.branches).where(eq(s.branches.slug, "obour"));

  // ---- modifier groups
  const groupIds = new Map<string, string>();
  for (const [gi, g] of modifierGroups.entries()) {
    await db
      .insert(s.modifierGroups)
      .values({ key: g.key, nameEn: g.en, nameAr: g.ar, minSelect: g.min, maxSelect: g.max, sort: gi })
      .onConflictDoUpdate({ target: s.modifierGroups.key, set: { nameEn: g.en, nameAr: g.ar, minSelect: g.min, maxSelect: g.max, sort: gi } });
    const [row] = await db.select().from(s.modifierGroups).where(eq(s.modifierGroups.key, g.key));
    groupIds.set(g.key, row.id);
    for (const [oi, o] of g.options.entries()) {
      const existing = await db.select().from(s.modifiers).where(and(eq(s.modifiers.groupId, row.id), eq(s.modifiers.key, o.key)));
      const values = { groupId: row.id, key: o.key, nameEn: o.en, nameAr: o.ar, priceDeltaPiasters: EGP(o.delta ?? 0), isDefault: !!o.def, sort: oi };
      if (existing.length) await db.update(s.modifiers).set(values).where(eq(s.modifiers.id, existing[0].id));
      else await db.insert(s.modifiers).values(values);
    }
  }

  // ---- categories + items
  const itemIds = new Map<string, string>();
  for (const [ci, c] of categories.entries()) {
    await db
      .insert(s.menuCategories)
      .values({ slug: c.slug, nameEn: c.en, nameAr: c.ar, sort: ci })
      .onConflictDoUpdate({ target: s.menuCategories.slug, set: { nameEn: c.en, nameAr: c.ar, sort: ci } });
    const [cat] = await db.select().from(s.menuCategories).where(eq(s.menuCategories.slug, c.slug));
    for (const [ii, it] of c.items.entries()) {
      const values = {
        categoryId: cat.id,
        slug: it.slug,
        nameEn: it.en,
        nameAr: it.ar,
        descriptionEn: it.descEn ?? "",
        descriptionAr: it.descAr ?? "",
        pricePiasters: EGP(it.price),
        photoUrl: it.photo ?? null,
        isDrink: it.drink ?? true,
        isSignature: !!it.signature,
        isSeasonal: !!it.seasonal,
        tags: it.tags ?? [],
        sort: ii,
      };
      // Prices are only set on first insert so dashboard edits survive a re-seed.
      await db.insert(s.menuItems).values(values).onConflictDoNothing({ target: s.menuItems.slug });
      const [row] = await db.select().from(s.menuItems).where(eq(s.menuItems.slug, it.slug));
      itemIds.set(it.slug, row.id);
      for (const [gi, gk] of (it.groups ?? []).entries()) {
        await db.insert(s.itemModifierGroups).values({ itemId: row.id, groupId: groupIds.get(gk)!, sort: gi }).onConflictDoNothing();
      }
    }
  }

  // ---- pairings
  for (const [pi, [a, b, en, ar]] of pairings.entries()) {
    await db
      .insert(s.itemPairings)
      .values({ itemId: itemIds.get(a)!, suggestedItemId: itemIds.get(b)!, headlineEn: en, headlineAr: ar, sort: pi })
      .onConflictDoNothing();
  }

  // ---- seasons
  const pumpkin = {
    slug: "pumpkin-season",
    nameEn: "Pumpkin season",
    nameAr: "موسم القرع",
    taglineEn: "Pick your favorite. It comes with a mini pumpkin.",
    taglineAr: "اختار المفضل عندك. وجايلك معاه قرعة صغيرة.",
    microcopyEn: ["LAYERED MILK & COFFEE / SMOOTH & CHILLED / NEVER RUSHED", "FRESHLY POURED / MADE FOR / SLOW MOMENTS", "SIGNATURE / ICED LATTE", "SERVED ICE COLD / SIP & SLOW DOWN"],
    microcopyAr: ["لبن وقهوة طبقات / ساقعة وناعمة / من غير استعجال", "متحضرة دلوقتي / معمولة / للحظات الهادية", "سيجنتشر / آيس لاتيه", "ساقعة تلج / اشرب وهدّي"],
    accent: "#D9772B",
    scene: { lidCharm: "pumpkin", sleeve: "plain", liquid: "latte" } as s.SceneConfig,
    charmNameEn: "mini pumpkin",
    charmNameAr: "قرعة صغيرة",
    startsAt: new Date("2026-10-01T00:00:00+02:00"),
    endsAt: new Date("2026-11-30T23:59:00+02:00"),
    pinned: false,
  };
  const christmas = {
    slug: "christmas",
    nameEn: "Christmas",
    nameAr: "الكريسماس",
    taglineEn: "The knit cup is out: hot chocolate, a full layer of shavings and a ladyfinger.",
    taglineAr: "الكوباية التريكو نزلت: هوت شوكليت وبشر شوكولاتة وليدي فينجر.",
    microcopyEn: [],
    microcopyAr: [],
    accent: "#DE8A5A",
    scene: { lidCharm: "none", sleeve: "fairisle", liquid: "latte" } as s.SceneConfig,
    charmNameEn: "",
    charmNameAr: "",
    startsAt: new Date("2026-12-01T00:00:00+02:00"),
    endsAt: new Date("2027-01-10T23:59:00+02:00"), // past Coptic Christmas (7 January)
    pinned: false,
  };
  const ramadan = {
    slug: "ramadan",
    nameEn: "Ramadan", // TODO(gossips): campaign name
    nameAr: "رمضان",
    taglineEn: "Pre-order for iftar. Skip the line at suhoor.",
    taglineAr: "اطلب بدري للفطار. ومن غير طابور على السحور.",
    microcopyEn: ["PRE-ORDER / FOR IFTAR", "SLOW NIGHTS / SLOW SIPS", "TODO(gossips) / RAMADAN COPY", "SUHOOR / SKIP THE LINE"],
    microcopyAr: ["اطلب بدري / للفطار", "ليالي هادية / وقهوة هادية", "TODO(gossips) / نص رمضان", "السحور / من غير طابور"],
    accent: "#C9A227",
    scene: { lidCharm: "lantern", sleeve: "plain", liquid: "latte" } as s.SceneConfig,
    charmNameEn: "mini lantern",
    charmNameAr: "فانوس صغير",
    startsAt: new Date("2027-02-08T00:00:00+02:00"), // expected start, TODO(gossips): confirm
    endsAt: new Date("2027-03-09T23:59:00+02:00"),
    pinned: false,
  };
  for (const season of [pumpkin, christmas, ramadan]) {
    await db.insert(s.seasons).values(season).onConflictDoNothing({ target: s.seasons.slug });
  }
  const [pumpkinRow] = await db.select().from(s.seasons).where(eq(s.seasons.slug, "pumpkin-season"));
  const [ramadanRow] = await db.select().from(s.seasons).where(eq(s.seasons.slug, "ramadan"));
  for (const [i, slug] of ["pumpkin-pie-latte", "cinnamon-latte", "midnight-matcha"].entries()) {
    await db.insert(s.seasonItems).values({ seasonId: pumpkinRow.id, itemId: itemIds.get(slug)!, sort: i }).onConflictDoNothing();
  }
  // TODO(gossips): Ramadan drinks are not defined yet; the season reuses signatures for preview.
  for (const [i, slug] of ["ice-gossips-coffee", "ice-spanish", "ice-pistachio-latte"].entries()) {
    await db.insert(s.seasonItems).values({ seasonId: ramadanRow.id, itemId: itemIds.get(slug)!, sort: i }).onConflictDoNothing();
  }
  const [christmasRow] = await db.select().from(s.seasons).where(eq(s.seasons.slug, "christmas"));
  await db.insert(s.seasonItems).values({ seasonId: christmasRow.id, itemId: itemIds.get("christmas-hot-chocolate")!, sort: 0 }).onConflictDoNothing();
  await db.insert(s.charmStock).values({ seasonId: pumpkinRow.id, quantityTotal: 300, quantityLeft: 137 }).onConflictDoNothing();
  await db.insert(s.charmStock).values({ seasonId: ramadanRow.id, quantityTotal: 0, quantityLeft: 0 }).onConflictDoNothing();

  // ---- poll
  const existingPoll = await db.select().from(s.polls).where(eq(s.polls.seasonId, pumpkinRow.id));
  if (!existingPoll.length) {
    const [poll] = await db
      .insert(s.polls)
      .values({ seasonId: pumpkinRow.id, questionEn: "Pick your favorite", questionAr: "اختار المفضل عندك" })
      .returning();
    const opts: [string, string, string][] = [
      ["pumpkin-pie-latte", "Pumpkin pie latte", "بامبكن باي لاتيه"],
      ["cinnamon-latte", "Cinnamon latte", "سينامون لاتيه"],
      ["midnight-matcha", "Midnight matcha", "ميدنايت ماتشا"],
    ];
    await db.insert(s.pollOptions).values(opts.map(([slug, en, ar], i) => ({ pollId: poll.id, itemId: itemIds.get(slug)!, labelEn: en, labelAr: ar, sort: i })));
  }

  // ---- tables (10 demo tables)
  for (let i = 1; i <= 10; i++) {
    await db
      .insert(s.diningTables)
      .values({ branchId: branch.id, label: `T${i}`, qrToken: token(12) })
      .onConflictDoNothing();
  }

  // ---- delivery zones
  const zones = await db.select().from(s.deliveryZones);
  if (!zones.length) {
    await db.insert(s.deliveryZones).values(
      deliveryZones.map((z, i) => ({ branchId: branch.id, nameEn: z.en, nameAr: z.ar, feePiasters: EGP(z.fee), minOrderPiasters: EGP(z.min), sort: i })),
    );
  }

  // ---- promo codes (perk first: the default UI never shouts discounts)
  await db
    .insert(s.promoCodes)
    .values([
      { code: "SIPSLOW", kind: "perk", value: 0, perkEn: "Free size-up on your first direct order", perkAr: "حجم أكبر ببلاش على أول طلب", maxUses: 500 },
      { code: "GOSSIPS10", kind: "percent", value: 1000, minOrderPiasters: EGP(100), maxUses: 200 },
    ])
    .onConflictDoNothing({ target: s.promoCodes.code });

  await pool.end();
  console.log(`Seeded: ${itemIds.size} items, ${groupIds.size} modifier groups, 2 seasons, 10 tables.`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});

/**
 * GO&SIPS database schema (Drizzle ORM).
 *
 * Conventions (see CLAUDE.md):
 * - Money is integer piasters (EGP x 100). Never floats.
 * - Times are timestamptz, displayed in Africa/Cairo.
 * - Bilingual text is two columns: *_ar + *_en.
 * - Branch-specific tables carry branch_id.
 *
 * The order state machine is enforced by a Postgres trigger in
 * drizzle/0001_order_state_machine.sql, not only here.
 */
import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  date,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

const ts = {
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
};

export const staffRoleEnum = pgEnum("staff_role", ["owner", "manager", "cashier", "barista"]);
export const orderChannelEnum = pgEnum("order_channel", ["dine_in", "pickup", "delivery"]);
export const orderStatusEnum = pgEnum("order_status", [
  "payment_pending",
  "payment_failed",
  "placed",
  "accepted",
  "preparing",
  "ready",
  "served",
  "picked_up",
  "out_for_delivery",
  "delivered",
  "cancelled",
  "refunded",
]);
export const paymentMethodEnum = pgEnum("payment_method", ["cash", "card"]);
export const paymentStatusEnum = pgEnum("payment_status", [
  "unpaid",
  "pending",
  "paid",
  "failed",
  "partially_refunded",
  "refunded",
]);
export const promoKindEnum = pgEnum("promo_kind", ["percent", "fixed", "perk"]);

// ---------------------------------------------------------------- branches
export const branches = pgTable("branches", {
  id: uuid("id").primaryKey().defaultRandom(),
  slug: text("slug").notNull().unique(),
  nameAr: text("name_ar").notNull(),
  nameEn: text("name_en").notNull(),
  addressAr: text("address_ar").notNull().default(""),
  addressEn: text("address_en").notNull().default(""),
  mallNoteAr: text("mall_note_ar").notNull().default(""),
  mallNoteEn: text("mall_note_en").notNull().default(""),
  pickupPointAr: text("pickup_point_ar").notNull().default(""),
  pickupPointEn: text("pickup_point_en").notNull().default(""),
  /** { "sat": ["09:00","01:00"], ... } local Cairo times. */
  hours: jsonb("hours").$type<Record<string, [string, string] | null>>().notNull().default({}),
  whatsappPhone: text("whatsapp_phone").notNull().default(""),
  instagramHandle: text("instagram_handle").notNull().default("gossips.eg"),
  avgPrepMinutes: integer("avg_prep_minutes").notNull().default(4),
  minQuoteMinutes: integer("min_quote_minutes").notNull().default(6),
  parallelBaristas: integer("parallel_baristas").notNull().default(2),
  rushThreshold: integer("rush_threshold").notNull().default(12),
  rushExtraMinutes: integer("rush_extra_minutes").notNull().default(8),
  lateThresholdMinutes: integer("late_threshold_minutes").notNull().default(12),
  pickupPausedUntil: timestamp("pickup_paused_until", { withTimezone: true }),
  deliveryEnabled: boolean("delivery_enabled").notNull().default(true),
  serviceChargeBps: integer("service_charge_bps").notNull().default(0),
  ...ts,
});

// ---------------------------------------------------------------- staff
/** user_id references neon_auth."user".id (managed by Neon Auth). */
export const staffRoles = pgTable("staff_roles", {
  userId: uuid("user_id").primaryKey(),
  email: text("email").notNull(),
  displayName: text("display_name").notNull().default(""),
  role: staffRoleEnum("role").notNull(),
  branchId: uuid("branch_id").references(() => branches.id),
  grantedBy: uuid("granted_by"),
  ...ts,
});

// ---------------------------------------------------------------- tables
export const diningTables = pgTable(
  "tables",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    branchId: uuid("branch_id").notNull().references(() => branches.id),
    label: text("label").notNull(),
    qrToken: text("qr_token").notNull().unique(),
    active: boolean("active").notNull().default(true),
    ...ts,
  },
  (t) => [uniqueIndex("tables_branch_label_uq").on(t.branchId, t.label)],
);

// ---------------------------------------------------------------- menu
export const menuCategories = pgTable("menu_categories", {
  id: uuid("id").primaryKey().defaultRandom(),
  slug: text("slug").notNull().unique(),
  nameAr: text("name_ar").notNull(),
  nameEn: text("name_en").notNull(),
  sort: integer("sort").notNull().default(0),
  active: boolean("active").notNull().default(true),
  ...ts,
});

export const menuItems = pgTable(
  "menu_items",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    categoryId: uuid("category_id").notNull().references(() => menuCategories.id),
    slug: text("slug").notNull().unique(),
    nameAr: text("name_ar").notNull(),
    nameEn: text("name_en").notNull(),
    descriptionAr: text("description_ar").notNull().default(""),
    descriptionEn: text("description_en").notNull().default(""),
    pricePiasters: integer("price_piasters").notNull(),
    photoUrl: text("photo_url"),
    tags: text("tags").array().notNull().default(sql`'{}'::text[]`),
    isDrink: boolean("is_drink").notNull().default(true),
    isSignature: boolean("is_signature").notNull().default(false),
    isSeasonal: boolean("is_seasonal").notNull().default(false),
    soldOut: boolean("sold_out").notNull().default(false),
    /** Optional { days: [0..6], from: "HH:MM", to: "HH:MM" } availability. */
    schedule: jsonb("schedule").$type<{ days?: number[]; from?: string; to?: string } | null>(),
    sort: integer("sort").notNull().default(0),
    active: boolean("active").notNull().default(true),
    ...ts,
  },
  (t) => [
    index("menu_items_category_idx").on(t.categoryId),
    check("menu_items_price_nonneg", sql`${t.pricePiasters} >= 0`),
  ],
);

export const modifierGroups = pgTable("modifier_groups", {
  id: uuid("id").primaryKey().defaultRandom(),
  key: text("key").notNull().unique(),
  nameAr: text("name_ar").notNull(),
  nameEn: text("name_en").notNull(),
  minSelect: integer("min_select").notNull().default(0),
  maxSelect: integer("max_select").notNull().default(1),
  sort: integer("sort").notNull().default(0),
  ...ts,
});

export const modifiers = pgTable("modifiers", {
  id: uuid("id").primaryKey().defaultRandom(),
  groupId: uuid("group_id").notNull().references(() => modifierGroups.id, { onDelete: "cascade" }),
  key: text("key").notNull(),
  nameAr: text("name_ar").notNull(),
  nameEn: text("name_en").notNull(),
  priceDeltaPiasters: integer("price_delta_piasters").notNull().default(0),
  isDefault: boolean("is_default").notNull().default(false),
  sort: integer("sort").notNull().default(0),
  active: boolean("active").notNull().default(true),
  ...ts,
});

export const itemModifierGroups = pgTable(
  "item_modifier_groups",
  {
    itemId: uuid("item_id").notNull().references(() => menuItems.id, { onDelete: "cascade" }),
    groupId: uuid("group_id").notNull().references(() => modifierGroups.id, { onDelete: "cascade" }),
    sort: integer("sort").notNull().default(0),
  },
  (t) => [primaryKey({ columns: [t.itemId, t.groupId] })],
);

export const itemPairings = pgTable(
  "item_pairings",
  {
    itemId: uuid("item_id").notNull().references(() => menuItems.id, { onDelete: "cascade" }),
    suggestedItemId: uuid("suggested_item_id").notNull().references(() => menuItems.id, { onDelete: "cascade" }),
    headlineEn: text("headline_en").notNull().default(""),
    headlineAr: text("headline_ar").notNull().default(""),
    sort: integer("sort").notNull().default(0),
  },
  (t) => [primaryKey({ columns: [t.itemId, t.suggestedItemId] })],
);

// ---------------------------------------------------------------- seasons
export type SceneConfig = {
  lidCharm: "pumpkin" | "lantern" | "none";
  sleeve: "plain" | "fairisle";
  liquid: "latte" | "midnight_matcha";
};

export const seasons = pgTable("seasons", {
  id: uuid("id").primaryKey().defaultRandom(),
  slug: text("slug").notNull().unique(),
  nameAr: text("name_ar").notNull(),
  nameEn: text("name_en").notNull(),
  taglineAr: text("tagline_ar").notNull().default(""),
  taglineEn: text("tagline_en").notNull().default(""),
  /** Four-corner micro-copy, [topStart, topEnd, bottomStart, bottomEnd]. */
  microcopyEn: text("microcopy_en").array().notNull().default(sql`'{}'::text[]`),
  microcopyAr: text("microcopy_ar").array().notNull().default(sql`'{}'::text[]`),
  accent: text("accent").notNull().default("#EAB3BB"),
  scene: jsonb("scene").$type<SceneConfig>().notNull(),
  charmNameAr: text("charm_name_ar").notNull().default(""),
  charmNameEn: text("charm_name_en").notNull().default(""),
  startsAt: timestamp("starts_at", { withTimezone: true }).notNull(),
  endsAt: timestamp("ends_at", { withTimezone: true }).notNull(),
  /** Manual override: when true this season shows regardless of dates. */
  pinned: boolean("pinned").notNull().default(false),
  ...ts,
});

export const seasonItems = pgTable(
  "season_items",
  {
    seasonId: uuid("season_id").notNull().references(() => seasons.id, { onDelete: "cascade" }),
    itemId: uuid("item_id").notNull().references(() => menuItems.id, { onDelete: "cascade" }),
    sort: integer("sort").notNull().default(0),
  },
  (t) => [primaryKey({ columns: [t.seasonId, t.itemId] })],
);

export const charmStock = pgTable(
  "charm_stock",
  {
    seasonId: uuid("season_id").primaryKey().references(() => seasons.id, { onDelete: "cascade" }),
    quantityTotal: integer("quantity_total").notNull().default(0),
    quantityLeft: integer("quantity_left").notNull().default(0),
    ...ts,
  },
  (t) => [check("charm_stock_nonneg", sql`${t.quantityLeft} >= 0 and ${t.quantityLeft} <= ${t.quantityTotal}`)],
);

// ---------------------------------------------------------------- customers + loyalty
export const customers = pgTable("customers", {
  id: uuid("id").primaryKey().defaultRandom(),
  phone: text("phone").notNull().unique(), // E.164
  name: text("name").notNull().default(""),
  locale: text("locale").notNull().default("ar"),
  marketingConsent: boolean("marketing_consent").notNull().default(false),
  ...ts,
});

export const loyaltyLedger = pgTable(
  "loyalty_ledger",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    customerId: uuid("customer_id").notNull().references(() => customers.id),
    orderId: uuid("order_id"),
    delta: integer("delta").notNull(),
    reason: text("reason").notNull(), // earn | redeem | adjust
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("loyalty_customer_idx").on(t.customerId),
    uniqueIndex("loyalty_order_reason_uq").on(t.orderId, t.reason),
  ],
);

// ---------------------------------------------------------------- delivery + slots + promos
export const deliveryZones = pgTable("delivery_zones", {
  id: uuid("id").primaryKey().defaultRandom(),
  branchId: uuid("branch_id").notNull().references(() => branches.id),
  nameAr: text("name_ar").notNull(),
  nameEn: text("name_en").notNull(),
  feePiasters: integer("fee_piasters").notNull().default(0),
  minOrderPiasters: integer("min_order_piasters").notNull().default(0),
  active: boolean("active").notNull().default(true),
  sort: integer("sort").notNull().default(0),
  ...ts,
});

export const pickupSlots = pgTable(
  "pickup_slots",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    branchId: uuid("branch_id").notNull().references(() => branches.id),
    startsAt: timestamp("starts_at", { withTimezone: true }).notNull(),
    capacity: integer("capacity").notNull().default(10),
    labelAr: text("label_ar").notNull().default(""),
    labelEn: text("label_en").notNull().default(""),
    ...ts,
  },
  (t) => [uniqueIndex("pickup_slots_branch_start_uq").on(t.branchId, t.startsAt)],
);

export const promoCodes = pgTable("promo_codes", {
  id: uuid("id").primaryKey().defaultRandom(),
  code: text("code").notNull().unique(),
  kind: promoKindEnum("kind").notNull(),
  /** percent: basis points (1000 = 10%); fixed: piasters; perk: 0. */
  value: integer("value").notNull().default(0),
  perkAr: text("perk_ar").notNull().default(""),
  perkEn: text("perk_en").notNull().default(""),
  minOrderPiasters: integer("min_order_piasters").notNull().default(0),
  maxUses: integer("max_uses"),
  uses: integer("uses").notNull().default(0),
  startsAt: timestamp("starts_at", { withTimezone: true }),
  endsAt: timestamp("ends_at", { withTimezone: true }),
  active: boolean("active").notNull().default(true),
  ...ts,
});

// ---------------------------------------------------------------- orders
export const orders = pgTable(
  "orders",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    /** Unguessable 128-bit token used by the public order-status page. */
    publicToken: text("public_token").notNull().unique(),
    branchId: uuid("branch_id").notNull().references(() => branches.id),
    channel: orderChannelEnum("channel").notNull(),
    tableId: uuid("table_id").references(() => diningTables.id),
    pickupCode: text("pickup_code").notNull(),
    businessDay: date("business_day").notNull(),
    slotId: uuid("slot_id").references(() => pickupSlots.id),
    slotAt: timestamp("slot_at", { withTimezone: true }),
    status: orderStatusEnum("status").notNull(),
    subtotalPiasters: integer("subtotal_piasters").notNull(),
    discountPiasters: integer("discount_piasters").notNull().default(0),
    deliveryFeePiasters: integer("delivery_fee_piasters").notNull().default(0),
    serviceChargePiasters: integer("service_charge_piasters").notNull().default(0),
    totalPiasters: integer("total_piasters").notNull(),
    paymentMethod: paymentMethodEnum("payment_method").notNull(),
    paymentStatus: paymentStatusEnum("payment_status").notNull().default("unpaid"),
    idempotencyKey: text("idempotency_key").notNull().unique(),
    customerId: uuid("customer_id").references(() => customers.id),
    customerName: text("customer_name").notNull().default(""),
    customerPhone: text("customer_phone").notNull().default(""),
    notes: text("notes").notNull().default(""),
    deliveryZoneId: uuid("delivery_zone_id").references(() => deliveryZones.id),
    deliveryAddress: jsonb("delivery_address").$type<{ line: string; landmark?: string; lat?: number; lng?: number } | null>(),
    promoCodeId: uuid("promo_code_id").references(() => promoCodes.id),
    pairingAccepted: boolean("pairing_accepted").notNull().default(false),
    utmSource: text("utm_source"),
    utmMedium: text("utm_medium"),
    utmCampaign: text("utm_campaign"),
    utmContent: text("utm_content"),
    locale: text("locale").notNull().default("ar"),
    quotedReadyAt: timestamp("quoted_ready_at", { withTimezone: true }),
    ...ts,
  },
  (t) => [
    index("orders_branch_status_idx").on(t.branchId, t.status),
    index("orders_created_idx").on(t.createdAt),
    uniqueIndex("orders_branch_day_code_uq").on(t.branchId, t.businessDay, t.pickupCode),
    check("orders_total_nonneg", sql`${t.totalPiasters} >= 0`),
  ],
);

export const orderItems = pgTable(
  "order_items",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    orderId: uuid("order_id").notNull().references(() => orders.id, { onDelete: "cascade" }),
    itemId: uuid("item_id").references(() => menuItems.id),
    nameAr: text("name_ar").notNull(),
    nameEn: text("name_en").notNull(),
    unitPricePiasters: integer("unit_price_piasters").notNull(),
    quantity: integer("quantity").notNull(),
    lineTotalPiasters: integer("line_total_piasters").notNull(),
    isDrink: boolean("is_drink").notNull().default(true),
    notes: text("notes").notNull().default(""),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("order_items_order_idx").on(t.orderId), check("order_items_qty", sql`${t.quantity} between 1 and 20`)],
);

export const orderItemModifiers = pgTable("order_item_modifiers", {
  id: uuid("id").primaryKey().defaultRandom(),
  orderItemId: uuid("order_item_id").notNull().references(() => orderItems.id, { onDelete: "cascade" }),
  modifierId: uuid("modifier_id").references(() => modifiers.id),
  groupNameAr: text("group_name_ar").notNull(),
  groupNameEn: text("group_name_en").notNull(),
  nameAr: text("name_ar").notNull(),
  nameEn: text("name_en").notNull(),
  priceDeltaPiasters: integer("price_delta_piasters").notNull().default(0),
});

/** Append-only. Written by the orders trigger. */
export const orderEvents = pgTable(
  "order_events",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    orderId: uuid("order_id").notNull().references(() => orders.id, { onDelete: "cascade" }),
    fromStatus: orderStatusEnum("from_status"),
    toStatus: orderStatusEnum("to_status").notNull(),
    actor: text("actor").notNull().default("system"),
    device: text("device").notNull().default(""),
    at: timestamp("at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("order_events_order_idx").on(t.orderId)],
);

export const orderCounters = pgTable(
  "order_counters",
  {
    branchId: uuid("branch_id").notNull().references(() => branches.id),
    businessDay: date("business_day").notNull(),
    lastNumber: integer("last_number").notNull().default(100),
  },
  (t) => [primaryKey({ columns: [t.branchId, t.businessDay] })],
);

// ---------------------------------------------------------------- payments
export const payments = pgTable(
  "payments",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    orderId: uuid("order_id").notNull().references(() => orders.id),
    provider: text("provider").notNull(), // paymob | cash
    providerRef: text("provider_ref"),
    amountPiasters: integer("amount_piasters").notNull(),
    status: paymentStatusEnum("status").notNull().default("pending"),
    /** Raw webhook payload with secrets stripped. Owner-only access. */
    raw: jsonb("raw"),
    ...ts,
  },
  (t) => [uniqueIndex("payments_provider_ref_uq").on(t.provider, t.providerRef)],
);

export const refunds = pgTable("refunds", {
  id: uuid("id").primaryKey().defaultRandom(),
  paymentId: uuid("payment_id").notNull().references(() => payments.id),
  amountPiasters: integer("amount_piasters").notNull(),
  reason: text("reason").notNull().default(""),
  actor: text("actor").notNull(),
  providerRef: text("provider_ref"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

// ---------------------------------------------------------------- polls
export const polls = pgTable("polls", {
  id: uuid("id").primaryKey().defaultRandom(),
  seasonId: uuid("season_id").references(() => seasons.id, { onDelete: "cascade" }),
  questionAr: text("question_ar").notNull(),
  questionEn: text("question_en").notNull(),
  active: boolean("active").notNull().default(true),
  ...ts,
});

export const pollOptions = pgTable("poll_options", {
  id: uuid("id").primaryKey().defaultRandom(),
  pollId: uuid("poll_id").notNull().references(() => polls.id, { onDelete: "cascade" }),
  itemId: uuid("item_id").references(() => menuItems.id),
  labelAr: text("label_ar").notNull(),
  labelEn: text("label_en").notNull(),
  sort: integer("sort").notNull().default(0),
});

export const pollVotes = pgTable(
  "poll_votes",
  {
    pollId: uuid("poll_id").notNull().references(() => polls.id, { onDelete: "cascade" }),
    /** sha-256 of a device id or phone; never the raw value. */
    voterKey: text("voter_key").notNull(),
    optionId: uuid("option_id").notNull().references(() => pollOptions.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.pollId, t.voterKey] })],
);

// ---------------------------------------------------------------- analytics + audit + rate limits
export const analyticsEvents = pgTable(
  "analytics_events",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    name: text("name").notNull(),
    path: text("path").notNull().default(""),
    sessionId: text("session_id").notNull().default(""),
    orderId: uuid("order_id"),
    utmSource: text("utm_source"),
    utmMedium: text("utm_medium"),
    utmCampaign: text("utm_campaign"),
    utmContent: text("utm_content"),
    props: jsonb("props").$type<Record<string, unknown>>().notNull().default({}),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("analytics_name_created_idx").on(t.name, t.createdAt)],
);

/** Append-only (app role has INSERT + SELECT only). */
export const auditLog = pgTable(
  "audit_log",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    actorUserId: uuid("actor_user_id"),
    actorEmail: text("actor_email").notNull().default(""),
    action: text("action").notNull(),
    entity: text("entity").notNull(),
    entityId: text("entity_id").notNull().default(""),
    before: jsonb("before"),
    after: jsonb("after"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("audit_created_idx").on(t.createdAt)],
);

export const rateLimits = pgTable("rate_limits", {
  key: text("key").primaryKey(),
  windowStart: timestamp("window_start", { withTimezone: true }).notNull(),
  count: integer("count").notNull().default(0),
});

export type OrderStatus = (typeof orderStatusEnum.enumValues)[number];
export type OrderChannel = (typeof orderChannelEnum.enumValues)[number];
export type StaffRole = (typeof staffRoleEnum.enumValues)[number];

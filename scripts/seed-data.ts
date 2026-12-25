/**
 * Seed data for Gossips (Obour City).
 *
 * TODO(gossips): every price below is a placeholder. Round, plausible numbers only so the
 * demo looks real. All are listed in docs/OPEN_ITEMS.md. Arabic names are drafts for review.
 * Item names come from the menu board in docs/brand-reference/05-reel-me-with-money.jpg.
 */
export const EGP = (pounds: number) => Math.round(pounds * 100);

export type SeedItem = {
  slug: string;
  en: string;
  ar: string;
  price: number; // EGP, placeholder
  descEn?: string;
  descAr?: string;
  photo?: string;
  drink?: boolean;
  signature?: boolean;
  seasonal?: boolean;
  tags?: string[];
  groups?: string[];
};

export const categories: { slug: string; en: string; ar: string; items: SeedItem[] }[] = [
  {
    slug: "iced-coffee",
    en: "Iced coffee",
    ar: "قهوة مثلجة",
    items: [
      { slug: "ice-americano", en: "Ice Americano", ar: "آيس أمريكانو", price: 70, photo: "/menu/ice-americano.webp", groups: ["size", "ice", "sweetness", "extra_shot"] },
      { slug: "ice-latte", en: "Ice Latte", ar: "آيس لاتيه", price: 85, photo: "/demo/iced-latte-poster.webp", descEn: "Layered milk & coffee. Never rushed.", descAr: "لبن وقهوة طبقات. على مهلك.", groups: ["size", "milk", "ice", "sweetness", "extra_shot"] },
      { slug: "ice-spanish", en: "Ice Spanish", ar: "آيس سبانش لاتيه", price: 95, photo: "/menu/ice-spanish.webp", groups: ["size", "milk", "ice", "sweetness", "extra_shot"] },
      { slug: "ice-salted-caramel", en: "Ice Salted Caramel", ar: "آيس سولتد كراميل", price: 95, photo: "/menu/ice-salted-caramel.webp", groups: ["size", "milk", "ice", "sweetness", "extra_shot"] },
      { slug: "ice-gossips-coffee", en: "Ice Gossips Coffee", ar: "آيس جوسيبس كوفي", price: 105, photo: "/menu/ice-gossips-coffee.webp", signature: true, descEn: "The house iced coffee. Ask nobody, just order it.", descAr: "قهوة البيت المثلجة. متسألش، اطلبها وخلاص.", groups: ["size", "milk", "ice", "sweetness", "extra_shot"] },
      { slug: "ice-pistachio-latte", en: "Ice Pistachio Latte", ar: "آيس بيستاشيو لاتيه", price: 110, photo: "/menu/ice-pistachio-latte.webp", groups: ["size", "milk", "ice", "sweetness", "extra_shot"] },
      { slug: "ice-white-mocha", en: "Ice White Mocha", ar: "آيس وايت موكا", price: 100, photo: "/menu/ice-white-mocha.webp", groups: ["size", "milk", "ice", "sweetness", "extra_shot"] },
      { slug: "red-velvet-coffee", en: "Red Velvet Coffee", ar: "ريد فيلفت كوفي", price: 105, photo: "/menu/red-velvet-coffee.webp", groups: ["size", "milk", "ice", "sweetness"] },
      { slug: "ice-matcha", en: "Ice Matcha", ar: "آيس ماتشا", price: 100, photo: "/menu/ice-matcha.webp", groups: ["size", "milk", "ice", "sweetness"] },
    ],
  },
  {
    slug: "hot-coffee",
    en: "Hot coffee",
    ar: "قهوة سخنة",
    // TODO(gossips): only Espresso and Americano are legible on the board; add the rest.
    items: [
      { slug: "espresso", en: "Espresso", ar: "إسبريسو", price: 45, photo: "/menu/espresso.webp", groups: ["extra_shot"] },
      { slug: "americano", en: "Americano", ar: "أمريكانو", price: 55, photo: "/menu/americano.webp", groups: ["size", "sweetness", "extra_shot"] },
    ],
  },
  {
    slug: "seasonal",
    en: "Winter drinks",
    ar: "مشروبات الشتا",
    items: [
      // TODO(gossips): confirm the name and price. The picture and the description come from the Christmas cup model.
      { slug: "christmas-hot-chocolate", en: "Christmas Hot Chocolate", ar: "هوت شوكليت الكريسماس", price: 120, seasonal: true, photo: "/cup/top.webp", descEn: "Hot chocolate under a full layer of chocolate shavings, with a ladyfinger to dip.", descAr: "هوت شوكليت تحت طبقة بشر شوكولاتة كاملة، ومعاها ليدي فينجر تغمّسها.", groups: ["size", "milk"] },
      { slug: "pumpkin-pie-latte", en: "Pumpkin Pie Latte", ar: "بامبكن باي لاتيه", price: 125, photo: "/menu/pumpkin-pie-latte.webp", descEn: "Spiced pumpkin, espresso, cold milk.", descAr: "قرع بالتوابل وإسبريسو ولبن ساقع.", groups: ["size", "milk", "ice", "sweetness", "extra_shot"] },
      { slug: "cinnamon-latte", en: "Cinnamon Latte", ar: "سينامون لاتيه", price: 115, photo: "/menu/cinnamon-latte.webp", descEn: "Cinnamon dust, slow pour.", descAr: "قرفة على الوش وصبّة هادية.", groups: ["size", "milk", "ice", "sweetness", "extra_shot"] },
      { slug: "midnight-matcha", en: "Midnight Matcha", ar: "ميدنايت ماتشا", price: 130, photo: "/menu/midnight-matcha.webp", descEn: "Blue matcha over a berry base.", descAr: "ماتشا زرقا على طبقة توت.", groups: ["size", "milk", "ice", "sweetness"] },
    ],
  },
  {
    slug: "fresh-juice",
    en: "Fresh juice",
    ar: "عصير فريش",
    items: [
      { slug: "mango", en: "Mango", ar: "مانجا", price: 70, photo: "/menu/mango.webp", groups: ["size", "ice", "sweetness"] },
      { slug: "guava", en: "Guava", ar: "جوافة", price: 60, photo: "/menu/guava.webp", groups: ["size", "ice", "sweetness"] },
      { slug: "strawberry", en: "Strawberry", ar: "فراولة", price: 65, photo: "/menu/strawberry.webp", groups: ["size", "ice", "sweetness"] },
      { slug: "orange", en: "Orange", ar: "برتقال", price: 60, photo: "/menu/orange.webp", groups: ["size", "ice", "sweetness"] },
    ],
  },
  {
    slug: "croissants",
    en: "Croissants",
    ar: "كرواسون",
    items: [
      { slug: "plain-croissant", en: "Plain Croissant", ar: "كرواسون سادة", price: 55, photo: "/menu/plain-croissant.webp", drink: false },
      { slug: "mix-cheese-croissant", en: "Mix Cheese Croissant", ar: "كرواسون ميكس جبن", price: 80, photo: "/menu/mix-cheese-croissant.webp", drink: false },
      { slug: "smoked-turkey-croissant", en: "Smoked Turkey Croissant", ar: "كرواسون تركي مدخن", price: 95, photo: "/menu/smoked-turkey-croissant.webp", drink: false },
      { slug: "kiri-pastrami-croissant", en: "Kiri Pastrami Croissant", ar: "كرواسون كيري بسطرمة", price: 95, photo: "/menu/kiri-pastrami-croissant.webp", drink: false },
      { slug: "labneh-croissant", en: "Labneh Croissant", ar: "كرواسون لبنة", price: 75, photo: "/menu/labneh-croissant.webp", drink: false },
      { slug: "nutella-croissant", en: "Nutella Croissant", ar: "كرواسون نوتيلا", price: 85, photo: "/menu/nutella-croissant.webp", drink: false },
      { slug: "pistachio-croissant", en: "Pistachio Croissant", ar: "كرواسون بيستاشيو", price: 95, photo: "/menu/pistachio-croissant.webp", drink: false },
    ],
  },
  {
    slug: "sweet-tooth",
    en: "Sweet tooth",
    ar: "للي بيحب الحلو",
    items: [
      { slug: "cookies-classic", en: "Cookies Classic", ar: "كوكيز كلاسيك", price: 60, photo: "/menu/cookies-classic.webp", drink: false },
      { slug: "red-velvet-cake", en: "Red Velvet Cake", ar: "كيكة ريد فيلفت", price: 95, photo: "/menu/red-velvet-cake.webp", drink: false },
      { slug: "tiramisu-cake", en: "Tiramisu Cake", ar: "كيكة تيراميسو", price: 100, photo: "/menu/tiramisu-cake.webp", drink: false },
      { slug: "triple-chocolate", en: "Triple Chocolate", ar: "تريبل شوكليت", price: 100, photo: "/menu/triple-chocolate.webp", drink: false },
    ],
  },
];

export const modifierGroups: {
  key: string;
  en: string;
  ar: string;
  min: number;
  max: number;
  options: { key: string; en: string; ar: string; delta?: number; def?: boolean }[];
}[] = [
  { key: "size", en: "Size", ar: "الحجم", min: 1, max: 1, options: [
    { key: "regular", en: "Regular", ar: "عادي", def: true },
    { key: "large", en: "Large", ar: "كبير", delta: 15 },
  ] },
  { key: "milk", en: "Milk", ar: "اللبن", min: 1, max: 1, options: [
    { key: "full", en: "Full cream", ar: "كامل الدسم", def: true },
    { key: "skimmed", en: "Skimmed", ar: "خالي الدسم" },
    { key: "oat", en: "Oat", ar: "شوفان", delta: 25 },
    { key: "almond", en: "Almond", ar: "لوز", delta: 25 },
  ] },
  { key: "ice", en: "Ice", ar: "التلج", min: 1, max: 1, options: [
    { key: "regular_ice", en: "Regular ice", ar: "تلج عادي", def: true },
    { key: "light_ice", en: "Light ice", ar: "تلج خفيف" },
    { key: "no_ice", en: "No ice", ar: "من غير تلج" },
  ] },
  { key: "sweetness", en: "Sweetness", ar: "السكر", min: 1, max: 1, options: [
    { key: "regular_sweet", en: "As it comes", ar: "زي ما هو", def: true },
    { key: "less_sweet", en: "Less sweet", ar: "سكر أقل" },
    { key: "no_sugar", en: "No sugar", ar: "من غير سكر" },
  ] },
  { key: "extra_shot", en: "Extra shot", ar: "شوت زيادة", min: 0, max: 1, options: [
    { key: "extra_shot", en: "Add a shot", ar: "زوّد شوت", delta: 20 },
  ] },
];

export const pairings: [string, string, string, string][] = [
  // [drink, suggestion, headline EN, headline AR]
  ["ice-latte", "pistachio-croissant", "Add a pistachio croissant?", "نزوّدلك كرواسون بيستاشيو؟"],
  ["ice-spanish", "cookies-classic", "Cookies with that?", "كوكيز جنبها؟"],
  ["pumpkin-pie-latte", "plain-croissant", "A warm plain croissant?", "كرواسون سادة سخن؟"],
  ["midnight-matcha", "red-velvet-cake", "Red velvet on the side?", "ريد فيلفت جنبها؟"],
  ["ice-gossips-coffee", "tiramisu-cake", "Tiramisu, obviously?", "تيراميسو، أكيد؟"],
  ["cinnamon-latte", "nutella-croissant", "Nutella croissant?", "كرواسون نوتيلا؟"],
  ["ice-pistachio-latte", "pistachio-croissant", "Double pistachio?", "بيستاشيو دبل؟"],
  ["ice-americano", "mix-cheese-croissant", "Something savoury?", "حاجة حادقة؟"],
];

/** The three pairs featured on the home page "Goes with" section. */
export const featuredPairs = ["ice-latte", "midnight-matcha", "ice-gossips-coffee"];

// TODO(gossips): confirm real delivery areas, fees and minimum order.
export const deliveryZones = [
  { en: "Obour City · Districts 1–4", ar: "العبور · الأحياء ١–٤", fee: 25, min: 150 },
  { en: "Obour City · Districts 5–9", ar: "العبور · الأحياء ٥–٩", fee: 30, min: 150 },
  { en: "Golf City", ar: "جولف سيتي", fee: 35, min: 200 },
];

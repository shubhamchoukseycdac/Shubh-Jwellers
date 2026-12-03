import type { Banner, Collection, GoldDay, GoldRates, HomeSection, JewelryType, Karat, Product, Section, Store } from "./types";

export const sampleGoldRates: GoldRates = {
  rates: { 24: 14290, 22: 13100, 20: 11910, 18: 10720 }, // ₹ / gram
  updated_at: new Date().toISOString(),
};

export const sampleSections: Section[] = [
  { slug: "women", name: "Women" },
  { slug: "men", name: "Men" },
];

export const sampleTypes: JewelryType[] = [
  { slug: "necklaces", name: "Necklaces", section_slug: "women" },
  { slug: "earrings", name: "Earrings", section_slug: "women" },
  { slug: "rings", name: "Rings", section_slug: "women" },
  { slug: "bangles", name: "Bangles", section_slug: "women" },
  { slug: "chains", name: "Chains", section_slug: "men" },
  { slug: "men-rings", name: "Rings", section_slug: "men" },
  { slug: "bracelets", name: "Bracelets", section_slug: "men" },
  { slug: "pendants", name: "Pendants", section_slug: "men" },
];

const p = (
  slug: string,
  name: string,
  section_slug: string,
  type_slug: string,
  karat: Product["karat"],
  weight_g: number,
  making_charge_pct: number,
  description: string,
  featured = false,
): Product => ({
  id: slug,
  slug,
  name,
  description,
  section_slug,
  type_slug,
  karat,
  weight_g,
  making_charge_pct,
  charges: [],
  images: [],
  featured,
  in_stock: true,
});

const withCharges = (prod: Product, charges: Product["charges"]): Product => ({ ...prod, charges });

export const sampleProducts: Product[] = [
  p("royal-temple-necklace", "Royal Temple Necklace", "women", "necklaces", 22, 20, 10,
    "A heritage temple-work necklace with hand-finished motifs, made for weddings and festive evenings.", true),
  p("lakshmi-choker", "Lakshmi Choker", "women", "necklaces", 22, 32.5, 12,
    "A close-fitting choker with a Lakshmi pendant and a fine beaded border.", true),
  p("dewdrop-jhumka", "Dewdrop Jhumka", "women", "earrings", 22, 9.8, 14,
    "Classic dome jhumkas with delicate dewdrop hangings and a secure screw back.", true),
  p("petal-stud-earrings", "Petal Stud Earrings", "women", "earrings", 18, 3.2, 16,
    "Everyday floral studs in light 18K gold. Easy to wear, easy to love."),
  p("solitaire-halo-ring", "Solitaire Halo Ring", "women", "rings", 18, 4.1, 18,
    "A slim band with a raised halo setting, designed for engagements and gifting.", true),
  p("vine-band-ring", "Vine Band Ring", "women", "rings", 20, 3.6, 13,
    "A stackable band with an engraved vine pattern. Pair it with plain bands."),
  p("kundan-bangle-pair", "Kundan Bangle Pair", "women", "bangles", 22, 38, 9,
    "A pair of bangles with kundan-style detailing and a smooth inner finish.", true),
  p("twist-kada-bangle", "Twist Kada Bangle", "women", "bangles", 20, 24.4, 10,
    "A twisted-rope bangle with a solid feel and a gentle shine."),
  p("rope-chain-22", "Classic Rope Chain", "men", "chains", 22, 18.6, 8,
    "A bold rope chain with a secure lobster clasp. A staple that goes with everything.", true),
  p("curb-link-chain", "Curb Link Chain", "men", "chains", 20, 15.2, 8,
    "Flat-lay curb links that sit smoothly on the neck. Light, strong, understated."),
  p("signet-ring-men", "Signet Ring", "men", "men-rings", 22, 11.5, 10,
    "A heavy signet with a polished face you can engrave with your initials.", true),
  p("band-ring-men", "Brushed Band Ring", "men", "men-rings", 18, 7.2, 12,
    "A matte brushed-finish band, simple and sturdy for daily wear."),
  p("bold-link-bracelet", "Bold Link Bracelet", "men", "bracelets", 22, 21.3, 9,
    "Chunky links with a hidden box clasp. Dressed up or down, it always works.", true),
  p("om-pendant", "Om Pendant", "men", "pendants", 22, 6.4, 11,
    "A finely cast Om pendant, meant to be worn close to the heart."),
  p("compass-pendant", "Compass Pendant", "men", "pendants", 18, 5.1, 13,
    "A compass-rose pendant with etched detail, a gift to mark a new journey."),
].map((x) =>
  x.slug === "solitaire-halo-ring"
    ? withCharges(x, [{ kind: "diamond", label: "Diamond work", note: "0.25 ct round solitaire, VS1 clarity, F colour", amount: 28000 }])
    : x.slug === "royal-temple-necklace"
      ? withCharges(x, [{ kind: "work", label: "Temple motif hand-work", note: "Hand-finished by our karigars", amount: 6000 }])
      : x,
);

// ───────────── Extra sample content for the new storefront sections ─────────────

sampleProducts.forEach((pr, i) => {
  pr.created_at = new Date(Date.now() - i * 86_400_000).toISOString(); // first = newest
});
const idOf = (slug: string) => slug; // sample products use their slug as id

export const sampleCollections: Collection[] = [
  { id: "earring-edit", slug: "earring-edit", name: "The Earring Edit", image_url: null,
    description: "Jhumkas, studs and drops for every mood, from temple classics to light daily pairs.",
    product_ids: ["dewdrop-jhumka", "petal-stud-earrings"].map(idOf) },
  { id: "bridal-gold", slug: "bridal-gold", name: "Bridal Gold", image_url: null,
    description: "Necklaces, chokers and bangles chosen for weddings and the festive season.",
    product_ids: ["royal-temple-necklace", "lakshmi-choker", "kundan-bangle-pair", "twist-kada-bangle"].map(idOf) },
  { id: "everyday-essentials", slug: "everyday-essentials", name: "Everyday Essentials", image_url: null,
    description: "Light pieces in 18K and 20K that go from the office to dinner.",
    product_ids: ["petal-stud-earrings", "vine-band-ring", "om-pendant", "compass-pendant"].map(idOf) },
];

export const sampleBanners: Banner[] = [
  { id: "b1", title: "A win-win gold exchange", subtitle: "Zero deduction on your old gold. Today's rate, written down in front of you.",
    cta_label: "Explore exchange", image_url: null, mobile_image_url: null, href: "/exchange", art: "necklaces" },
  { id: "b2", title: "The Earring Edit", subtitle: "Jhumkas and studs, newly arranged.",
    cta_label: "Shop earrings", image_url: null, mobile_image_url: null, href: "/collection/earring-edit", art: "earrings" },
  { id: "b3", title: "Bridal Gold", subtitle: "Necklaces, chokers and bangles for the big day.",
    cta_label: "View collection", image_url: null, mobile_image_url: null, href: "/collection/bridal-gold", art: "bangles" },
  { id: "b4", title: "Rings for every day", subtitle: "From 18K stackers to solitaire halos.",
    cta_label: "Shop rings", image_url: null, mobile_image_url: null, href: "/shop?section=women&type=rings", art: "rings" },
];

export const sampleSectionDefs: { id: string; slug: string; heading: string; subheading: string; kind: HomeSection["kind"]; slugs: string[] }[] = [
  { id: "trending", slug: "trending", heading: "Trending Now", subheading: "Jewelry pieces everyone’s eyeing right now.", kind: "products",
    slugs: ["royal-temple-necklace", "dewdrop-jhumka", "solitaire-halo-ring", "kundan-bangle-pair", "rope-chain-22", "signet-ring-men"] },
  { id: "shubh-swarn", slug: "shubh-swarn", heading: "Shubh Swarn", subheading: "A companion for every occasion", kind: "products",
    slugs: ["lakshmi-choker", "twist-kada-bangle", "bold-link-bracelet", "om-pendant", "vine-band-ring", "curb-link-chain"] },
  { id: "shubh-collections", slug: "shubh-collections", heading: "Shubh Collections", subheading: "Explore our newly launched collection", kind: "collections", slugs: [] },
  { id: "new-arrivals", slug: "new-arrivals", heading: "New Arrivals", subheading: "New Arrivals Dropping Daily, Monday through Friday. Explore the Latest Launches Now!", kind: "new", slugs: [] },
];

export const sampleStores: Store[] = [
  { id: "s1", city: "Jalgaon", name: "Shubh Jewellers, Jalgaon", address: "Main Road, Jalgaon, Maharashtra 425001", phone: "+91 00000 00000" },
  { id: "s2", city: "Burhanpur", name: "Shubh Jewellers, Burhanpur", address: "Main Market, Burhanpur, Madhya Pradesh 450331", phone: "+91 00000 00000" },
  { id: "s3", city: "Khandwa", name: "Shubh Jewellers, Khandwa", address: "Main Market, Khandwa, Madhya Pradesh 450001", phone: "+91 00000 00000" },
  { id: "s4", city: "Nashik", name: "Shubh Jewellers, Nashik", address: "Main Road, Nashik, Maharashtra 422001", phone: "+91 00000 00000" },
];

/** 366 days of believable gold rates ending today (deterministic, so the sample chart never jumps around). */
function makeHistory(): GoldDay[] {
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const out: GoldDay[] = [];
  const today = new Date();
  for (let n = 365; n >= 0; n--) {
    const d = new Date(today);
    d.setDate(today.getDate() - n);
    const p24 = n === 0 ? sampleGoldRates.rates[24]
      : 11200 + (365 - n) * 8.4 + 190 * Math.sin(n / 9) + (rnd() - 0.5) * 170;
    const rates = {} as Record<Karat, number>;
    for (const k of [24, 22, 20, 18] as Karat[])
      rates[k] = n === 0 ? sampleGoldRates.rates[k] : Math.round((p24 * k) / 24);
    out.push({ date: d.toLocaleDateString("en-CA"), rates });
  }
  return out;
}
export const sampleGoldHistory: GoldDay[] = makeHistory();
sampleGoldRates.prev = { 24: sampleGoldHistory.at(-2)!.rates[24], 22: sampleGoldHistory.at(-2)!.rates[22],
  20: sampleGoldHistory.at(-2)!.rates[20], 18: sampleGoldHistory.at(-2)!.rates[18] };

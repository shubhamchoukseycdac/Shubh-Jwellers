import type { GoldRates, JewelryType, Product, Section } from "./types";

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
  images: [],
  featured,
  in_stock: true,
});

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
];

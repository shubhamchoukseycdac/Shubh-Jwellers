export type Karat = 24 | 22 | 20 | 18;
export const KARATS: Karat[] = [24, 22, 20, 18];

export interface Section {
  slug: string; // "women" | "men" | ... admin can add more
  name: string;
  image_url?: string | null;
}

export interface JewelryType {
  slug: string; // "necklaces", "rings" ...
  name: string;
  section_slug: string;
  image_url?: string | null;
}

export type ChargeKind = "diamond" | "stone" | "work" | "other";

/** An optional extra cost on a product (diamond work, stones, special work), in rupees before GST. */
export interface ProductCharge {
  id?: string;
  kind: ChargeKind;
  label: string;
  note?: string;
  amount: number;
}

export interface Product {
  id: string;
  slug: string;
  name: string;
  description: string;
  section_slug: string;
  type_slug: string;
  karat: Karat;
  weight_g: number;
  making_charge_pct: number; // e.g. 10 = 10%
  charges: ProductCharge[]; // optional diamond / stone / work costs
  images: string[]; // empty => illustrated placeholder is used
  featured: boolean;
  in_stock: boolean;
  stock_qty?: number | null;
  created_at?: string;
}

export interface GoldRates {
  rates: Record<Karat, number>; // ₹ per gram
  prev?: Partial<Record<Karat, number>>; // the rate before the latest change
  updated_at: string; // ISO date
}

/** One day of rates, used by the history chart. */
export interface GoldDay {
  date: string; // YYYY-MM-DD
  rates: Record<Karat, number>;
}

export interface PriceBreakup {
  goldValue: number;
  makingCharge: number;
  extras: ProductCharge[]; // diamond, stones, extra work
  extrasTotal: number;
  subtotal: number; // gold + making + extras, the amount GST is charged on
  gst: number;
  total: number;
}

export interface Banner {
  id: string;
  title: string;
  subtitle: string;
  cta_label: string;
  image_url: string | null;
  mobile_image_url: string | null;
  href: string; // already resolved from link_type + link_value
  art?: string; // jewellery type used for the illustrated fallback when there is no image
}

export interface Collection {
  id: string;
  slug: string;
  name: string;
  description: string;
  image_url: string | null;
  product_ids: string[];
}

export type HomeSectionKind = "products" | "new" | "collections";

export interface HomeSection {
  id: string;
  slug: string;
  heading: string;
  subheading: string;
  kind: HomeSectionKind;
  products: Product[];
  collections: Collection[];
}

export interface Store {
  id: string;
  city: string;
  name: string;
  address: string;
  phone: string;
}

export interface TestimonialVideo {
  id: string;
  title: string;
  customer_name: string;
  video_url: string;
  poster_url: string | null;
}

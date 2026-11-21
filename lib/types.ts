export type Karat = 24 | 22 | 20 | 18;
export const KARATS: Karat[] = [24, 22, 20, 18];

export interface Section {
  slug: string; // "women" | "men" | ... admin can add more
  name: string;
}

export interface JewelryType {
  slug: string; // "necklaces", "rings" ...
  name: string;
  section_slug: string;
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
  images: string[]; // empty => illustrated placeholder is used
  featured: boolean;
  in_stock: boolean;
}

export interface GoldRates {
  rates: Record<Karat, number>; // ₹ per gram
  updated_at: string; // ISO date
}

export interface PriceBreakup {
  goldValue: number;
  makingCharge: number;
  subtotal: number;
  gst: number;
  total: number;
}

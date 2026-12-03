// Edit this file to change the brand text and the numbers shown on the gold exchange page.
export const BRAND = "Shubh";
export const BRAND_FULL = "Shubh Jewellers";
export const TAGLINE = "Gold jewellery, priced openly at today's gold rate.";

// Shown on /exchange. Replace with your real figures.
export const EXCHANGE_STATS = [
  { label: "Exchanges completed", value: 12480, suffix: "+" },
  { label: "Grams of old gold renewed", value: 86250, suffix: " g" },
  { label: "Happy families", value: 9300, suffix: "+" },
  { label: "Stores that accept exchange", value: 4, suffix: "" },
];

// ───────────── BIS Care app (shown on every product page) ─────────────
export const BIS_CARE = {
  play: "https://play.google.com/store/apps/details?id=com.bis.bisapp",
  ios: "https://apps.apple.com/in/app/bis-care-app/id6443724891",
  // Put the official BIS Care logo at public/brand/bis-care.png (download it from bis.gov.in/bis-apps).
  logo: "/brand/bis-care.png",
};

// ───────────── Returns (edit the wording to match your real policy) ─────────────
export const RETURN_DAYS = 7;
export const RETURN_POLICY = {
  summary: `Changed your mind? Return an eligible piece within ${RETURN_DAYS} days of delivery at any Shubh store.`,
  conditions: [
    `Return within ${RETURN_DAYS} days of the delivery date.`,
    "The piece must be unused, undamaged and in its original box with the hallmark tag, invoice and certificate.",
    "Return it in person at one of our Shubh stores. Choose the store when you start the return.",
    "We inspect the piece at the store. Once approved, the refund goes to your original payment method.",
    "Customised, engraved, resized and made-to-order pieces cannot be returned.",
    "Gold coins and bars are not returnable.",
  ],
  note: "Gold rates change daily, so the refund is the amount you paid on your invoice, after inspection.",
};

// WhatsApp number of customer care, digits only with country code, e.g. 919876543210 (optional)
export const WHATSAPP_CARE = process.env.NEXT_PUBLIC_WHATSAPP ?? "";

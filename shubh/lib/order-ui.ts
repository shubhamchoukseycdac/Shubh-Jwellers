export const STEPS = ["Placed", "Paid", "Shipped", "Delivered"] as const;

/** Which step of the progress bar an order has reached (-1 = stopped, e.g. failed or cancelled). */
export function stepOf(status: string): number {
  switch (status) {
    case "pending": return 0;
    case "paid": return 1;
    case "shipped": return 2;
    case "delivered": return 3;
    default: return -1;
  }
}

export function paymentLabel(status: string): { text: string; tone: "ok" | "warn" | "bad" } {
  if (["paid", "shipped", "delivered"].includes(status)) return { text: "Paid", tone: "ok" };
  if (status === "pending") return { text: "Payment pending", tone: "warn" };
  if (status === "failed") return { text: "Payment failed", tone: "bad" };
  return { text: "Not charged", tone: "bad" }; // cancelled
}

export function deliveryLabel(status: string): string {
  switch (status) {
    case "paid": return "Confirmed, being prepared";
    case "shipped": return "On the way";
    case "delivered": return "Delivered";
    case "cancelled": return "Cancelled";
    case "failed": return "Not placed";
    default: return "Waiting for payment";
  }
}

export const TONE = { ok: "bg-green-50 text-green-900", warn: "bg-amber-50 text-amber-900", bad: "bg-red-50 text-red-800" } as const;
export const fmtDate = (d: string) => new Date(d).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });

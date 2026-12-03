import assert from "node:assert/strict";
import { calculatePrice } from "./pricing.ts";

// Worked example from the project brief:
// 22K necklace, 20 g, 10% making, ₹13,100/g
const r = calculatePrice(20, 13100, 10);
assert.equal(r.goldValue, 262000);
assert.equal(r.makingCharge, 26200);
assert.equal(r.subtotal, 288200);
assert.equal(r.gst, 8646);
assert.equal(r.total, 296846);
console.log("pricing OK ->", r);

// A diamond ring: extras are charged GST too, and are listed separately.
const d = calculatePrice(4, 10720, 18, [{ kind: "diamond", label: "Diamond work", note: "0.25 ct", amount: 25000 }]);
assert.equal(d.goldValue, 42880);
assert.equal(d.makingCharge, 7718);
assert.equal(d.extrasTotal, 25000);
assert.equal(d.subtotal, 75598);
assert.equal(d.gst, 2268);
assert.equal(d.total, 77866);
// no extras behaves exactly as before
assert.equal(calculatePrice(20, 13100, 10).extrasTotal, 0);
console.log("extras OK ->", d.total);

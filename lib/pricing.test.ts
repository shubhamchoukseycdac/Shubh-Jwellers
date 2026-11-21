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

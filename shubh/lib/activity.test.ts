import assert from "node:assert/strict";
import { abandoned, productStats, topSearches, warmLeads } from "./activity.ts";

const now = Date.parse("2026-12-03T10:00:00Z");
const t = (h: number) => new Date(now - h * 3600_000).toISOString();
const ev = (user_id: string | null, kind: string, product_slug: string | null, h: number, query: string | null = null) => ({ user_id, kind, product_slug, query, created_at: t(h) });

const events = [
  ev("u1", "cart_add", "ring-a", 30), ev("u1", "cart_add", "ring-b", 29), ev("u1", "cart_remove", "ring-b", 28), ev("u1", "checkout_start", null, 27),
  ev("u2", "cart_add", "chain-x", 50), ev("u2", "view", "chain-x", 51),
  ev("u3", "view", "ring-a", 5), ev("u3", "view", "ring-a", 4), ev("u3", "view", "ring-a", 3),
  ev(null, "search", null, 2, "Gold Ring"), ev("u3", "search", null, 1, "gold ring"),
];
const orders = [{ user_id: "u2", status: "paid", created_at: t(40) }];

const ab = abandoned(events, orders, now);
assert.equal(ab.length, 1); // u2 bought after adding to cart, so only u1 is left
assert.deepEqual(ab.find((l) => l.user_id === "u1")?.slugs, ["ring-a"]); // ring-b was removed
assert.ok(ab.find((l) => l.user_id === "u1")?.reachedCheckout);
assert.equal(topSearches(events)[0].n, 2);        // case-insensitive
const ps = productStats(events, [{ user_id: "u9", product_slug: "ring-a" }]);
assert.equal(ps[0].slug, "ring-a");
assert.equal(ps[0].views, 3);
assert.equal(ps[0].saves, 1);
const warm = warmLeads(events, [{ user_id: "u9", product_slug: "chain-x" }], orders, new Set(["u1"]));
assert.deepEqual(warm.map((w) => w.user_id).sort(), ["u3", "u9"]);
console.log("activity OK");

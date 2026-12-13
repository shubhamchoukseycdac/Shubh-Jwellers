import assert from "node:assert/strict";
import { goldRateMessage } from "./rate-message.ts";

const before = { r24: 14334, r22: 13139, r20: 11946, r18: 10750 };
const first = (_n: number) => 0;

const up = goldRateMessage({ r24: 14380, r22: 13180, r20: 11980, r18: 10780 }, before, first);
assert.equal(up.title, "📈 Gold is having a moment");
assert.deepEqual(up.body.split("\n").slice(0, 4), [
  "22K · ₹13,180/g · ▲ ₹41", "24K · ₹14,380/g · ▲ ₹46", "20K · ₹11,980/g · ▲ ₹34", "18K · ₹10,780/g · ▲ ₹30",
]);

const down = goldRateMessage({ r24: 14290, r22: 13100, r20: 11910, r18: 10720 }, before, first);
assert.equal(down.title, "📉 Gold took a little dip");
assert.ok(down.body.startsWith("22K · ₹13,100/g · ▼ ₹39\n"));

const bigDrop = goldRateMessage({ r24: 14100, r22: 12900, r20: 11700, r18: 10550 }, before, first);
assert.equal(bigDrop.title, "🎊 Jackpot day! Gold price fell");

const flat = goldRateMessage(before, before, first);
assert.equal(flat.title, "😌 Gold is chilling today");
assert.ok(flat.body.includes("no change"));

const firstDay = goldRateMessage(before, null, first);
assert.equal(firstDay.title, "✨ Today's gold rate is here");
assert.ok(!firstDay.body.includes("▲") && !firstDay.body.includes("▼"));
assert.equal(up.tag, "gold-rate");
console.log("rate message OK\n" + down.title + "\n" + down.body);

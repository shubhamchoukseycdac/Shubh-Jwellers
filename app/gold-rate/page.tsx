import type { Metadata } from "next";
import GoldRateExplorer from "@/components/GoldRateExplorer";
import { getGoldHistory } from "@/lib/data";

export const metadata: Metadata = {
  title: "Gold rate today and history",
  description: "Daily gold rates for 24K, 22K, 20K and 18K with a 1 week, 1 month and 1 year chart.",
};
export const revalidate = 300;

export default async function GoldRatePage() {
  const history = await getGoldHistory();
  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <h1 className="font-serif text-4xl font-bold text-maroon sm:text-5xl">Gold rate</h1>
      <p className="mt-2 max-w-2xl text-muted">
        Every price in our shop follows this rate. Pick a purity to see how it has moved over a week, a month or a year.
      </p>
      <div className="mt-8"><GoldRateExplorer history={history} /></div>
    </div>
  );
}

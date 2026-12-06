import BrandLoader from "@/components/BrandLoader";

// Shown instantly while any page is fetched, so a tap never looks ignored.
export default function Loading() {
  return <BrandLoader label="Loading" size={72} />;
}

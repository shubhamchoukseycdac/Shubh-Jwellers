import Link from "next/link";
import { ChevronRight, Home } from "lucide-react";

export interface Crumb { label: string; href?: string }

/**
 * Wraps onto a second line on narrow screens instead of overflowing, keeps every link a comfortable
 * touch target, and shortens only the current page's long name.
 */
export default function Breadcrumbs({ items, className = "" }: { items: Crumb[]; className?: string }) {
  return (
    <nav aria-label="Breadcrumb" className={`mb-4 md:mb-6 ${className}`}>
      <ol className="flex flex-wrap items-center gap-x-1 gap-y-0.5 text-[13px] text-muted">
        <li className="flex items-center">
          <Link href="/" aria-label="Home" className="grid h-8 w-8 place-items-center rounded-full hover:bg-cream hover:text-maroon">
            <Home size={15} />
          </Link>
          <ChevronRight size={14} aria-hidden className="shrink-0 text-muted/60" />
        </li>
        {items.map((c, i) => {
          const last = i === items.length - 1;
          // the chevron trails each link, so a wrapped second line never starts with a stray arrow
          return (
            <li key={`${c.label}-${i}`} className="flex min-w-0 max-w-full items-center">
              {c.href && !last ? (
                <>
                  <Link href={c.href} className="rounded-full px-1.5 py-1.5 hover:bg-cream hover:text-maroon">{c.label}</Link>
                  <ChevronRight size={14} aria-hidden className="shrink-0 text-muted/60" />
                </>
              ) : (
                <span aria-current={last ? "page" : undefined} className="max-w-[78vw] truncate px-1.5 py-1.5 font-medium text-ink sm:max-w-md">{c.label}</span>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

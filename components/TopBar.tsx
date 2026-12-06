import Link from "next/link";
import { PROFILE } from "@/content/profile";

const NAV = [
  { href: "/#log", label: "Log" },
  { href: "/#cases", label: "Cases" },
  { href: "/#spec", label: "Spec" },
];

/** Sticky header, like the top of a logbook page: owner on the left, tabs on the right. */
export default function TopBar() {
  return (
    <header className="sticky top-0 z-40 border-b border-rule/80 bg-paper/85 backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-4 px-5 md:px-8">
        <Link
          href="/"
          className="flex items-center gap-2.5"
          aria-label={`${PROFILE.name}, home`}
        >
          <span className="grid size-8 place-items-center rounded-md border-2 border-ink text-[0.8rem] font-extrabold tracking-tight">
            AK
          </span>
          <span className="label hidden text-muted sm:inline">
            Logbook · Vol. 01
          </span>
        </Link>
        <nav aria-label="Primary" className="flex items-center gap-1 sm:gap-2">
          {NAV.map((n) => (
            <Link
              key={n.href}
              href={n.href}
              className="label rounded-md px-2.5 py-2 text-ink-2 transition-colors hover:bg-ink/5 hover:text-ink"
            >
              {n.label}
            </Link>
          ))}
          <Link
            href="/#contact"
            className="label ml-1 rounded-md bg-ink px-3 py-2 text-paper transition-colors hover:bg-signal"
          >
            Contact
          </Link>
        </nav>
      </div>
    </header>
  );
}

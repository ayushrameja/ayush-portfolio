import Link from "next/link";
import { CASES } from "@/content/cases";
import { CaseChart } from "@/components/Charts";
import { Reveal, SectionHead } from "@/components/ui";

/**
 * § 02. Case studies as index cards. The whole card is the link, and it looks like one: a solid
 * "Open the case" tab on every card, and on hover the card lifts off the page and the tab turns orange.
 */
export default function CaseCards() {
  return (
    <section
      id="cases"
      aria-labelledby="cases-title"
      className="scroll-mt-20 border-y border-rule bg-paper-2/70 px-5 py-24 md:px-8 md:py-32"
    >
      <div className="mx-auto max-w-6xl">
        <SectionHead
          n="02"
          kicker="Case studies"
          title="Signal, found in the noise."
          id="cases-title"
        >
          Four problems, each with its own page. The charts are recreated with
          sample data; the work is real.
        </SectionHead>

        <ul className="mt-14 grid gap-6 md:grid-cols-2">
          {CASES.map((c, i) => (
            <li key={c.slug}>
              <Reveal delay={(i % 2) * 0.08} className="h-full">
                <Link
                  href={`/cases/${c.slug}`}
                  className="group flex h-full flex-col rounded-lg border border-rule bg-paper p-6 shadow-[0_1px_0_rgba(21,23,28,.05)] transition-[transform,box-shadow,border-color] duration-300 hover:-translate-y-1 hover:-rotate-[0.4deg] hover:border-ink/40 hover:shadow-[0_22px_44px_-22px_rgba(21,23,28,.45)] md:p-7"
                >
                  <p className="label flex flex-wrap items-center gap-x-3 gap-y-1 text-muted">
                    <span className="text-signal">Case {c.n}</span>
                    <span aria-hidden className="h-px w-6 bg-rule" />
                    <span>{c.org}</span>
                    <span aria-hidden>·</span>
                    <span>{c.when}</span>
                  </p>
                  <div className="mt-5 rounded-md border border-rule/70 bg-paper-2/60 p-4">
                    <CaseChart kind={c.chart} compact />
                  </div>
                  <h3 className="mt-6 text-[1.65rem] font-extrabold leading-[1.05] tracking-tight md:text-3xl">
                    {c.title}
                  </h3>
                  <p className="mt-2 text-ink-2">{c.line}</p>
                  <div className="mt-auto flex items-end justify-between gap-4 pt-7">
                    <p className="flex flex-col">
                      <span className="text-2xl font-extrabold tabular-nums tracking-tight">
                        {c.headline.value}
                      </span>
                      <span className="label text-muted">
                        {c.headline.label}
                      </span>
                    </p>
                    <span className="label inline-flex shrink-0 items-center gap-2 rounded-md bg-ink px-3.5 py-2.5 text-paper transition-colors duration-300 group-hover:bg-signal">
                      Open the case
                      <span
                        aria-hidden
                        className="inline-block transition-transform duration-300 group-hover:translate-x-1"
                      >
                        →
                      </span>
                    </span>
                  </div>
                </Link>
              </Reveal>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

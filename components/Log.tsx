import { ENTRIES } from "@/content/profile";
import { Reveal, SectionHead, Stamp } from "@/components/ui";

/** § 01. Experience and study as logbook entries: newest first, each with its dates and a status stamp. */
export default function Log() {
  return (
    <section
      id="log"
      aria-labelledby="log-title"
      className="scroll-mt-20 px-5 py-24 md:px-8 md:py-32"
    >
      <div className="mx-auto max-w-6xl">
        <SectionHead
          n="01"
          kicker="Log entries"
          title="The log, read back."
          id="log-title"
        >
          Newest first: data science at Sanofi, quality on a factory floor, a
          master&apos;s at Windsor, and software engineering at Cognizant.
        </SectionHead>

        <ol className="mt-14 space-y-6">
          {ENTRIES.map((e, i) => (
            <li key={e.n}>
              <Reveal delay={i * 0.05}>
                <article className="grid gap-4 md:grid-cols-[11rem_1fr] md:gap-8">
                  {/* left margin: entry number and dates */}
                  <div className="label flex flex-row flex-wrap items-center gap-x-3 gap-y-1 pt-1 text-muted md:flex-col md:items-start md:gap-1.5">
                    <span className="text-signal">Entry {e.n}</span>
                    <span className="tabular-nums text-ink">
                      {e.from} → {e.to}
                    </span>
                    <span>{e.location}</span>
                  </div>

                  {/* the page itself, with a red margin line like a ruled notebook */}
                  <div className="relative rounded-md border border-rule bg-paper/90 py-6 pl-7 pr-6 shadow-[0_1px_0_rgba(21,23,28,.04)] md:pl-9">
                    <span
                      aria-hidden
                      className="absolute inset-y-0 left-3.5 w-px bg-signal/50 md:left-5"
                    />
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <h3 className="text-2xl font-extrabold tracking-tight md:text-[1.75rem]">
                          {e.title}
                        </h3>
                        <p className="mt-0.5 text-lg text-ink-2">{e.org}</p>
                      </div>
                      {e.status === "active" ? (
                        <Stamp>Active</Stamp>
                      ) : (
                        <Stamp tone="ink">Closed</Stamp>
                      )}
                    </div>
                    <ul className="mt-4 space-y-2.5 text-[0.98rem] leading-relaxed text-ink-2">
                      {e.points.map((p) => (
                        <li key={p} className="flex gap-3">
                          <span
                            aria-hidden
                            className="mt-[0.6em] size-1.5 shrink-0 rotate-45 bg-ink/70"
                          />
                          <span>{p}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </article>
              </Reveal>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

import { CERTS, EDUCATION, LANGUAGES, SPEC } from "@/content/profile";
import { Reveal, SectionHead } from "@/components/ui";

/** § 03. The spec sheet: skills as a two-column table, certifications as stamps, then education. */
export default function Spec() {
  return (
    <section
      id="spec"
      aria-labelledby="spec-title"
      className="scroll-mt-20 px-5 py-24 md:px-8 md:py-32"
    >
      <div className="mx-auto max-w-6xl">
        <SectionHead
          n="03"
          kicker="Spec sheet"
          title="What he works with."
          id="spec-title"
        />

        <Reveal className="mt-12">
          <dl className="overflow-hidden rounded-lg border border-ink/80 bg-paper">
            <div className="label hidden grid-cols-[14rem_1fr] border-b border-ink/80 bg-ink text-paper md:grid">
              <span className="px-5 py-2.5">Field</span>
              <span className="border-l border-paper/20 px-5 py-2.5">
                Value
              </span>
            </div>
            {SPEC.map((row, i) => (
              <div
                key={row.area}
                className={`grid gap-2 px-5 py-4 md:grid-cols-[14rem_1fr] md:gap-0 md:p-0 ${i ? "border-t border-rule" : ""}`}
              >
                <dt className="label flex items-center text-ink md:px-5 md:py-4">
                  {row.area}
                </dt>
                <dd className="flex flex-wrap gap-1.5 md:border-l md:border-rule md:px-5 md:py-4">
                  {row.items.map((s) => (
                    <span
                      key={s}
                      className="rounded-[4px] border border-ink/15 bg-paper-2/70 px-2.5 py-1 text-[0.95rem]"
                    >
                      {s}
                    </span>
                  ))}
                </dd>
              </div>
            ))}
          </dl>
        </Reveal>

        <div className="mt-14 grid gap-12 md:grid-cols-[1.1fr_1fr]">
          <Reveal>
            <h3 className="label text-signal">Certifications</h3>
            <ul className="mt-5 flex flex-wrap gap-5">
              {CERTS.map((c, i) => (
                <li key={c.name}>
                  {/* a round certification stamp */}
                  <div
                    className="grid size-40 place-items-center rounded-full border-[3px] border-sky p-1.5 text-sky"
                    style={{ transform: `rotate(${i ? 5 : -6}deg)` }}
                  >
                    <div className="grid size-full place-items-center rounded-full border border-sky/60 px-4 text-center">
                      <div>
                        <p className="label text-[0.66rem]">
                          {c.issuer} Certified
                        </p>
                        <p className="mt-1 text-[0.95rem] font-extrabold leading-tight">
                          {c.name.replace("Certified ", "")}
                        </p>
                        <p className="label mt-1 text-[0.62rem] opacity-80">
                          {c.level}
                        </p>
                      </div>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </Reveal>
          <Reveal delay={0.08}>
            <h3 className="label text-signal">Education</h3>
            <ul className="mt-5 divide-y divide-rule border-y border-rule">
              {EDUCATION.map((e) => (
                <li key={e.degree} className="py-4">
                  <p className="text-lg font-bold">{e.degree}</p>
                  <p className="label mt-1 text-muted">
                    {e.school ? `${e.school} · ` : ""}
                    {e.years}
                  </p>
                </li>
              ))}
            </ul>
            <h3 className="label mt-10 text-signal">Languages</h3>
            <p className="mt-3 text-ink-2">{LANGUAGES.join(" · ")}</p>
          </Reveal>
        </div>
      </div>
    </section>
  );
}

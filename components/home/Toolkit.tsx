import { CERTS, EDUCATION, LANGUAGES, SPEC } from "@/content/profile";
import { Reveal, Rise, Stage } from "@/components/motion";

const two = (n: number) => String(n).padStart(2, "0");
const HEAD = "label flex items-baseline justify-between border-b border-ink/25 pb-3 text-ink-2";

/**
 * Stage four, features. Built to be scanned: one row per area, the area and a count on the left,
 * its items on the right as plain words with a data point in front of each. Then certifications,
 * education and languages as three short tables. No chips, no panels: type and rules.
 */
export default function Toolkit() {
  return (
    <section id="toolkit" data-stage="features" aria-labelledby="toolkit-title" className="px-[var(--pad)] pb-[14vh] pt-[8vh]">
      <div className="mx-auto max-w-7xl">
        <Stage n="04">Features</Stage>
        <h2 id="toolkit-title" className="title mt-7">
          <Rise text="The feature" />
          <br />
          <Rise text="set" className="accent-serif text-accent" delay={0.15} />
        </h2>

        <dl className="mt-14 border-t border-ink/25 md:mt-20">
          {SPEC.map((g, i) => (
            <Reveal
              key={g.area}
              delay={(i % 3) * 0.05}
              className="grid gap-x-10 gap-y-4 border-b border-ink/15 py-6 md:grid-cols-[17rem_minmax(0,1fr)] md:items-baseline md:py-7"
            >
              <dt className="flex items-baseline gap-3">
                <span className="font-display text-[1.35rem] font-semibold leading-tight tracking-[-0.03em] md:text-[1.5rem]">{g.area}</span>
                <span className="label tabular-nums text-muted">{two(g.items.length)}</span>
              </dt>
              <dd>
                <ul className="flex flex-wrap gap-x-7 gap-y-2.5 text-[1.05rem] text-ink md:text-[1.12rem]">
                  {g.items.map((s) => (
                    <li key={s} className="flex items-center gap-2.5">
                      <span aria-hidden className="pt text-accent" />
                      {s}
                    </li>
                  ))}
                </ul>
              </dd>
            </Reveal>
          ))}
        </dl>

        <div className="mt-[10vh] grid gap-x-12 gap-y-14 lg:grid-cols-[1.25fr_1.25fr_0.8fr]">
          <Reveal>
            <h3 className={HEAD}>
              Certifications <span className="tabular-nums">{two(CERTS.length)}</span>
            </h3>
            <ul>
              {CERTS.map((c) => (
                <li key={c.name} className="border-b border-ink/15 py-5">
                  <p className="font-display text-[1.3rem] font-semibold leading-snug tracking-[-0.03em]">
                    {c.issuer} {c.name}
                  </p>
                  <p className="label mt-2 text-ink-2">{c.level}</p>
                </li>
              ))}
            </ul>
          </Reveal>
          <Reveal delay={0.08}>
            <h3 className={HEAD}>
              Education <span className="tabular-nums">{two(EDUCATION.length)}</span>
            </h3>
            <ul>
              {EDUCATION.map((e) => (
                <li key={e.degree} className="border-b border-ink/15 py-5">
                  <p className="font-display text-[1.3rem] font-semibold leading-snug tracking-[-0.03em]">{e.degree}</p>
                  <p className="label mt-2 text-ink-2">
                    {e.school ? `${e.school} · ` : ""}
                    {e.years}
                  </p>
                </li>
              ))}
            </ul>
          </Reveal>
          <Reveal delay={0.16}>
            <h3 className={HEAD}>
              Languages <span className="tabular-nums">{two(LANGUAGES.length)}</span>
            </h3>
            <ul>
              {LANGUAGES.map((l) => {
                const [name, level] = l.split(/\s*\(|\)/);
                return (
                  <li key={l} className="border-b border-ink/15 py-5">
                    <p className="font-display text-[1.3rem] font-semibold leading-snug tracking-[-0.03em]">{name}</p>
                    {level && <p className="label mt-2 text-ink-2">{level}</p>}
                  </li>
                );
              })}
            </ul>
          </Reveal>
        </div>
      </div>
    </section>
  );
}

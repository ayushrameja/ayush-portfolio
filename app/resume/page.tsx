import type { Metadata } from "next";
import Link from "next/link";
import { CERTS, EDUCATION, ENTRIES, LANGUAGES, PROFILE, SPEC, STATS } from "@/content/profile";
import Footer from "@/components/Footer";
import Logo from "@/components/Logo";
import PrintButton from "@/components/PrintButton";

export const metadata: Metadata = {
  title: "Résumé",
  description: `${PROFILE.name}, ${PROFILE.role} in ${PROFILE.location}: experience, skills, certifications and education.`,
  alternates: { canonical: "/resume" },
};

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
/** "2024-04" → "Apr 2024"; anything else ("Present") stays as it is */
const month = (v: string) => {
  const [y, m] = v.split("-");
  return m ? `${MONTHS[Number(m) - 1]} ${y}` : v;
};

// Jobs only: the degree in the career log is listed under Education here
const JOBS = ENTRIES.filter((e) => !EDUCATION.some((ed) => ed.school === e.org));

const H2 = "label mb-5 border-b border-ink/25 pb-3 text-ink";

/**
 * The résumé as a page: everything on it comes from content/profile.ts, the same source as the rest
 * of the site, so the two never disagree. No phone number. Prints cleanly ("Save as PDF").
 */
export default function ResumePage() {
  return (
    <div className="day resume min-h-dvh">
      <header className="no-print flex items-center justify-between gap-6 px-[var(--pad)] pt-[clamp(16px,2.4vw,30px)]">
        <Link href="/" aria-label={`${PROFILE.name}, home`} className="text-[clamp(1.3rem,1.7vw,1.55rem)]">
          <Logo mark />
        </Link>
        <Link href="/" className="label group flex items-center gap-2.5 text-ink">
          <span aria-hidden className="transition-transform duration-300 group-hover:-translate-x-1 motion-reduce:transform-none">←</span>
          <span className="draw">Back to the site</span>
        </Link>
      </header>

      <main className="px-[var(--pad)] pb-[10vh] pt-[10vh] md:pt-[13vh]">
        <article className="resume-sheet mx-auto max-w-5xl">
          <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-6">
            <div>
              <p className="label text-ink-2">Résumé</p>
              <h1 className="title mt-4 !text-[clamp(2.6rem,7vw,5.6rem)]">
                {PROFILE.name}
                <span className="sr-only">, </span>
              </h1>
              <p className="accent-serif mt-3 text-[clamp(1.5rem,2.6vw,2.1rem)] leading-none text-accent">
                {PROFILE.role}, {PROFILE.credential}
              </p>
            </div>
            <PrintButton className="no-print" />
          </div>

          {/* how to reach him: email and LinkedIn only */}
          <ul className="label mt-8 flex flex-wrap gap-x-7 gap-y-2 text-ink-2">
            <li>{PROFILE.location}</li>
            <li>
              <a href={`mailto:${PROFILE.email}`} className="draw text-ink">
                {PROFILE.email}
              </a>
            </li>
            <li>
              <a href={PROFILE.linkedin} className="draw text-ink" target="_blank" rel="noreferrer">
                LinkedIn
              </a>
            </li>
          </ul>

          <p className="mt-10 max-w-3xl text-[1.15rem] leading-[1.6] text-ink-2">
            {PROFILE.line} {PROFILE.now}
          </p>

          <dl className="resume-stats mt-10 grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-ink/15 bg-ink/15 md:grid-cols-4">
            {STATS.map((s) => (
              <div key={s.label} className="flex flex-col-reverse gap-2 bg-paper p-5">
                <dt className="label text-ink-2">{s.label}</dt>
                <dd className="font-display text-[clamp(1.7rem,3vw,2.3rem)] font-semibold leading-none tracking-[-0.045em] tabular-nums">
                  {s.value}
                </dd>
              </div>
            ))}
          </dl>

          <section className="mt-16" aria-labelledby="r-exp">
            <h2 id="r-exp" className={H2}>
              Experience
            </h2>
            <ol className="flex flex-col gap-10">
              {JOBS.map((e) => (
                <li key={e.n} className="resume-entry grid gap-x-10 gap-y-3 md:grid-cols-[12rem_1fr]">
                  <p className="label pt-1.5 text-ink-2">
                    {month(e.from)} – {month(e.to)}
                    <br />
                    {e.location}
                  </p>
                  <div>
                    <h3 className="font-display text-[1.35rem] font-semibold leading-tight tracking-[-0.025em]">
                      {e.title} <span className="font-normal text-ink-2">· {e.org}</span>
                    </h3>
                    <ul className="mt-3 flex flex-col gap-2 text-[1rem] leading-[1.6] text-ink-2">
                      {e.points.map((p) => (
                        <li key={p} className="flex gap-3">
                          <span aria-hidden className="pt mt-[0.7em] shrink-0 text-accent" />
                          <span>{p}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </li>
              ))}
            </ol>
          </section>

          <section className="mt-16" aria-labelledby="r-skills">
            <h2 id="r-skills" className={H2}>
              Skills
            </h2>
            <dl className="grid gap-x-10 gap-y-4 md:grid-cols-[12rem_1fr]">
              {SPEC.map((s) => (
                <div key={s.area} className="contents">
                  <dt className="font-display font-semibold tracking-[-0.015em]">{s.area}</dt>
                  <dd className="text-ink-2">{s.items.join(" · ")}</dd>
                </div>
              ))}
            </dl>
          </section>

          <div className="mt-16 grid gap-14 md:grid-cols-3">
            <section aria-labelledby="r-edu">
              <h2 id="r-edu" className={H2}>
                Education
              </h2>
              <ul className="flex flex-col gap-5">
                {EDUCATION.map((ed) => (
                  <li key={ed.degree}>
                    <p className="font-display font-semibold leading-snug tracking-[-0.015em]">{ed.degree}</p>
                    <p className="mt-1 text-ink-2">{[ed.school, ed.years].filter(Boolean).join(" · ")}</p>
                  </li>
                ))}
              </ul>
            </section>
            <section aria-labelledby="r-certs">
              <h2 id="r-certs" className={H2}>
                Certifications
              </h2>
              <ul className="flex flex-col gap-5">
                {CERTS.map((c) => (
                  <li key={c.name}>
                    <p className="font-display font-semibold leading-snug tracking-[-0.015em]">
                      {c.issuer} {c.name}
                    </p>
                    <p className="mt-1 text-ink-2">{c.level}</p>
                  </li>
                ))}
              </ul>
            </section>
            <section aria-labelledby="r-lang">
              <h2 id="r-lang" className={H2}>
                Languages
              </h2>
              <ul className="flex flex-col gap-2 text-ink-2">
                {LANGUAGES.map((l) => (
                  <li key={l}>{l}</li>
                ))}
              </ul>
            </section>
          </div>
        </article>
      </main>

      <div className="no-print">
        <Footer year={new Date().getFullYear()} />
      </div>
    </div>
  );
}

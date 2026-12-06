import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CASES } from "@/content/cases";
import { PROFILE } from "@/content/profile";
import { CaseChart } from "@/components/Charts";
import Footer from "@/components/Footer";
import Logo from "@/components/Logo";
import { Reveal, Rise, Stage } from "@/components/motion";

type Props = { params: Promise<{ slug: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return CASES.map((c) => ({ slug: c.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const c = CASES.find((x) => x.slug === slug);
  if (!c) return {};
  return {
    title: c.title,
    description: c.line,
    alternates: { canonical: `/cases/${c.slug}` },
  };
}

const SIDE = "label pt-2 text-ink";

/** One case, read like the page it came from: noise (the problem) → method → figure → signal. */
export default async function CasePage({ params }: Props) {
  const { slug } = await params;
  const i = CASES.findIndex((c) => c.slug === slug);
  if (i < 0) notFound();
  const c = CASES[i];
  const next = CASES[(i + 1) % CASES.length];
  const total = String(CASES.length).padStart(2, "0");

  return (
    <div className="day min-h-dvh">
      <header className="flex items-center justify-between gap-6 px-[var(--pad)] pt-[clamp(16px,2.4vw,30px)]">
        <Link href="/" aria-label={`${PROFILE.name}, home`} className="text-[clamp(1.3rem,1.7vw,1.55rem)]">
          <Logo mark />
        </Link>
        <Link href="/#work" className="label group flex items-center gap-2.5 text-ink">
          <span aria-hidden className="transition-transform duration-300 group-hover:-translate-x-1 motion-reduce:transform-none">←</span>
          <span className="draw">All work</span>
        </Link>
      </header>

      <main className="px-[var(--pad)] pb-[10vh] pt-[12vh] md:pt-[16vh]">
        <article className="mx-auto max-w-6xl">
          <Stage n={c.n}>
            Case {c.n} of {total} · {c.org} · {c.when}
          </Stage>
          <h1 className="title mt-7 !text-[clamp(2.4rem,7vw,6.2rem)]">
            <Rise text={c.title} />
          </h1>
          <Reveal as="p" delay={0.15} className="accent-serif mt-6 max-w-3xl text-[clamp(1.4rem,2.6vw,2.2rem)] leading-[1.2] text-accent">
            {c.line}
          </Reveal>

          <dl className="mt-12 grid gap-x-12 gap-y-7 border-y border-ink/25 py-7 md:grid-cols-[auto_1fr] md:items-end">
            <div className="flex flex-col-reverse gap-2">
              <dt className="label text-ink-2">{c.headline.label}</dt>
              <dd className="font-display text-[clamp(2.6rem,6vw,4.6rem)] font-semibold leading-none tracking-[-0.05em] tabular-nums">
                {c.headline.value}
              </dd>
            </div>
            <div className="flex flex-col-reverse gap-3">
              <dt className="label text-ink-2">Stack</dt>
              <dd>
                <ul className="flex flex-wrap gap-x-6 gap-y-2 text-[1.08rem]">
                  {c.stack.map((s) => (
                    <li key={s} className="flex items-center gap-2.5">
                      <span aria-hidden className="pt text-accent" />
                      {s}
                    </li>
                  ))}
                </ul>
              </dd>
            </div>
          </dl>

          <section className="mt-[10vh] grid gap-x-12 gap-y-5 md:grid-cols-[12rem_minmax(0,1fr)] md:gap-y-[8vh]">
            <h2 className={SIDE}>01 · The noise</h2>
            <Reveal as="p" className="max-w-3xl font-display text-[clamp(1.3rem,2.3vw,1.9rem)] font-normal leading-[1.35] tracking-[-0.02em]">
              {c.context}
            </Reveal>

            <h2 className={`${SIDE} max-md:mt-8`}>02 · The method</h2>
            <ol className="max-w-3xl border-t border-ink/25">
              {c.did.map((d, k) => (
                <Reveal as="li" key={d} delay={k * 0.05} className="flex gap-6 border-b border-ink/15 py-5 text-lg leading-relaxed text-ink-2">
                  <span className="label pt-[0.5em] tabular-nums text-ink">{String(k + 1).padStart(2, "0")}</span>
                  <span>{d}</span>
                </Reveal>
              ))}
            </ol>
          </section>

          {/* the figure: no frame, only a rule above and below */}
          <figure className="mt-[10vh] border-y border-ink/25 py-8 md:py-10">
            <figcaption className="mb-8 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2">
              <span className="font-display text-xl font-semibold tracking-[-0.03em] md:text-2xl">{c.chartTitle}</span>
              <span className="label text-signal">Illustrative · sample data</span>
            </figcaption>
            <CaseChart kind={c.chart} />
            <p className="label mt-6 text-ink-2">{c.chartNote}</p>
          </figure>

          <section className="mt-[10vh] grid gap-x-12 gap-y-5 md:grid-cols-[12rem_minmax(0,1fr)]">
            <h2 className={SIDE}>03 · The signal</h2>
            <Reveal as="p" className="max-w-4xl font-display text-[clamp(1.7rem,3.8vw,3.2rem)] font-semibold leading-[1.1] tracking-[-0.04em] text-balance">
              {c.enabled}
            </Reveal>
          </section>

          <Link href={`/cases/${next.slug}`} className="group relative mt-[14vh] flex items-end justify-between gap-6 border-t border-ink/30 pb-2 pt-7">
            <span
              aria-hidden
              className="pointer-events-none absolute inset-x-0 -top-px h-[2px] origin-left scale-x-0 bg-ink transition-transform duration-700 ease-[cubic-bezier(.16,1,.3,1)] group-hover:scale-x-100 group-focus-visible:scale-x-100 motion-reduce:transition-none"
            />
            <span>
              <span className="label text-ink-2">
                Next case · {next.n} of {total}
              </span>
              <span className="mt-3 block font-display text-[clamp(1.8rem,5vw,4.2rem)] font-semibold leading-[1.02] tracking-[-0.045em] text-balance">
                {next.title}
              </span>
            </span>
            <span
              aria-hidden
              className="mb-1 grid size-12 shrink-0 place-items-center rounded-full border border-ink/50 text-lg transition-colors duration-500 group-hover:bg-ink group-hover:text-paper group-focus-visible:bg-ink group-focus-visible:text-paper md:size-16 md:text-2xl"
            >
              →
            </span>
          </Link>
        </article>
      </main>
      <Footer year={new Date().getFullYear()} />
    </div>
  );
}

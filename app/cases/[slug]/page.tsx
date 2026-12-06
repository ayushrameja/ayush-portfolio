import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CASES } from "@/content/cases";
import TopBar from "@/components/TopBar";
import { CaseChart } from "@/components/Charts";
import { Footer } from "@/components/Closing";

type Props = { params: Promise<{ slug: string }> };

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

/** One case study: context, what he did, a recreated chart (sample data), what it enabled. */
export default async function CasePage({ params }: Props) {
  const { slug } = await params;
  const i = CASES.findIndex((c) => c.slug === slug);
  if (i < 0) notFound();
  const c = CASES[i];
  const next = CASES[(i + 1) % CASES.length];

  return (
    <>
      <TopBar />
      <main className="px-5 pb-24 pt-10 md:px-8 md:pt-14">
        <article className="mx-auto max-w-4xl">
          <Link
            href="/#cases"
            className="label inline-flex items-center gap-2 text-muted transition-colors hover:text-signal"
          >
            <span aria-hidden>←</span> Back to the cases
          </Link>

          <p className="label mt-10 flex flex-wrap items-center gap-x-3 gap-y-1 text-muted">
            <span className="text-signal">
              Case {c.n} of {String(CASES.length).padStart(2, "0")}
            </span>
            <span aria-hidden className="h-px w-6 bg-rule" />
            <span>{c.org}</span>
            <span aria-hidden>·</span>
            <span>{c.when}</span>
          </p>
          <h1 className="mt-4 text-[clamp(2.4rem,6.5vw,4.8rem)] font-black leading-[0.95] tracking-[-0.04em]">
            {c.title}
          </h1>
          <p className="mt-5 max-w-2xl text-xl leading-relaxed text-ink-2">
            {c.line}
          </p>

          <dl className="mt-8 flex flex-wrap gap-x-10 gap-y-4 border-y border-rule py-5">
            <div className="flex flex-col-reverse">
              <dt className="label text-muted">{c.headline.label}</dt>
              <dd className="text-3xl font-extrabold tabular-nums tracking-tight">
                {c.headline.value}
              </dd>
            </div>
            <div className="flex flex-col-reverse">
              <dt className="label text-muted">Stack</dt>
              <dd className="flex flex-wrap gap-1.5 pb-1">
                {c.stack.map((s) => (
                  <span
                    key={s}
                    className="rounded-[4px] border border-ink/15 bg-paper-2/70 px-2 py-0.5 text-sm"
                  >
                    {s}
                  </span>
                ))}
              </dd>
            </div>
          </dl>

          <section className="mt-12 grid gap-10 md:grid-cols-[11rem_1fr]">
            <h2 className="label pt-1.5 text-signal">The problem</h2>
            <p className="text-lg leading-relaxed text-ink-2">{c.context}</p>

            <h2 className="label pt-1.5 text-signal">What he did</h2>
            <ul className="space-y-3 text-lg leading-relaxed text-ink-2">
              {c.did.map((d) => (
                <li key={d} className="flex gap-3">
                  <span
                    aria-hidden
                    className="mt-[0.65em] size-1.5 shrink-0 rotate-45 bg-ink/70"
                  />
                  {d}
                </li>
              ))}
            </ul>
          </section>

          <figure className="mt-14 rounded-lg border border-rule bg-paper p-5 shadow-[0_1px_0_rgba(21,23,28,.05)] md:p-8">
            <figcaption className="mb-6 flex flex-wrap items-start justify-between gap-3">
              <span className="text-lg font-bold">{c.chartTitle}</span>
              <span className="label rounded-[3px] border border-ink/25 px-2 py-1 text-muted">
                Illustrative · sample data
              </span>
            </figcaption>
            <CaseChart kind={c.chart} />
            <p className="label mt-5 text-muted">{c.chartNote}</p>
          </figure>

          <section className="mt-14 grid gap-10 md:grid-cols-[11rem_1fr]">
            <h2 className="label pt-1.5 text-signal">What it enabled</h2>
            <p className="text-2xl font-bold leading-snug tracking-tight">
              {c.enabled}
            </p>
          </section>

          <Link
            href={`/cases/${next.slug}`}
            className="group mt-20 flex items-center justify-between gap-6 rounded-lg border border-rule bg-paper-2/70 p-6 transition-[transform,border-color] hover:-translate-y-0.5 hover:border-ink/40 md:p-8"
          >
            <span>
              <span className="label text-muted">Next case · {next.n}</span>
              <span className="mt-1 block text-2xl font-extrabold tracking-tight md:text-3xl">
                {next.title}
              </span>
            </span>
            <span
              aria-hidden
              className="text-3xl transition-transform group-hover:translate-x-1.5"
            >
              →
            </span>
          </Link>
        </article>
      </main>
      <Footer />
    </>
  );
}

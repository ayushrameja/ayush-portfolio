import { PROFILE } from "@/content/profile";
import { Reveal, SectionHead, TapedPhoto } from "@/components/ui";

/** An off-duty entry, then the contact page, then the footer. */
export function FieldTrip() {
  return (
    <section aria-labelledby="trip-title" className="px-5 pb-8 pt-4 md:px-8">
      <div className="mx-auto grid max-w-6xl items-center gap-10 md:grid-cols-[1fr_1.1fr]">
        <Reveal className="mx-auto w-[min(86vw,440px)]">
          <TapedPhoto
            src="/photos/golden-gate.jpg"
            alt="Ayush Kakkar in sunglasses on a coastal path with the Golden Gate Bridge behind him"
            width={1500}
            height={1420}
            tilt={-2.5}
            aspect="1 / 1"
            objectPosition="50% 40%"
            sizes="(max-width: 768px) 86vw, 440px"
            caption="Golden Gate, San Francisco"
          />
        </Reveal>
        <Reveal delay={0.1}>
          <p className="label text-signal">Off-duty entry</p>
          <h2
            id="trip-title"
            className="mt-3 text-[clamp(2rem,4.5vw,3.4rem)] font-extrabold leading-[1] tracking-[-0.03em]"
          >
            Some readings are taken away from the screen.
          </h2>
          <p className="mt-5 max-w-md font-hand text-2xl leading-snug text-ink-2">
            For the record, the red sneakers are not an anomaly. They&apos;re a
            pattern.
          </p>
        </Reveal>
      </div>
    </section>
  );
}

export function Contact() {
  return (
    <section
      id="contact"
      aria-labelledby="contact-title"
      className="scroll-mt-20 px-5 py-24 md:px-8 md:py-32"
    >
      <div className="mx-auto max-w-6xl">
        <SectionHead
          n="04"
          kicker="Contact"
          title={<>Let&apos;s start a new entry.</>}
          id="contact-title"
        >
          Data science, NLP, analytics engineering or a good dataset to argue
          about: the fastest way to reach him is email.
        </SectionHead>
        <Reveal className="mt-10 flex flex-wrap items-center gap-4">
          <a
            href={`mailto:${PROFILE.email}`}
            className="group inline-flex items-center gap-3 rounded-md bg-signal px-6 py-4 text-lg font-semibold text-white shadow-[0_12px_28px_-12px_rgba(232,73,44,.9)] transition-[transform,background-color] hover:-translate-y-0.5 hover:bg-signal-dark"
          >
            {PROFILE.email}
          </a>
          <a
            href={PROFILE.linkedin}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 rounded-md border-2 border-ink px-6 py-3.5 text-lg font-semibold transition-colors hover:bg-ink hover:text-paper"
          >
            LinkedIn <span aria-hidden>↗</span>
          </a>
        </Reveal>
      </div>
    </section>
  );
}

export function Footer() {
  return (
    <footer className="border-t border-ink px-5 py-8 md:px-8">
      <div className="label mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 text-muted">
        <span>
          End of log · © {new Date().getFullYear()} {PROFILE.name}
        </span>
        <span>Charts recreated with sample data</span>
      </div>
    </footer>
  );
}

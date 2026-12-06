import { PROFILE } from "@/content/profile";
import Magnet from "@/components/Magnet";
import { Reveal, Rise, Stage } from "@/components/motion";

/** Stage five, output. The sky is clear by now; the only thing left to ship is a message. */
export default function Contact() {
  return (
    <section id="contact" data-stage="output" aria-labelledby="contact-title" className="px-[var(--pad)] pb-[12vh] pt-[14vh]">
      <div className="mx-auto max-w-7xl">
        <Stage n="05">Output</Stage>
        <h2 id="contact-title" className="title mt-7">
          <Rise text="Clear skies." />
          <br />
          <Rise text="Say hello" className="accent-serif text-deep" delay={0.15} />
        </h2>
        <Reveal as="p" className="mt-8 max-w-lg text-lg leading-relaxed text-ink-2">
          A role, a project, or a dataset that still looks like noise: write to me by email or on LinkedIn.
        </Reveal>

        <Reveal className="mt-12 md:mt-16">
          <a
            href={`mailto:${PROFILE.email}`}
            className="draw inline-block max-w-full break-all pb-1 font-display text-[clamp(1.25rem,4.4vw,3.6rem)] font-semibold leading-tight tracking-[-0.04em]"
          >
            {PROFILE.email}
          </a>
        </Reveal>

        <Reveal delay={0.1} className="mt-10 flex flex-wrap items-center gap-4">
          <Magnet href={`mailto:${PROFILE.email}`}>
            Email
            <span aria-hidden>→</span>
          </Magnet>
          <Magnet href={PROFILE.linkedin} variant="line" external>
            LinkedIn
            <span aria-hidden>↗</span>
          </Magnet>
          <span className="label ml-1 text-ink-2">
            {PROFILE.role} · {PROFILE.location}
          </span>
        </Reveal>
      </div>
    </section>
  );
}

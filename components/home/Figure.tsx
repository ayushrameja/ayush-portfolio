import DotMorph, { type Shape } from "@/components/DotMorph";

/**
 * A band between sections: scattered dots that the scroll resolves into a shape, captioned like a
 * figure in a paper (the hero is Fig. 01). Decorative: the dots are not data.
 */
export default function Figure({
  n,
  shape,
  from,
  to,
  className = "h-[150px] md:h-[230px]",
}: {
  n: string;
  shape: Exclude<Shape, "text">;
  from: string;
  to: string;
  className?: string;
}) {
  return (
    <div aria-hidden className="px-[var(--pad)] py-[4vh]">
      <div className="mx-auto max-w-7xl">
        <DotMorph shape={shape} className={className} />
        <p className="label mt-4 flex items-center justify-between gap-4 text-ink-2">
          <span>Fig. {n}</span>
          <span className="flex items-center gap-3">
            {from}
            <span className="h-px w-8 bg-ink/60" />
            {to}
          </span>
        </p>
      </div>
    </div>
  );
}

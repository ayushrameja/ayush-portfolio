import Link from "next/link";

export default function NotFound() {
  return (
    <main className="grid min-h-dvh place-items-center bg-paper px-5 text-center text-ink">
      <div>
        <p className="font-mono text-[10.5px] uppercase tracking-[0.16em] text-muted">
          404 · No reading here
        </p>
        <h1 className="mt-4 font-display text-5xl tracking-tight">
          This page doesn’t exist.
        </h1>
        <Link
          href="/"
          className="mt-8 inline-block rounded-full bg-ink px-5 py-3 text-sm font-medium text-paper transition-colors hover:bg-ink-2"
        >
          Back to the start
        </Link>
      </div>
    </main>
  );
}

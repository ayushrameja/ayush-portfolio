import Link from "next/link";

export default function NotFound() {
  return (
    <main className="grid min-h-dvh place-items-center px-5 text-center">
      <div>
        <p className="label text-signal">Entry not found · 404</p>
        <h1 className="mt-4 text-5xl font-black tracking-tight">
          This page was never logged.
        </h1>
        <Link
          href="/"
          className="mt-8 inline-block rounded-md bg-ink px-5 py-3 font-semibold text-paper hover:bg-signal"
        >
          Back to the logbook
        </Link>
      </div>
    </main>
  );
}

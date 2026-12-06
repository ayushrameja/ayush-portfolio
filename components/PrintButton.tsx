"use client";

/** Opens the browser's print dialog, where "Save as PDF" turns the résumé page into a file. */
export default function PrintButton({ className = "" }: { className?: string }) {
  return (
    <button type="button" onClick={() => window.print()} className={`btn btn-ink ${className}`}>
      Save as PDF <span aria-hidden>↓</span>
    </button>
  );
}

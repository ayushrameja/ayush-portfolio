import { PROFILE } from "@/content/profile";

/**
 * The site's logo, "Skyline": kakkar in lowercase, its three k's standing at different heights like
 * a skyline, the middle one carrying a pod and a needle (the CN Tower).
 *
 * The ink takes the current text colour, so it works on light and dark; the pod stays slate (pass
 * `pod` a lighter fill class on a dark ground). It is sized by the text around it: 2em tall, of
 * which the letters are about half and the needle the rest, so set a font-size on the parent.
 * This is the only place the logo is drawn (hero, case pages, footer).
 */
export default function Logo({ className = "", pod = "fill-accent" }: { className?: string; pod?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="-2 -238 552.4 240"
      role="img"
      aria-label={PROFILE.name}
      fill="currentColor"
      className={`block h-[2em] w-auto ${className}`}
    >
      <path d="M7.5 -53.91L51.1 -100L71.75 -100L7.5 -32.09Z" />
      <path d="M7.5 -52.52L74.75 0L50.38 0L7.5 -33.48Z" />
      <path d="M0 -122L15 -122L15 0L0 0Z" />
      <path d="M81 -50A50 50 0 1 0 181 -50A50 50 0 1 0 81 -50ZM96 -50A35 35 0 1 0 166 -50A35 35 0 1 0 96 -50Z" fillRule="evenodd" />
      <path d="M166 -100L181 -100L181 0L166 0Z" />
      <path d="M205.75 -53.91L249.35 -100L270 -100L205.75 -32.09Z" />
      <path d="M205.75 -52.52L273 0L248.63 0L205.75 -33.48Z" />
      <path d="M198.25 -168L213.25 -168L213.25 0L198.25 0Z" />
      <path d="M196.25 -181L215.25 -181A5 5 0 0 1 220.25 -176L220.25 -173A5 5 0 0 1 215.25 -168L196.25 -168A5 5 0 0 1 191.25 -173L191.25 -176A5 5 0 0 1 196.25 -181Z" className={pod} />
      <path d="M200.95 -181L210.55 -181L207.35 -236L204.15 -236Z" />
      <path d="M298.75 -53.91L342.35 -100L363 -100L298.75 -32.09Z" />
      <path d="M298.75 -52.52L366 0L341.63 0L298.75 -33.48Z" />
      <path d="M291.25 -146L306.25 -146L306.25 0L291.25 0Z" />
      <path d="M372.25 -50A50 50 0 1 0 472.25 -50A50 50 0 1 0 372.25 -50ZM387.25 -50A35 35 0 1 0 457.25 -50A35 35 0 1 0 387.25 -50Z" fillRule="evenodd" />
      <path d="M457.25 -100L472.25 -100L472.25 0L457.25 0Z" />
      <path d="M489.5 -61.5A38.5 38.5 0 0 1 548.4 -94.15L540.45 -81.43A23.5 23.5 0 0 0 504.5 -61.5Z" />
      <path d="M489.5 -100L504.5 -100L504.5 0L489.5 0Z" />
    </svg>
  );
}

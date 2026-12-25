/** One symbol for progress everywhere: empty, partly filled, then a tick. */
export function ProgressRing({
  share,
  className = "size-4",
}: {
  /** From 0 to 1. */
  share: number;
  className?: string;
}) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 16 16"
      fill="none"
      className={`shrink-0 ${className}`}
    >
      <circle
        cx="8"
        cy="8"
        r="7"
        stroke="currentColor"
        strokeWidth="1.5"
        fill={share >= 1 ? "currentColor" : "none"}
      />
      {share > 0 && share < 1 && (
        <circle
          cx="8"
          cy="8"
          r="2.25"
          stroke="currentColor"
          strokeWidth="4.5"
          pathLength={1}
          strokeDasharray={`${share} 1`}
          transform="rotate(-90 8 8)"
        />
      )}
      {share >= 1 && (
        <path
          d="m5 8.25 2 2 4-4.5"
          stroke="var(--ring-check, var(--surface))"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}
    </svg>
  );
}

import type { ReactNode } from "react";

type TrackedTextProps = {
  children: ReactNode;
  className?: string;
  /** Tailwind tracking değeri, örn. 0.15em */
  em?: "0.1em" | "0.15em" | "0.2em" | "0.25em" | "0.3em";
};

const TRACKING_CLASS: Record<NonNullable<TrackedTextProps["em"]>, string> = {
  "0.1em": "tracking-[0.1em] -mr-[0.1em]",
  "0.15em": "tracking-[0.15em] -mr-[0.15em]",
  "0.2em": "tracking-[0.2em] -mr-[0.2em]",
  "0.25em": "tracking-[0.25em] -mr-[0.25em]",
  "0.3em": "tracking-[0.3em] -mr-[0.3em]",
};

export default function TrackedText({
  children,
  className = "",
  em = "0.15em",
}: TrackedTextProps) {
  return (
    <span
      className={`inline-block select-none ${TRACKING_CLASS[em]} ${className}`}
    >
      {children}
    </span>
  );
}

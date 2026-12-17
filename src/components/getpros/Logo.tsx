import { Link, useRouterState } from "@tanstack/react-router";
import type { MouseEvent } from "react";
import { homeLogoClick } from "@/lib/home-logo";

/**
 * GetPros.ai typographic wordmark — pure text/CSS, no image dependency.
 * "Get" navy · "Pros" teal · ".ai" slate. Crisp at every size.
 */
export function Wordmark({
  size = 22,
  /** Kept for API compatibility; the wordmark is always the brand palette. */
  gradient = true,
  className = "",
  /** Drop ".ai" in very tight spots (compact nav, small buttons). */
  short = false,
  onColor = false,
}: {
  size?: number | string;
  gradient?: boolean;
  className?: string;
  short?: boolean;
  onColor?: boolean;
}) {
  void gradient;
  return (
    <span
      aria-hidden="true"
      className={`brand-font whitespace-nowrap font-extrabold leading-none tracking-[-0.03em] ${className}`}
      style={{ fontSize: size }}
    >
      <span className={onColor ? "text-white" : "text-brand-navy"}>Get</span>
      <span className={onColor ? "text-[#2cd8d3]" : "text-brand-teal"}>Pros</span>
      {!short && (
        <span className={onColor ? "text-white/70" : "text-brand-slate"} style={{ fontWeight: 700 }}>
          .ai
        </span>
      )}
    </span>
  );
}

export function Logo({
  compact = false,
  onColor = false,
  /** The tagline belongs in the footer; the header lockup stays a single line. */
  showTagline = false,
  /** Extra wordmark classes, e.g. a larger mobile size in the header. */
  wordmarkClassName = "",
  /** Overrides the default wordmark size without changing the link behavior. */
  size,
  className = "",
  onClick,
}: {
  wordmarkClassName?: string;
  compact?: boolean;
  onColor?: boolean;
  showTagline?: boolean;
  size?: number;
  className?: string;
  onClick?: (event: MouseEvent<HTMLAnchorElement>) => void;
}) {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  return (
    <Link
      to="/"
      resetScroll
      onClick={(event) => {
        onClick?.(event);
        const reduced =
          typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        homeLogoClick(pathname, event, (options) => window.scrollTo(options), reduced);
      }}
      className={`flex min-w-0 items-center ${className}`}
      aria-label="GetPros.ai home"
    >
      <Wordmark size={size ?? (compact ? 19 : 22)} onColor={onColor} className={`sm:text-[24px] ${wordmarkClassName}`} />
      {showTagline && (
        <span
          className={`ml-3 hidden truncate text-xs font-medium sm:block ${onColor ? "text-white/80" : "text-muted-foreground"}`}
        >
          Smart service matching, powered by AI.
        </span>
      )}
    </Link>
  );
}



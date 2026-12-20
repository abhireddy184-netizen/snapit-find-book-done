import type { ReactNode } from "react";
import type { PreferredLanguage } from "@/lib/language-preference";
import { cn } from "@/lib/utils";

type PromoFadeProps = {
  language: PreferredLanguage;
  en: ReactNode;
  es: ReactNode;
  className?: string;
  inline?: boolean;
};

/**
 * Stacks English and Spanish in one grid cell so language swaps fade without
 * changing layout. Both strings stay mounted; only opacity changes.
 */
export function PromoFade({ language, en, es, className, inline = false }: PromoFadeProps) {
  return (
    <span className={cn(inline ? "inline-grid" : "grid", className)} lang={language}>
      <span
        className={cn(
          "col-start-1 row-start-1 transition-opacity duration-[400ms] ease-in-out motion-reduce:transition-none",
          language === "en" ? "opacity-100" : "pointer-events-none opacity-0",
        )}
        aria-hidden={language !== "en"}
        lang="en"
      >
        {en}
      </span>
      <span
        className={cn(
          "col-start-1 row-start-1 transition-opacity duration-[400ms] ease-in-out motion-reduce:transition-none",
          language === "es" ? "opacity-100" : "pointer-events-none opacity-0",
        )}
        aria-hidden={language !== "es"}
        lang="es"
      >
        {es}
      </span>
    </span>
  );
}

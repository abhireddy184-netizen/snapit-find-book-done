import { useCallback, useEffect, useState } from "react";

export type PreferredLanguage = "en" | "es";
export const LANGUAGE_PREFERENCE_KEY = "getpros:preferred-language";

export function normalizePreferredLanguage(value: unknown): PreferredLanguage | null {
  return value === "es" ? "es" : value === "en" ? "en" : null;
}

/** Browser-only read: call from an effect, never during SSR or render. */
export function readPreferredLanguage(requested?: unknown): PreferredLanguage {
  const explicit = normalizePreferredLanguage(requested);
  if (explicit) return explicit;
  try {
    return normalizePreferredLanguage(window.localStorage.getItem(LANGUAGE_PREFERENCE_KEY)) ?? "en";
  } catch {
    return "en";
  }
}

/** Browser-only write: call from an event handler. */
export function setPreferredLanguage(language: PreferredLanguage) {
  try {
    window.localStorage.setItem(LANGUAGE_PREFERENCE_KEY, language);
  } catch {
    // The selected component still uses the new language when storage is unavailable.
  }
}

export function usePreferredLanguage(requested?: PreferredLanguage) {
  const [language, setLanguage] = useState<PreferredLanguage>("en");
  useEffect(() => setLanguage(readPreferredLanguage(requested)), [requested]);
  const chooseLanguage = useCallback((next: PreferredLanguage) => {
    setLanguage(next);
    setPreferredLanguage(next);
  }, []);
  return { language, chooseLanguage };
}

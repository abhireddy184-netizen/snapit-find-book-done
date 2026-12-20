import { useCallback, useEffect, useState } from "react";

export type PreferredLanguage = "en" | "es";
export const LANGUAGE_PREFERENCE_KEY = "getpros:preferred-language";
/** Fired on window whenever the site language changes, so every open screen follows it. */
export const LANGUAGE_CHANGE_EVENT = "getpros:language-change";

export function normalizePreferredLanguage(value: unknown): PreferredLanguage | null {
  return value === "es" ? "es" : value === "en" ? "en" : null;
}

/** Browser-only read of an explicit saved choice. Null means the visitor never picked a language. */
export function readStoredLanguagePreference(): PreferredLanguage | null {
  try {
    return normalizePreferredLanguage(window.localStorage.getItem(LANGUAGE_PREFERENCE_KEY));
  } catch {
    return null;
  }
}

/** Browser-only read: call from an effect, never during SSR or render. */
export function readPreferredLanguage(requested?: unknown): PreferredLanguage {
  const explicit = normalizePreferredLanguage(requested);
  if (explicit) return explicit;
  return readStoredLanguagePreference() ?? "en";
}

/** Browser-only write: call from an event handler. */
export function setPreferredLanguage(language: PreferredLanguage) {
  try {
    window.localStorage.setItem(LANGUAGE_PREFERENCE_KEY, language);
  } catch {
    // The selected component still uses the new language when storage is unavailable.
  }
  window.dispatchEvent(new CustomEvent(LANGUAGE_CHANGE_EVENT, { detail: language }));
}

export function usePreferredLanguage(requested?: PreferredLanguage) {
  const [language, setLanguage] = useState<PreferredLanguage>("en");
  useEffect(() => setLanguage(readPreferredLanguage(requested)), [requested]);
  useEffect(() => {
    if (requested) return;
    const onChange = (e: Event) => {
      const next = normalizePreferredLanguage((e as CustomEvent).detail);
      if (next) setLanguage(next);
    };
    window.addEventListener(LANGUAGE_CHANGE_EVENT, onChange);
    return () => window.removeEventListener(LANGUAGE_CHANGE_EVENT, onChange);
  }, [requested]);
  const chooseLanguage = useCallback((next: PreferredLanguage) => {
    setLanguage(next);
    setPreferredLanguage(next);
  }, []);
  return { language, chooseLanguage };
}

import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { useRouterState } from "@tanstack/react-router";
import {
  LANGUAGE_CHANGE_EVENT,
  readStoredLanguagePreference,
  usePreferredLanguage,
  type PreferredLanguage,
} from "@/lib/language-preference";
import {
  DEFAULT_PROMO_LANGUAGE,
  PROMO_ROTATION_MS,
  canRotatePromoLanguage,
  documentHasOpenModal,
  nextPromoLanguage,
  resolvePromoLanguage,
  searchFieldHasText,
  shouldPausePromoRotation,
} from "@/lib/promo-language";

type PromoLanguageValue = {
  language: PreferredLanguage;
  rotating: boolean;
};

const PromoLanguageContext = createContext<PromoLanguageValue>({
  language: DEFAULT_PROMO_LANGUAGE,
  rotating: false,
});

function readPauseState(pathname: string) {
  if (typeof document === "undefined") {
    return shouldPausePromoRotation({
      pathname,
      activeElement: null,
      searchHasText: false,
      modalOpen: false,
    });
  }
  return shouldPausePromoRotation({
    pathname,
    activeElement: document.activeElement,
    searchHasText: searchFieldHasText(document),
    modalOpen: documentHasOpenModal(document),
  });
}

/** One homepage timer for every promotional EN/ES string. */
export function PromoLanguageProvider({ children }: { children: ReactNode }) {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const { language: siteLanguage } = usePreferredLanguage();
  const [stored, setStored] = useState<PreferredLanguage | null>(null);
  const [rotatingLanguage, setRotatingLanguage] = useState<PreferredLanguage>(DEFAULT_PROMO_LANGUAGE);
  const [paused, setPaused] = useState(true);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setStored(readStoredLanguagePreference());
    setReady(true);
  }, []);

  useEffect(() => {
    const onChange = (event: Event) => {
      const next = (event as CustomEvent).detail;
      if (next === "en" || next === "es") {
        setStored(next);
        setRotatingLanguage(next);
      }
    };
    window.addEventListener(LANGUAGE_CHANGE_EVENT, onChange);
    return () => window.removeEventListener(LANGUAGE_CHANGE_EVENT, onChange);
  }, []);

  useEffect(() => {
    const sync = () => setPaused(readPauseState(pathname));
    sync();
    document.addEventListener("focusin", sync);
    document.addEventListener("focusout", sync);
    document.addEventListener("input", sync);
    const observer = new MutationObserver(sync);
    observer.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["aria-modal", "open"] });
    return () => {
      document.removeEventListener("focusin", sync);
      document.removeEventListener("focusout", sync);
      document.removeEventListener("input", sync);
      observer.disconnect();
    };
  }, [pathname]);

  const rotating = ready && canRotatePromoLanguage({ stored, pathname, paused });

  useEffect(() => {
    if (!rotating) return;
    const timer = window.setInterval(() => {
      setRotatingLanguage((current) => nextPromoLanguage(current));
    }, PROMO_ROTATION_MS);
    return () => window.clearInterval(timer);
  }, [rotating]);

  const language = resolvePromoLanguage({
    stored,
    rotatingLanguage: ready ? rotatingLanguage : DEFAULT_PROMO_LANGUAGE,
    pathname,
    siteLanguage,
  });

  const value = useMemo(() => ({ language, rotating }), [language, rotating]);
  return <PromoLanguageContext.Provider value={value}>{children}</PromoLanguageContext.Provider>;
}

export function usePromoLanguage() {
  return useContext(PromoLanguageContext);
}

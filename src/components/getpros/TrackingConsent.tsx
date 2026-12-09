import { useEffect, useRef, useState } from "react";
import { Link, useRouterState } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { canTrack, needsAnswer, onConsentChange, readChoice, saveChoices } from "@/lib/consent";
import { trackPageView } from "@/lib/meta-pixel";
import { usePreferredLanguage } from "@/lib/language-preference";

export function TrackingConsent() {
  const { language } = usePreferredLanguage();
  const es = language === "es";
  const settingsLabel = es ? "Preferencias de cookies" : "Cookie settings";
  const location = useRouterState({ select: (s) => s.location });
  const [open, setOpen] = useState(false);
  const [settings, setSettings] = useState(false);
  const [analytics, setAnalytics] = useState(false);
  const [advertising, setAdvertising] = useState(false);
  const [gpc, setGpc] = useState(false);
  const dialog = useRef<HTMLDivElement>(null);
  const policy = location.pathname === "/privacy";

  useEffect(() => {
    setGpc((navigator as Navigator & { globalPrivacyControl?: boolean }).globalPrivacyControl === true);
    let active = true;
    const sync = () => {
      void needsAnswer(["analytics", "advertising"]).then((needed) => { if (active && needed) setOpen(true); });
      void canTrack("analytics");
      void trackPageView(window.location.pathname, window.location.search);
    };
    sync();
    const unsubscribe = onConsentChange(sync);
    return () => { active = false; unsubscribe(); };
  }, [location.pathname, location.searchStr]);

  useEffect(() => {
    if (!open) return;
    const content = document.getElementById("gp-page-content");
    const previous = document.activeElement;
    const overflow = document.body.style.overflow;
    if (!policy) { content?.setAttribute("inert", ""); document.body.style.overflow = "hidden"; }
    const panel = dialog.current;
    panel?.querySelector<HTMLElement>("button")?.focus();
    if (policy && content && panel) content.style.paddingBottom = `${panel.getBoundingClientRect().height + 24}px`;
    const trap = (e: KeyboardEvent) => {
      if (policy) return;
      if (e.key === "Escape") { e.preventDefault(); e.stopImmediatePropagation(); }
      if (e.key !== "Tab") return;
      const items = panel?.querySelectorAll<HTMLElement>('button:not(:disabled),a,input:not(:disabled)');
      const first = items?.[0]; const last = items?.[items.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last?.focus(); }
      if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first?.focus(); }
    };
    const keepFocus = (e: FocusEvent) => {
      if (!policy && e.target instanceof Node && !panel?.contains(e.target)) panel?.querySelector<HTMLElement>("button")?.focus();
    };
    document.addEventListener("keydown", trap, true);
    document.addEventListener("focusin", keepFocus);
    return () => {
      content?.removeAttribute("inert");
      if (content) content.style.paddingBottom = "";
      document.body.style.overflow = overflow;
      document.removeEventListener("keydown", trap, true);
      document.removeEventListener("focusin", keepFocus);
      if (previous instanceof HTMLElement) previous.focus();
    };
  }, [open, policy, settings]);

  function choose(a: boolean, m: boolean) {
    saveChoices({ analytics: a ? "granted" : "denied", advertising: m ? "granted" : "denied" });
    // Keep notice evidence locally; no names, emails or matching identifiers are sent.
    try {
      const saved: unknown = JSON.parse(localStorage.getItem("gp-privacy-notice-v1") ?? "[]");
      const history = Array.isArray(saved) ? saved : [];
      history.push({ at: new Date().toISOString(), analytics: a, advertising: m, notice: "getpros-2026-12-09", actor: "visitor" });
      localStorage.setItem("gp-privacy-notice-v1", JSON.stringify(history));
    } catch { /* storage unavailable */ }
    setOpen(false); setSettings(false);
  }
  function showSettings() {
    setAnalytics(readChoice("analytics") === "granted");
    setAdvertising(readChoice("advertising") === "granted");
    setSettings(true); setOpen(true);
  }
  return <>
    <div className="px-4 py-2 text-center"><Button variant="link" size="sm" onClick={showSettings}>{settingsLabel}</Button></div>
    {open && <div className={policy ? "fixed inset-x-0 bottom-0 z-[1000] px-4 pb-4" : "fixed inset-0 z-[1000] flex items-center justify-center bg-foreground/60 p-4"}>
      <div ref={dialog} lang={language} role={policy ? "region" : "dialog"} aria-modal={policy ? undefined : true} aria-labelledby="privacy-title" className="mx-auto max-h-[90dvh] w-full max-w-lg overflow-y-auto rounded-lg border border-border bg-background p-5 text-foreground shadow-lg">
        <h2 id="privacy-title" className="text-xl font-bold">{es ? "Tus opciones de privacidad" : "Your privacy choices"}</h2>
        <p className="mt-3 text-sm leading-relaxed">{es ? "Contamos las visitas sin identificarte. Si aceptas el análisis, también medimos los clics. Las cookies publicitarias miden visitas y registros de Pros y permiten mostrar anuncios a quienes ya nos visitaron. Esto nos ayuda a mejorar el sitio y medir nuestra publicidad." : "We count visits without identifying you. If you accept analytics, we also measure clicks. Advertising cookies measure visits and Pro registrations and support remarketing. This helps us improve the site and measure our advertising."} <Link to="/privacy" className="font-semibold text-primary underline">{es ? "Política de privacidad" : "Privacy Policy"}</Link></p>
        {settings && <div className="mt-4 space-y-4 text-sm">
          <p className="flex justify-between"><span>{es ? "Necesarias" : "Necessary"}</span><span>{es ? "Siempre activas" : "Always on"}</span></p>
          {gpc && <p>{es ? "Se aplica la señal de privacidad de tu navegador. El seguimiento opcional está desactivado." : "Your browser’s privacy signal applies. Optional tracking is off."}</p>}
          <label className="flex items-center justify-between gap-4">{es ? "Análisis, proporcionado por Lovable" : "Analytics, provided by Lovable"}<input type="checkbox" role="switch" checked={!gpc && analytics} disabled={gpc} onChange={(e) => setAnalytics(e.target.checked)} className="h-5 w-5 accent-primary" /></label>
          <label className="flex items-center justify-between gap-4">{es ? "Publicidad, proporcionada por Meta" : "Advertising, provided by Meta"}<input type="checkbox" role="switch" checked={!gpc && advertising} disabled={gpc} onChange={(e) => setAdvertising(e.target.checked)} className="h-5 w-5 accent-primary" /></label>
          <Button className="w-full" onClick={() => choose(analytics, advertising)}>{es ? "Guardar preferencias" : "Save choices"}</Button>
        </div>}
        {!settings && <><div className="mt-5 grid grid-cols-2 gap-3"><Button variant="outline" onClick={() => choose(false, false)}>{es ? "Rechazar todo" : "Reject all"}</Button><Button variant="outline" onClick={() => choose(true, true)}>{es ? "Aceptar todo" : "Accept all"}</Button></div><Button variant="link" className="mt-2 w-full" onClick={showSettings}>{settingsLabel}</Button></>}
      </div>
    </div>}
  </>;
}
import { useEffect, useRef, useState } from "react";
import { Link, useRouterState } from "@tanstack/react-router";
import { Check, ChevronDown, Loader2, LocateFixed, MapPin, X } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { useLaunchMode } from "@/lib/use-launch-mode";
import {
  detectLocation, fromSaved, listMyAddresses, locationFromZip, markLocationAsked, readActiveLocation,
  saveMyAddress, setActiveLocation, shortLocation, useActiveLocation, wasLocationAsked,
  type ActiveLocation, type SavedAddress,
} from "@/lib/customer-location";

const DENIED = "Location is blocked in your browser. Enter your ZIP code instead.";
const OUTSIDE = "GetPros works in the US only right now. Enter a US ZIP code.";
const FAILED = "We couldn't get your location. Enter your ZIP code instead.";

/** Save a detected/typed location to the signed-in customer's addresses once, as their default. */
async function persistIfNew(loc: ActiveLocation, coords?: { lat: number; lng: number }) {
  try {
    const list = await listMyAddresses();
    const same = list.find((a) => a.zip === loc.zip && !a.street);
    if (same) { setActiveLocation(fromSaved(same)); return; }
    if (list.some((a) => a.street && a.zip === loc.zip)) return;
    const saved = await saveMyAddress({
      label: list.length ? "Other" : "Home", street: "", unit: "", city: loc.city, state: loc.state, zip: loc.zip,
      lat: coords?.lat ?? null, lng: coords?.lng ?? null, is_default: list.length === 0,
    });
    setActiveLocation(fromSaved(saved));
  } catch { /* stays in this browser; saving can retry next time */ }
}

/**
 * Mounted once in AppShell. Signed-in customers get their default saved
 * address automatically; anyone without a location is asked once to allow
 * location (or type a ZIP). Never asks again after an answer or "Not now".
 */
export function LocationGate() {
  const { user, loading } = useAuth();
  const launch = useLaunchMode();
  const active = useActiveLocation();
  const [open, setOpen] = useState(false);
  const synced = useRef<string | null>(null);

  useEffect(() => {
    if (loading || launch.loading) return;
    // Early Access needs no automatic GPS/address prompt; manual browsing stays available.
    if (launch.mode === "prelaunch") { setOpen(false); return; }
    if (user && synced.current !== user.id) {
      synced.current = user.id;
      void (async () => {
        const current = readActiveLocation();
        try {
          const list = await listMyAddresses();
          const def = list.find((a) => a.is_default) ?? list[0];
          if (def && (!current || current.source !== "saved" || !list.some((a) => a.id === current.addressId))) {
            if (!current || current.source === "saved") setActiveLocation(fromSaved(def));
            else await persistIfNew(current);
          } else if (!def && current) {
            await persistIfNew(current);
          } else if (!def && !current) {
            setOpen(true);
          }
        } catch { if (!current && !wasLocationAsked()) setOpen(true); }
      })();
      return;
    }
    if (!user && !readActiveLocation() && !wasLocationAsked()) setOpen(true);
  }, [user, loading, launch.loading, launch.mode]);

  useEffect(() => { if (active) setOpen(false); }, [active]);

  const pathname = useRouterState({ select: (st) => st.location.pathname });
  // Never cover the address manager or sign-in screens with the prompt.
  if (!open || /^\/(profile|login|register|auth|reset-password)/.test(pathname)) return null;
  return <LocationSheet onClose={() => { markLocationAsked(); setOpen(false); }} firstTime />;
}

/** Small "📍 Frisco, TX 75034 ▾" button that opens the picker. */
export function LocationPill({ className = "" }: { className?: string }) {
  const active = useActiveLocation();
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={`inline-flex max-w-full min-w-0 items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1.5 text-sm font-semibold text-foreground shadow-xs ${className}`}
        aria-label={active ? `Service location ${shortLocation(active)}. Change location` : "Set your service location"}
      >
        <MapPin className="h-4 w-4 shrink-0 text-secondary" />
        <span className="truncate">{active ? (active.label && active.source === "saved" ? `${active.label} · ${shortLocation(active)}` : shortLocation(active)) : "Set your location"}</span>
        <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground" />
      </button>
      {open && <LocationSheet onClose={() => setOpen(false)} />}
    </>
  );
}

/** Bottom sheet (phone) / centred card (desktop): saved addresses, current location, or a ZIP. */
export function LocationSheet({ onClose, firstTime = false }: { onClose: () => void; firstTime?: boolean }) {
  const { user } = useAuth();
  const active = useActiveLocation();
  const [saved, setSaved] = useState<SavedAddress[] | null>(null);
  const [zip, setZip] = useState("");
  const [busy, setBusy] = useState<"gps" | "zip" | null>(null);
  const [msg, setMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!user) { setSaved([]); return; }
    void listMyAddresses().then(setSaved).catch(() => setSaved([]));
  }, [user]);

  async function useGps() {
    setBusy("gps"); setMsg(null);
    const r = await detectLocation();
    if (r.ok) {
      setActiveLocation(r.location);
      if (user) await persistIfNew(r.location, { lat: r.lat, lng: r.lng });
      onClose();
    } else setMsg(r.reason === "denied" ? DENIED : r.reason === "outside_us" ? OUTSIDE : FAILED);
    setBusy(null);
  }

  async function useZip(e: React.FormEvent) {
    e.preventDefault();
    if (!/^\d{5}$/.test(zip)) return setMsg("Enter a 5-digit US ZIP code.");
    setBusy("zip"); setMsg(null);
    const loc = await locationFromZip(zip);
    setBusy(null);
    if (!loc) return setMsg(`${zip} isn't a US ZIP code we recognize.`);
    setActiveLocation(loc);
    if (user) await persistIfNew(loc);
    onClose();
  }

  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center bg-black/40 sm:items-center sm:p-4" role="dialog" aria-modal="true" aria-labelledby="loc-title" onClick={onClose}>
      <div
        className="gp-panel w-full max-w-md rounded-b-none p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] sm:rounded-b-[20px]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 id="loc-title" className="text-lg font-extrabold tracking-tight">{firstTime ? "Where do you need help?" : "Choose your location"}</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              {firstTime ? "Allow location once so we show pros who serve your area. We'll remember it." : "Pros and times are shown for this location."}
            </p>
          </div>
          <button type="button" onClick={onClose} aria-label="Close" className="grid h-9 w-9 shrink-0 place-items-center rounded-full hover:bg-muted"><X className="h-5 w-5" /></button>
        </div>

        <button type="button" onClick={() => void useGps()} disabled={busy !== null} className="gp-btn gp-btn-brand mt-4 w-full justify-center">
          {busy === "gps" ? <Loader2 className="h-4 w-4 animate-spin" /> : <LocateFixed className="h-4 w-4" />}
          {firstTime ? "Allow location" : "Use my current location"}
        </button>

        <form onSubmit={(e) => void useZip(e)} className="mt-3 grid grid-cols-[minmax(0,1fr)_auto] gap-2">
          <label className="sr-only" htmlFor="loc-zip">ZIP code</label>
          <input id="loc-zip" className="gp-input" inputMode="numeric" autoComplete="postal-code" maxLength={5} placeholder="Or enter ZIP code" value={zip} onChange={(e) => setZip(e.target.value.replace(/\D/g, ""))} />
          <button type="submit" disabled={busy !== null} className="gp-btn gp-btn-secondary">{busy === "zip" ? <Loader2 className="h-4 w-4 animate-spin" /> : "Use"}</button>
        </form>
        {msg && <p role="alert" className="mt-2 text-xs font-medium text-destructive">{msg}</p>}

        {saved && saved.length > 0 && (
          <div className="mt-4">
            <p className="gp-eyebrow mb-2">Saved addresses</p>
            <ul className="grid gap-2">
              {saved.map((a) => {
                const on = active?.addressId === a.id;
                return (
                  <li key={a.id}>
                    <button type="button" onClick={() => { setActiveLocation(fromSaved(a)); onClose(); }}
                      className={`grid w-full grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 rounded-xl border p-3 text-left ${on ? "border-secondary bg-secondary/5" : "border-border"}`}>
                      <MapPin className="h-4 w-4 text-secondary" />
                      <span className="min-w-0">
                        <span className="block text-sm font-bold">{a.label}{a.is_default ? " · Default" : ""}</span>
                        <span className="block truncate text-xs text-muted-foreground">{[a.street, a.city, `${a.state} ${a.zip}`].filter(Boolean).join(", ")}</span>
                      </span>
                      {on && <Check className="h-4 w-4 text-secondary" />}
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
        {user ? (
          <Link to="/profile" search={{ addresses: 1 }} onClick={onClose} className="mt-4 inline-block text-sm font-semibold text-primary">Manage saved addresses</Link>
        ) : firstTime ? (
          <button type="button" onClick={onClose} className="mt-4 text-sm font-semibold text-muted-foreground">Not now</button>
        ) : null}
      </div>
    </div>
  );
}

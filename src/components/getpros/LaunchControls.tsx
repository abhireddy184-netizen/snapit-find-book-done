import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Loader2, MapPin, Plus, Settings2 } from "lucide-react";
import { addLaunchArea, getLaunchAdminState, setLaunchAreaActive, setLaunchMode } from "@/lib/launch.functions";
import type { LaunchMode } from "@/lib/launch-eligibility";
import { catalog } from "@/lib/catalog";

/** Admin-only launch controls. New bookings stay default-deny until an admin changes these. */
export function LaunchControls() {
  const qc = useQueryClient();
  const read = useServerFn(getLaunchAdminState);
  const updateMode = useServerFn(setLaunchMode);
  const addArea = useServerFn(addLaunchArea);
  const updateArea = useServerFn(setLaunchAreaActive);
  const q = useQuery({ queryKey: ["launch-admin-state"], queryFn: () => read() });
  const [mode, setMode] = useState<LaunchMode>("prelaunch");
  const [zip, setZip] = useState("");
  const [category, setCategory] = useState("");
  const [service, setService] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  useEffect(() => { if (q.data) setMode(q.data.mode); }, [q.data]);
  const services = catalog.find((c) => c.slug === category)?.services ?? [];

  const refresh = async () => { await qc.invalidateQueries({ queryKey: ["launch-admin-state"] }); };
  const saveMode = async () => {
    setBusy(true); setMessage(null);
    const r = await updateMode({ data: { mode } });
    setMessage(r.ok ? "Launch mode saved." : r.message ?? "Could not save launch mode.");
    setBusy(false); await refresh();
  };
  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^\d{5}$/.test(zip) || !category) return;
    setBusy(true); setMessage(null);
    const r = await addArea({ data: { zip, categorySlug: category, ...(service ? { serviceSlug: service } : {}) } });
    setMessage(r.ok ? "Launch area added. It still needs an eligible approved Pro." : r.message ?? "Could not add launch area.");
    setBusy(false);
    if (r.ok) { setZip(""); setService(""); await refresh(); }
  };
  const toggle = async (id: string, active: boolean) => {
    setBusy(true); setMessage(null);
    const r = await updateArea({ data: { id, active } });
    setMessage(r.ok ? (active ? "Area activated." : "Area paused.") : r.message ?? "Could not update area.");
    setBusy(false); await refresh();
  };

  return (
    <section className="surface-card p-4 sm:p-5" aria-labelledby="launch-controls-title">
      <h2 id="launch-controls-title" className="flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-muted-foreground"><Settings2 className="h-4 w-4" aria-hidden />Early access launch controls</h2>
      <p className="mt-2 text-sm text-muted-foreground">Prelaunch blocks every new customer booking and card setup. Activated areas also need an approved, accepting, payout-ready Pro.</p>
      <div className="mt-4 grid gap-2 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
        <label className="text-xs font-semibold text-muted-foreground">Customer booking mode
          <select value={mode} onChange={(e) => setMode(e.target.value as LaunchMode)} className="gp-input mt-1 w-full">
            <option value="prelaunch">Prelaunch — closed nationwide</option>
            <option value="selected">Selected ZIPs and services only</option>
            <option value="live">Live nationwide where eligible Pros exist</option>
          </select>
        </label>
        <button type="button" disabled={busy || q.isLoading} onClick={() => void saveMode()} className="gp-btn gp-btn-secondary min-h-11">Save launch mode</button>
      </div>

      <form onSubmit={add} className="mt-5 border-t border-border pt-4">
        <h3 className="text-sm font-bold">Activate a future area</h3>
        <div className="mt-2 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          <label className="text-xs font-semibold text-muted-foreground">ZIP code
            <input value={zip} onChange={(e) => setZip(e.target.value.replace(/\D/g, "").slice(0, 5))} inputMode="numeric" placeholder="e.g. 92131" className="gp-input mt-1 w-full" />
          </label>
          <label className="text-xs font-semibold text-muted-foreground">Category
            <select value={category} onChange={(e) => { setCategory(e.target.value); setService(""); }} className="gp-input mt-1 w-full">
              <option value="">Choose category</option>
              {catalog.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}
            </select>
          </label>
          <label className="text-xs font-semibold text-muted-foreground">Service
            <select value={service} onChange={(e) => setService(e.target.value)} disabled={!category} className="gp-input mt-1 w-full disabled:opacity-50">
              <option value="">Whole category</option>
              {services.map((s) => <option key={s.slug} value={s.slug}>{s.name}</option>)}
            </select>
          </label>
          <button type="submit" disabled={busy || !/^\d{5}$/.test(zip) || !category} className="gp-btn gp-btn-cta min-h-11 self-end disabled:opacity-50"><Plus className="h-4 w-4" />Add area</button>
        </div>
      </form>

      {message && <p role="status" className="mt-3 text-sm font-semibold text-primary">{message}</p>}
      {q.isLoading && <Loader2 className="mt-4 h-5 w-5 animate-spin text-primary" aria-label="Loading launch controls" />}
      {!!q.data?.areas.length && (
        <ul className="mt-4 space-y-2">
          {q.data.areas.map((a) => {
            const cat = catalog.find((c) => c.slug === a.category_slug);
            const svc = cat?.services.find((s) => s.slug === a.service_slug);
            return (
              <li key={a.id} className="flex flex-col gap-2 rounded-xl border border-border p-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0 text-sm"><b>{svc?.name ?? cat?.name ?? a.category_slug}</b><span className="block text-xs text-muted-foreground"><MapPin className="mr-1 inline h-3 w-3" />{a.zip}{a.city ? ` · ${a.city}, ${a.state}` : ""}</span></div>
                <button type="button" disabled={busy} onClick={() => void toggle(a.id, !a.active)} className="gp-btn gp-btn-secondary gp-btn-sm shrink-0">{a.active ? "Pause area" : "Activate area"}</button>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

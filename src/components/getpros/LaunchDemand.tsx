import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Bell } from "lucide-react";
import { listLaunchDemand } from "@/lib/launch.functions";
import { catalog } from "@/lib/catalog";

/** Admin-only demand totals; no customer email addresses are exposed in this view. */
export function LaunchDemand() {
  const list = useServerFn(listLaunchDemand);
  const [zip, setZip] = useState("");
  const [category, setCategory] = useState("");
  const [service, setService] = useState("");
  const services = catalog.find((c) => c.slug === category)?.services ?? [];
  const q = useQuery({
    queryKey: ["launch-demand", zip, category, service],
    queryFn: () => list({ data: {
      ...(zip ? { zip } : {}),
      ...(category ? { categorySlug: category } : {}),
      ...(service ? { serviceSlug: service } : {}),
    } }),
  });
  const rows = q.data ?? [];
  const waiting = rows.reduce((n, r) => n + r.count, 0);
  return (
    <section aria-labelledby="launch-demand-title">
      <h2 id="launch-demand-title" className="mb-2 flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-muted-foreground"><Bell className="h-4 w-4" aria-hidden />Early access demand</h2>
      <div className="mb-3 grid gap-2 sm:grid-cols-3">
        <label className="text-xs font-semibold text-muted-foreground">ZIP code
          <input value={zip} onChange={(e) => setZip(e.target.value.replace(/\D/g, "").slice(0, 5))} inputMode="numeric" placeholder="All ZIPs" className="gp-input mt-1 w-full" />
        </label>
        <label className="text-xs font-semibold text-muted-foreground">Category
          <select value={category} onChange={(e) => { setCategory(e.target.value); setService(""); }} className="gp-input mt-1 w-full">
            <option value="">All categories</option>
            {catalog.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}
          </select>
        </label>
        <label className="text-xs font-semibold text-muted-foreground">Service
          <select value={service} onChange={(e) => setService(e.target.value)} disabled={!category} className="gp-input mt-1 w-full disabled:opacity-50">
            <option value="">All services</option>
            {services.map((s) => <option key={s.slug} value={s.slug}>{s.name}</option>)}
          </select>
        </label>
      </div>
      <p className="mb-3 text-sm text-muted-foreground" aria-live="polite">{waiting} waiting {waiting === 1 ? "customer" : "customers"} · {new Set(rows.map((r) => r.zip)).size} ZIPs · {rows.length} service groups</p>
      {q.error && <p role="alert" className="surface-card p-4 text-sm text-destructive">Demand could not be loaded. Please try again.</p>}
      {!rows.length && !q.isLoading && !q.error && <p className="surface-card p-4 text-sm text-muted-foreground">No matching waitlist requests yet.</p>}
      {!!rows.length && (
        <div className="surface-card overflow-x-auto">
          <table className="w-full min-w-[560px] text-sm">
            <thead><tr className="text-left text-xs text-muted-foreground"><th className="p-3">Location</th><th className="p-3">Service</th><th className="p-3">Waiting</th><th className="p-3">Notified</th></tr></thead>
            <tbody>
              {rows.map((r) => (
                <tr key={`${r.zip}-${r.category}-${r.serviceSlug ?? "all"}-${r.service ?? ""}`} className="border-t border-border">
                  <td className="p-3 font-semibold">{r.zip}<span className="block text-xs font-normal text-muted-foreground">{[r.city, r.state].filter(Boolean).join(", ") || "City unavailable"}</span></td>
                  <td className="p-3">{r.service ?? r.category}</td><td className="p-3">{r.count}</td><td className="p-3">{r.notified}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

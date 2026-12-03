import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Bell } from "lucide-react";
import { listLaunchDemand } from "@/lib/launch.functions";

/** Admin: where customers are waiting for a pro (Smart Launch Mode "notify me" list). */
export function LaunchDemand() {
  const list = useServerFn(listLaunchDemand);
  const q = useQuery({ queryKey: ["launch-demand"], queryFn: () => list() });
  const rows = q.data ?? [];
  return (
    <section className="mb-6">
      <h2 className="mb-2 flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-muted-foreground"><Bell className="h-4 w-4" aria-hidden />Waiting customers ({rows.reduce((n, r) => n + r.count, 0)})</h2>
      {!rows.length && !q.isLoading && <p className="surface-card p-4 text-sm text-muted-foreground">No one is waiting yet.</p>}
      {!!rows.length && (
        <div className="surface-card overflow-x-auto">
          <table className="w-full min-w-[420px] text-sm">
            <thead><tr className="text-left text-xs text-muted-foreground"><th className="p-3">ZIP</th><th className="p-3">Service</th><th className="p-3">Waiting</th><th className="p-3">Notified</th></tr></thead>
            <tbody>
              {rows.map((r) => (
                <tr key={`${r.zip}-${r.category}`} className="border-t border-border">
                  <td className="p-3 font-semibold">{r.zip}</td><td className="p-3">{r.service ?? r.category}</td><td className="p-3">{r.count}</td><td className="p-3">{r.notified}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

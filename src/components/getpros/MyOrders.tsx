import { useIsSuperAdmin } from "@/components/getpros/AdminTeam";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { assignOrderPro, chargeOrder, listAssignablePros } from "@/lib/orders.functions";
import { useState } from "react";
import { ClipboardList, Receipt } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { formatCents } from "@/lib/pricing";
import { TIME_WINDOWS } from "@/lib/order-packages";
import { BookingReceipt } from "./BookingReceipt";
import { Button } from "@/components/ui/button";

const STATUS: Record<string, string> = {
  placed: "Finding your pro",
  matched: "Pro assigned",
  scheduled: "Scheduled",
  completed: "Completed",
  cancelled: "Cancelled",
};
const COLS = "id, order_number, service_name, package_label, subtotal_cents, service_fee_cents, total_cents, currency, service_address, preferred_date, preferred_window, payment_status, status, created_at";
export type OrderRow = { id: string; order_number: string; service_name: string; package_label: string; subtotal_cents: number; service_fee_cents: number; total_cents: number; currency: string; service_address: string; preferred_date: string; preferred_window: string; payment_status: string; status: string; created_at: string };

const winLabel = (w: string) => { const t = TIME_WINDOWS.find((x) => x.id === w); return t ? `${t.label} (${t.hours})` : w; };
const dateLabel = (d: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", timeZone: "UTC" });

export function useServiceOrders(userId: string | undefined, admin = false) {
  return useQuery({
    queryKey: ["service-orders", admin ? "all" : userId],
    enabled: admin || !!userId,
    queryFn: async () => {
      let req = supabase.from("service_orders").select(COLS).neq("status", "awaiting_payment").order("created_at", { ascending: false }).limit(50);
      if (!admin && userId) req = req.eq("customer_id", userId);
      const { data, error } = await req;
      if (error) throw error;
      return (data ?? []) as OrderRow[];
    },
  });
}

/** The customer's service orders (own rows via RLS); hidden when there are none. */
export function MyOrders({ userId, admin = false }: { userId?: string | undefined; admin?: boolean }) {
  const q = useServiceOrders(userId, admin);
  const rows = q.data ?? [];
  if (!rows.length && !admin) return null;
  return (
    <section className="mb-6">
      <h2 className="mb-2 flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-muted-foreground"><ClipboardList className="h-4 w-4" />{admin ? `Service orders (${rows.length})` : "My orders"}</h2>
      {admin && !rows.length && !q.isLoading && <p className="surface-card p-4 text-sm text-muted-foreground">No orders yet.</p>}
      <ul className="space-y-3">
        {rows.map((o) => (
          <li key={o.id}><ServiceOrderCard order={o} admin={admin} /></li>
        ))}
      </ul>
    </section>
  );
}

/** Shared order display and receipt; customer history and admin actions use the same record. */
export function ServiceOrderCard({ order: o, admin = false }: { order: OrderRow; admin?: boolean }) {
  const [receipt, setReceipt] = useState<OrderRow | null>(null);
  return (
    <article className="surface-card grid h-full grid-cols-[minmax(0,1fr)_auto] items-start gap-3 p-4">
            <div className="min-w-0">
              <div className="truncate font-bold">{o.service_name} · {o.package_label}</div>
              <div className="mt-0.5 text-xs text-muted-foreground">{o.order_number} · {dateLabel(o.preferred_date)} · {winLabel(o.preferred_window)}</div>
              <div className="mt-0.5 truncate text-xs text-muted-foreground">{o.service_address}</div>
              <span className="mt-2 inline-flex rounded-full bg-primary/10 px-2.5 py-0.5 text-[11.5px] font-bold text-primary">{STATUS[o.status] ?? o.status}</span>
            </div>
            <div className="flex flex-col items-end gap-2">
              <b className="text-primary">{formatCents(o.total_cents)}</b>
              {admin && <AdminOrderActions orderId={o.id} status={o.status} paymentStatus={o.payment_status} />}
              <Button variant="ghost" size="sm" onClick={() => setReceipt(o)} className="gap-1 text-xs font-semibold text-primary"><Receipt className="h-3.5 w-3.5" />Receipt</Button>
            </div>
      {receipt && (
        <BookingReceipt
          onClose={() => setReceipt(null)}
          booking={{
            id: receipt.id, receipt_no: receipt.order_number, service: `${receipt.service_name} (${receipt.package_label})`,
            created_at: receipt.created_at, payment_status: receipt.payment_status,
            subtotal_cents: receipt.subtotal_cents, service_fee_cents: receipt.service_fee_cents, total_cents: receipt.total_cents,
            scheduled_date: receipt.preferred_date, scheduled_time: winLabel(receipt.preferred_window),
            provider_name_snapshot: null, service_address: receipt.service_address, currency: receipt.currency,
          }}
        />
      )}
    </article>
  );
}

/** Admin-only: assign a verified pro, then charge the saved card once the job is done. */
function AdminOrderActions({ orderId, status, paymentStatus }: { orderId: string; status: string; paymentStatus: string }) {
  const qc = useQueryClient();
  const list = useServerFn(listAssignablePros);
  const assign = useServerFn(assignOrderPro);
  const charge = useServerFn(chargeOrder);
  const isSuper = useIsSuperAdmin();
  const [pro, setPro] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const pros = useQuery({ queryKey: ["assignable-pros"], queryFn: () => list(), enabled: status === "placed" || status === "matched" });
  const done = (r: { ok: boolean; message?: string }) => {
    setMsg(r.ok ? "Done" : (r.message ?? "Something went wrong"));
    void qc.invalidateQueries({ queryKey: ["service-orders"] });
  };
  const assignM = useMutation({ mutationFn: () => assign({ data: { orderId, providerId: pro } }), onSuccess: done });
  const chargeM = useMutation({ mutationFn: () => charge({ data: { orderId } }), onSuccess: done });
  if (status !== "placed" && status !== "matched") return null;
  return (
    <div className="flex flex-col items-end gap-1.5">
      <div className="flex items-center gap-1.5">
        <select aria-label="Assign a pro" value={pro} onChange={(e) => setPro(e.target.value)} className="gp-input h-8 max-w-[150px] text-xs">
          <option value="">Assign a pro…</option>
          {(pros.data ?? []).map((p) => <option key={p.id} value={p.id}>{p.name}{p.payoutReady ? "" : " (no payouts)"}</option>)}
        </select>
        <button type="button" disabled={!pro || assignM.isPending} onClick={() => assignM.mutate()} className="gp-btn gp-btn-secondary gp-btn-sm">Assign</button>
      </div>
      {isSuper && status === "matched" && paymentStatus !== "captured" && (
        <button type="button" disabled={chargeM.isPending} onClick={() => chargeM.mutate()} className="gp-btn gp-btn-brand gp-btn-sm">Job done — charge card</button>
      )}
      {msg && <span role="status" className="text-[11px] text-muted-foreground">{msg}</span>}
    </div>
  );
}

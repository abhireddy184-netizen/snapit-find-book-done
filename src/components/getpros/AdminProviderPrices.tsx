import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, X, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { listProviderPrices, reviewProviderPrice } from "@/lib/provider-prices.functions";

export function AdminProviderPrices({ providerId }: { providerId: string }) {
  const list = useServerFn(listProviderPrices);
  const review = useServerFn(reviewProviderPrice);
  const qc = useQueryClient();
  const prices = useQuery({ queryKey: ["admin-service-prices", providerId], queryFn: () => list({ data: { providerId } }) });
  const [amounts, setAmounts] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState("");
  async function decide(id: string, proposed: number | null, approve: boolean) {
    setError("");
    const cents = Math.round(Number(amounts[id] ?? (proposed == null ? "" : proposed / 100)) * 100);
    if (approve && (!Number.isInteger(cents) || cents < 100 || cents > 100_000_000)) { setError("Enter a price between $1 and $1,000,000."); return; }
    setBusy(id);
    try {
      await review({ data: { serviceId: id, approve, ...(approve ? { priceCents: cents } : {}) } });
      await qc.invalidateQueries({ queryKey: ["admin-service-prices", providerId] });
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Could not review this price."); }
    finally { setBusy(null); }
  }
  return <section className="mt-4 border-t border-border py-5" aria-label="Service price approval">
    <h2 className="text-lg font-bold">Service prices</h2>
    {error && <p role="alert" className="mt-2 text-sm text-destructive">{error}</p>}
    {prices.isLoading && <Loader2 className="mt-3 h-5 w-5 animate-spin" />}
    {prices.isError && <p className="mt-2 text-sm text-destructive">Could not load prices.</p>}
    {prices.data?.length === 0 && <p className="mt-2 text-sm text-muted-foreground">No service prices submitted.</p>}
    <ul className="divide-y divide-border">{prices.data?.map((price) => <li key={price.id} className="flex flex-wrap items-center gap-3 py-3">
      <div className="min-w-0 flex-1"><p className="font-semibold">{price.category_label}</p>
        <p className="text-sm text-muted-foreground">Approved: {price.approved_price_cents == null ? "Not approved" : `$${(price.approved_price_cents / 100).toFixed(2)}`}</p></div>
      <label className="text-sm">Proposed price ($)<input className="gp-input mt-1 block w-28" type="number" min="1" max="1000000" step="0.01" value={amounts[price.id] ?? (price.price_cents == null ? "" : String(price.price_cents / 100))} onChange={(e) => setAmounts((a) => ({ ...a, [price.id]: e.target.value }))} /></label>
      <Button variant="outline" disabled={busy !== null} title="Approve price" onClick={() => void decide(price.id, price.price_cents, true)}><Check />Approve</Button>
      <Button variant="ghost" disabled={busy !== null} title="Reject proposal" onClick={() => void decide(price.id, price.price_cents, false)}><X />Reject</Button>
    </li>)}</ul>
  </section>;
}
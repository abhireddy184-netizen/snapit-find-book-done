import { useEffect } from "react";
import { Download, X, CheckCircle2 } from "lucide-react";
import { GpaMark } from "./GpaMark";
import { formatCents } from "@/lib/pricing";
import { formatBookingDate, type Booking } from "@/lib/bookings";
import { CONTACT_EMAIL } from "@/lib/brand";

const BRAND_GRAD = "linear-gradient(120deg, #2453c9 0%, #0a7fc0 50%, #00a8ad 100%)";

const PAID_LABEL: Record<string, string> = {
  captured: "Paid",
  partially_refunded: "Partially refunded",
  authorized: "Card authorized",
  method_saved: "Card on file",
  unpaid: "Not yet charged",
  failed: "Payment failed",
  refunded: "Refunded",
  canceled: "Not charged",
};

/** Branded GetPros receipt for one booking. "Download PDF" uses the browser's Save-as-PDF print dialog. */
export type ReceiptBooking = Pick<Booking, "id" | "service" | "created_at" | "subtotal_cents" | "service_fee_cents" | "total_cents" | "scheduled_date" | "scheduled_time" | "provider_name_snapshot" | "service_address" | "currency"> & { payment_status: string; completed_at?: string | null; receipt_no?: string };

export function BookingReceipt({ booking, onClose }: { booking: ReceiptBooking; onClose: () => void }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    document.body.classList.add("gp-receipt-open");
    return () => { window.removeEventListener("keydown", onKey); document.body.classList.remove("gp-receipt-open"); };
  }, [onClose]);

  const ref = booking.receipt_no ?? `GP-${booking.id.slice(0, 8).toUpperCase()}`;
  const issued = new Date(booking.completed_at ?? booking.created_at).toLocaleDateString("en-US", { dateStyle: "medium" });
  const status = PAID_LABEL[booking.payment_status] ?? booking.payment_status.replace("_", " ");
  const paid = status === "Paid";
  const rows: Array<[string, number | null]> = [
    [booking.service, booking.subtotal_cents],
    ["Service fee", booking.service_fee_cents],
  ];

  return (
    <div className="gp-receipt-overlay fixed inset-0 z-[80] flex items-end justify-center bg-black/55 p-0 backdrop-blur-sm sm:items-center sm:p-4" role="dialog" aria-modal="true" aria-label="Booking receipt" onClick={onClose}>
      <div className="max-h-[92vh] w-full max-w-md overflow-y-auto rounded-t-[24px] bg-background sm:rounded-[24px]" onClick={(e) => e.stopPropagation()}>
        <div id="gp-receipt" className="bg-white text-slate-900">
          <div className="relative overflow-hidden px-6 pb-6 pt-6 text-white" style={{ background: "linear-gradient(135deg,#061436 0%,#1b387b 55%,#006199 100%)" }}>
            <div className="absolute -right-10 -top-10 h-40 w-40 rounded-full" style={{ background: "radial-gradient(circle, rgba(0,168,173,.45), transparent 70%)" }} />
            <div className="relative flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="grid h-9 w-9 place-items-center rounded-xl" style={{ background: BRAND_GRAD }}><GpaMark className="w-6" accent="#6ff2ea" /></span>
                <span className="text-lg font-extrabold tracking-tight">GetPros<span style={{ color: "#6ff2ea" }}>.ai</span></span>
              </div>
              <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-white/70">Receipt</span>
            </div>
            <div className="relative mt-6 text-sm text-white/75">{paid ? "Amount paid" : "Booking total"}</div>
            <div className="relative text-4xl font-extrabold tracking-tight">{formatCents(booking.total_cents)}</div>
            <div className="relative mt-2 inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-bold">
              <CheckCircle2 className="h-3.5 w-3.5" style={{ color: "#6ff2ea" }} /> {status}
            </div>
          </div>

          <div className="px-6 py-5">
            <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
              <Item k="Receipt no." v={ref} />
              <Item k="Issued" v={issued} />
              <Item k="Service date" v={`${formatBookingDate(booking.scheduled_date)} · ${booking.scheduled_time}`} />
              <Item k="Professional" v={booking.provider_name_snapshot || "To be assigned"} />
              <div className="col-span-2"><Item k="Service address" v={booking.service_address} /></div>
            </dl>

            <div className="my-5 border-t border-dashed border-slate-300" />

            <table className="w-full text-sm">
              <tbody>
                {rows.filter(([, c]) => c != null).map(([label, c]) => (
                  <tr key={label}><td className="py-1.5 text-slate-600">{label}</td><td className="py-1.5 text-right font-semibold">{formatCents(c)}</td></tr>
                ))}
                <tr className="border-t border-slate-200">
                  <td className="pt-3 text-base font-extrabold">Total ({booking.currency?.toUpperCase() || "USD"})</td>
                  <td className="pt-3 text-right text-base font-extrabold" style={{ color: "#0a7fc0" }}>{formatCents(booking.total_cents)}</td>
                </tr>
              </tbody>
            </table>

            <div className="mt-6 rounded-2xl p-4 text-center text-xs text-slate-600" style={{ background: "linear-gradient(120deg, rgba(36,83,201,.07), rgba(0,168,173,.09))" }}>
              Thanks for booking with GetPros.ai. Questions about this job? <span className="font-semibold text-slate-900">{CONTACT_EMAIL}</span>
            </div>
            <div className="mt-3 h-1.5 rounded-full" style={{ background: BRAND_GRAD }} />
          </div>
        </div>

        <div className="gp-receipt-actions sticky bottom-0 flex gap-2 border-t border-border bg-background p-4">
          <button type="button" onClick={() => window.print()} className="inline-flex min-h-12 flex-1 items-center justify-center gap-2 rounded-full px-5 text-sm font-bold text-white shadow-elevated" style={{ background: BRAND_GRAD }}>
            <Download className="h-4 w-4" /> Download PDF
          </button>
          <button type="button" onClick={onClose} className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full border border-border px-5 text-sm font-bold hover:bg-muted">
            <X className="h-4 w-4" /> Close
          </button>
        </div>
      </div>
      <style>{`@media print{body.gp-receipt-open *{visibility:hidden!important}body.gp-receipt-open #gp-receipt,body.gp-receipt-open #gp-receipt *{visibility:visible!important}body.gp-receipt-open #gp-receipt{position:fixed;inset:0 auto auto 0;width:100%;-webkit-print-color-adjust:exact;print-color-adjust:exact}.gp-receipt-actions{display:none!important}@page{margin:12mm}}`}</style>
    </div>
  );
}

function Item({ k, v }: { k: string; v: string }) {
  return (
    <div className="min-w-0">
      <dt className="text-[11px] font-bold uppercase tracking-wider text-slate-500">{k}</dt>
      <dd className="mt-0.5 break-words font-semibold">{v}</dd>
    </div>
  );
}

import { useEffect, useState } from "react";
import { Loader2, LocateFixed, MapPin, Pencil, Plus, Star, Trash2 } from "lucide-react";
import { lookupZip } from "@/lib/us-zip";
import {
  deleteMyAddress, detectLocation, fromSaved, listMyAddresses, saveMyAddress, setActiveLocation, setDefaultAddress,
  useActiveLocation, type AddressInput, type SavedAddress,
} from "@/lib/customer-location";

const EMPTY: AddressInput = { label: "Home", street: "", unit: "", city: "", state: "", zip: "", is_default: false };
const LABELS = ["Home", "Work", "Other"];

/** Profile → Saved addresses: add, edit, delete, set default, pick the active one. Own rows only (RLS). */
export function SavedAddresses() {
  const active = useActiveLocation();
  const [list, setList] = useState<SavedAddress[] | null>(null);
  const [editing, setEditing] = useState<{ id?: string; form: AddressInput } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const reload = () => listMyAddresses().then(setList).catch(() => { setList([]); setError("We couldn't load your addresses."); });
  useEffect(() => { void reload(); }, []);

  async function save() {
    if (!editing) return;
    const f = editing.form;
    setError(null);
    if (!/^\d{5}$/.test(f.zip)) return setError("Enter a 5-digit US ZIP code.");
    const place = await lookupZip(f.zip);
    if (!place) return setError(`${f.zip} isn't a US ZIP code we recognize.`);
    setBusy(true);
    try {
      const saved = await saveMyAddress({ ...f, city: f.city.trim() || place.city, state: f.state.trim() || place.state, is_default: f.is_default || (list?.length ?? 0) === 0 || (editing.id ? list?.find((a) => a.id === editing.id)?.is_default ?? false : false) }, editing.id);
      if (saved.is_default || active?.addressId === saved.id || !active) setActiveLocation(fromSaved(saved));
      setEditing(null);
      await reload();
    } catch {
      setError("We couldn't save this address. Please try again.");
    } finally { setBusy(false); }
  }

  async function remove(a: SavedAddress) {
    setBusy(true);
    try {
      await deleteMyAddress(a.id);
      const next = await listMyAddresses();
      if (a.is_default && next[0]) { await setDefaultAddress(next[0].id); next[0].is_default = true; }
      if (active?.addressId === a.id) setActiveLocation(next[0] ? fromSaved(next[0]) : null);
      setList(next);
    } catch { setError("We couldn't delete that address."); } finally { setBusy(false); }
  }

  async function makeDefault(a: SavedAddress) {
    setBusy(true);
    try { await setDefaultAddress(a.id); setActiveLocation(fromSaved({ ...a, is_default: true })); await reload(); }
    catch { setError("We couldn't update your default address."); } finally { setBusy(false); }
  }

  async function fillFromGps() {
    if (!editing) return;
    setBusy(true); setError(null);
    const r = await detectLocation();
    setBusy(false);
    if (!r.ok) return setError(r.reason === "denied" ? "Location is blocked in your browser. Type the ZIP code instead." : "We couldn't find a US location. Type the ZIP code instead.");
    setEditing({ ...editing, form: { ...editing.form, zip: r.location.zip, city: r.location.city, state: r.location.state, lat: r.lat, lng: r.lng } });
  }

  const set = (k: keyof AddressInput, v: string | boolean) => editing && setEditing({ ...editing, form: { ...editing.form, [k]: v } });

  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm text-muted-foreground">Your default address fills in every booking automatically. Only you can see these.</p>
      {list === null ? (
        <div className="flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" /> Loading addresses…</div>
      ) : (
        <ul className="grid gap-3">
          {list.map((a) => (
            <li key={a.id} className="gp-panel grid grid-cols-[auto_minmax(0,1fr)] gap-3 !rounded-[16px] p-4 sm:grid-cols-[auto_minmax(0,1fr)_auto]">
              <span className="gp-bg-brand grid h-10 w-10 place-items-center rounded-full text-white"><MapPin className="h-[18px] w-[18px]" /></span>
              <div className="min-w-0">
                <p className="text-[15px] font-bold">{a.label}{a.is_default && <span className="ml-2 rounded-full bg-secondary/10 px-2 py-0.5 text-[11px] font-bold text-secondary-strong">Default</span>}{active?.addressId === a.id && <span className="ml-2 text-[11px] font-semibold text-muted-foreground">In use</span>}</p>
                <p className="truncate text-sm text-muted-foreground">{[a.street, a.unit, a.city, `${a.state} ${a.zip}`].filter(Boolean).join(", ")}</p>
                {!a.street && <p className="text-xs text-muted-foreground">Add a street so pros know exactly where to go.</p>}
              </div>
              <div className="col-span-2 flex flex-wrap gap-2 sm:col-span-1 sm:justify-end">
                {!a.is_default && <button type="button" disabled={busy} onClick={() => void makeDefault(a)} className="gp-btn gp-btn-sm gp-btn-secondary"><Star className="h-3.5 w-3.5" />Default</button>}
                <button type="button" disabled={busy} onClick={() => setEditing({ id: a.id, form: { label: a.label, street: a.street, unit: a.unit, city: a.city, state: a.state, zip: a.zip, is_default: a.is_default, lat: a.lat, lng: a.lng } })} className="gp-btn gp-btn-sm gp-btn-secondary"><Pencil className="h-3.5 w-3.5" />Edit</button>
                <button type="button" disabled={busy} onClick={() => void remove(a)} aria-label={`Delete ${a.label} address`} className="gp-btn gp-btn-sm gp-btn-secondary text-destructive"><Trash2 className="h-3.5 w-3.5" /></button>
              </div>
            </li>
          ))}
          {list.length === 0 && !editing && <li className="gp-panel !rounded-[16px] p-4 text-sm text-muted-foreground">No saved addresses yet.</li>}
        </ul>
      )}

      {editing ? (
        <div className="gp-panel !rounded-[16px] p-4">
          <h3 className="text-base font-extrabold">{editing.id ? "Edit address" : "Add address"}</h3>
          <div className="mt-3 flex flex-wrap gap-2" role="radiogroup" aria-label="Address label">
            {LABELS.map((l) => (
              <button key={l} type="button" role="radio" aria-checked={editing.form.label === l} onClick={() => set("label", l)}
                className={`rounded-full border px-4 py-1.5 text-sm font-semibold ${editing.form.label === l ? "border-secondary bg-secondary/10 text-secondary-strong" : "border-border"}`}>{l}</button>
            ))}
          </div>
          <button type="button" onClick={() => void fillFromGps()} disabled={busy} className="mt-3 inline-flex items-center gap-2 text-sm font-semibold text-primary"><LocateFixed className="h-4 w-4" />Use my current location</button>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <label className="sm:col-span-2"><span className="text-xs font-semibold text-muted-foreground">Street address</span><input className="gp-input mt-1" autoComplete="address-line1" value={editing.form.street} onChange={(e) => set("street", e.target.value)} placeholder="123 Main St" /></label>
            <label><span className="text-xs font-semibold text-muted-foreground">Apt / unit (optional)</span><input className="gp-input mt-1" autoComplete="address-line2" value={editing.form.unit} onChange={(e) => set("unit", e.target.value)} /></label>
            <label><span className="text-xs font-semibold text-muted-foreground">ZIP code</span><input className="gp-input mt-1" inputMode="numeric" maxLength={5} autoComplete="postal-code" value={editing.form.zip} onChange={(e) => { const z = e.target.value.replace(/\D/g, ""); set("zip", z); if (z.length === 5) void lookupZip(z).then((p) => p && setEditing((cur) => cur && ({ ...cur, form: { ...cur.form, zip: z, city: p.city, state: p.state } }))); }} /></label>
            <label><span className="text-xs font-semibold text-muted-foreground">City</span><input className="gp-input mt-1" autoComplete="address-level2" value={editing.form.city} onChange={(e) => set("city", e.target.value)} /></label>
            <label><span className="text-xs font-semibold text-muted-foreground">State</span><input className="gp-input mt-1" maxLength={2} autoComplete="address-level1" value={editing.form.state} onChange={(e) => set("state", e.target.value.toUpperCase())} /></label>
          </div>
          <label className="mt-3 flex items-center gap-2 text-sm"><input type="checkbox" checked={editing.form.is_default} onChange={(e) => set("is_default", e.target.checked)} />Make this my default address</label>
          <div className="mt-4 flex flex-wrap gap-2">
            <button type="button" disabled={busy} onClick={() => void save()} className="gp-btn gp-btn-brand">{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : null}Save address</button>
            <button type="button" onClick={() => { setEditing(null); setError(null); }} className="gp-btn gp-btn-secondary">Cancel</button>
          </div>
        </div>
      ) : (
        <button type="button" onClick={() => setEditing({ form: { ...EMPTY, label: list?.some((a) => a.label === "Home") ? "Work" : "Home" } })} className="gp-btn gp-btn-secondary self-start"><Plus className="h-4 w-4" />Add new address</button>
      )}
      {error && <p role="alert" className="text-sm font-medium text-destructive">{error}</p>}
    </div>
  );
}

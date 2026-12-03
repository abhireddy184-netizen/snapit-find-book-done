/**
 * One active service location for the whole app (Rapido/Uber style).
 * Detected once (GPS -> nearest US ZIP, offline) or typed once, kept in this
 * browser, and for signed-in customers mirrored to their saved addresses
 * (customer_addresses, RLS: own rows only). Booking, GP diagnosis and search
 * read it instead of asking for a ZIP again.
 */
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { haversineMiles, loadZipIndex, lookupZip, type ZipPlace } from "@/lib/us-zip";

export type ActiveLocation = {
  zip: string;
  city: string;
  state: string;
  street?: string;
  unit?: string;
  label?: string;
  addressId?: string;
  source: "gps" | "manual" | "saved";
};

export type SavedAddress = {
  id: string;
  label: string;
  street: string;
  unit: string;
  city: string;
  state: string;
  zip: string;
  lat: number | null;
  lng: number | null;
  is_default: boolean;
};

const KEY = "getpros:active-location";
const ASKED_KEY = "getpros:location-asked";
const EVENT = "getpros:location-change";

export function readActiveLocation(): ActiveLocation | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return null;
    const v = JSON.parse(raw) as ActiveLocation;
    return /^\d{5}$/.test(v.zip) ? v : null;
  } catch {
    return null;
  }
}

export function setActiveLocation(loc: ActiveLocation | null) {
  if (typeof window === "undefined") return;
  if (loc) window.localStorage.setItem(KEY, JSON.stringify(loc));
  else window.localStorage.removeItem(KEY);
  markLocationAsked();
  window.dispatchEvent(new Event(EVENT));
}

export function markLocationAsked() {
  if (typeof window !== "undefined") window.localStorage.setItem(ASKED_KEY, "1");
}
export function wasLocationAsked(): boolean {
  return typeof window !== "undefined" && window.localStorage.getItem(ASKED_KEY) === "1";
}

/** Live active location; null during SSR and until hydrated. */
export function useActiveLocation(): ActiveLocation | null {
  const [loc, setLoc] = useState<ActiveLocation | null>(null);
  useEffect(() => {
    const sync = () => setLoc(readActiveLocation());
    sync();
    window.addEventListener(EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);
  return loc;
}

/** Full one-line address, e.g. "12 Oak St, Apt 4, Frisco, TX 75034". Always ends with the ZIP. */
export function formatLocation(loc: Pick<ActiveLocation, "street" | "unit" | "city" | "state" | "zip">): string {
  return [loc.street, loc.unit, loc.city, [loc.state, loc.zip].filter(Boolean).join(" ")]
    .map((s) => (s ?? "").trim())
    .filter(Boolean)
    .join(", ");
}

export function shortLocation(loc: Pick<ActiveLocation, "city" | "state" | "zip">): string {
  return loc.city ? `${loc.city}, ${loc.state} ${loc.zip}` : loc.zip;
}

/** Nearest US ZIP centroid to a GPS point, or null when outside the US (> 60 miles from any ZIP). */
export async function nearestZip(lat: number, lng: number): Promise<ZipPlace | null> {
  const index = await loadZipIndex();
  let best: ZipPlace | null = null;
  let bestD = Infinity;
  for (const p of index.values()) {
    if (Math.abs(p.lat - lat) > 1.5 || Math.abs(p.lng - lng) > 1.5) continue;
    const d = haversineMiles({ lat, lng }, p);
    if (d < bestD) { bestD = d; best = p; }
  }
  return best && bestD <= 60 ? best : null;
}

export type DetectResult =
  | { ok: true; location: ActiveLocation; lat: number; lng: number }
  | { ok: false; reason: "denied" | "unavailable" | "outside_us" };

/** Ask the browser for GPS once and turn it into a US ZIP. */
export function detectLocation(): Promise<DetectResult> {
  return new Promise((resolve) => {
    if (typeof navigator === "undefined" || !navigator.geolocation) return resolve({ ok: false, reason: "unavailable" });
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude: lat, longitude: lng } = pos.coords;
        const place = await nearestZip(lat, lng);
        if (!place) return resolve({ ok: false, reason: "outside_us" });
        resolve({ ok: true, lat, lng, location: { zip: place.zip, city: place.city, state: place.state, source: "gps" } });
      },
      (err) => resolve({ ok: false, reason: err.code === err.PERMISSION_DENIED ? "denied" : "unavailable" }),
      { enableHighAccuracy: false, timeout: 12000, maximumAge: 10 * 60 * 1000 },
    );
  });
}

export async function locationFromZip(zip: string): Promise<ActiveLocation | null> {
  const place = await lookupZip(zip);
  return place ? { zip: place.zip, city: place.city, state: place.state, source: "manual" } : null;
}

export function fromSaved(a: SavedAddress): ActiveLocation {
  return { zip: a.zip, city: a.city, state: a.state, street: a.street, unit: a.unit, label: a.label, addressId: a.id, source: "saved" };
}

/* ----------------------------- saved addresses (RLS) ----------------------------- */

const COLS = "id, label, street, unit, city, state, zip, lat, lng, is_default";

export async function listMyAddresses(): Promise<SavedAddress[]> {
  const { data, error } = await supabase
    .from("customer_addresses")
    .select(COLS)
    .order("is_default", { ascending: false })
    .order("created_at", { ascending: true });
  if (error) throw error;
  return (data ?? []) as SavedAddress[];
}

export type AddressInput = Omit<SavedAddress, "id" | "lat" | "lng"> & { lat?: number | null; lng?: number | null };

export async function saveMyAddress(input: AddressInput, id?: string): Promise<SavedAddress> {
  const row = {
    label: input.label.trim() || "Home",
    street: input.street.trim(),
    unit: input.unit.trim(),
    city: input.city.trim(),
    state: input.state.trim().toUpperCase().slice(0, 2),
    zip: input.zip.trim(),
    lat: input.lat ?? null,
    lng: input.lng ?? null,
    is_default: input.is_default,
  };
  const q = id
    ? supabase.from("customer_addresses").update(row).eq("id", id).select(COLS).single()
    : supabase.from("customer_addresses").insert(row).select(COLS).single();
  const { data, error } = await q;
  if (error) throw error;
  return data as SavedAddress;
}

export async function deleteMyAddress(id: string): Promise<void> {
  const { error } = await supabase.from("customer_addresses").delete().eq("id", id);
  if (error) throw error;
}

export async function setDefaultAddress(id: string): Promise<void> {
  const { error } = await supabase.from("customer_addresses").update({ is_default: true }).eq("id", id);
  if (error) throw error;
}

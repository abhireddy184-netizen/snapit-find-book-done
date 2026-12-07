// Server-only: customer early-access persistence + internal notification.
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { notifyNewLead } from "@/lib/lead-notify.server";

const SOURCE = "homepage_early_access";

export async function saveEarlyAccess(input: {
  fullName: string;
  email: string;
  location: string;
  city: string | null;
  state: string | null;
  zip: string | null;
  serviceInterest: string;
  /** "search_area_waitlist" = Notify Me on the no-pro-yet search state (name optional). */
  source?: string;
}): Promise<{ ok: true }> {
  const source = input.source === "search_area_waitlist" ? input.source : SOURCE;
  const normalized = input.email.toLowerCase();
  if (source === SOURCE && input.fullName.length < 2) throw new Error("Please enter your full name.");
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(normalized)) throw new Error("Please enter a valid email address.");
  if (input.location.length < 2) throw new Error("Please enter your city or ZIP code.");
  if (!input.serviceInterest) throw new Error("Please choose the service you're interested in.");

  const { data: rows, error } = await supabaseAdmin.rpc("submit_early_access_entry", {
    _full_name: input.fullName, _email: input.email, _location: input.location, _city: input.city ?? "",
    _state: input.state ?? "", _zip: input.zip ?? "", _service_interest: input.serviceInterest, _source: source,
  });
  if (error) {
    console.error("[early-access] Insert failed:", error.message);
    throw new Error("We couldn’t submit that just now. Please try again in a moment.");
  }
  const data = rows?.[0];
  if (!data?.id) return { ok: true };
  const isNew = data.is_new;

  if (isNew) {
    await notifyNewLead({
      leadType: "early_access",
      leadId: data.id as string,
      name: input.fullName,
      email: input.email,
      service: input.serviceInterest,
      city: input.city,
      state: input.state,
      zip: input.zip,
      location: input.location,
      source,
      submittedAt: data.created_at as string,
    });
  }
  return { ok: true };
}

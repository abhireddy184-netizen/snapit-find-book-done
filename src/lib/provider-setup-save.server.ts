import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { providerSetupSchema } from "./provider-setup-schema";
import { catalog } from "./catalog";
import { signupDefaultWeeklyHours } from "./service-hours";

export async function saveBoundProviderSetup(
  context: { userId: string; supabase: SupabaseClient<Database> },
  input: unknown,
) {
  const data = providerSetupSchema.parse(input);
  const { data: profile, error: profileError } = await context.supabase
    .from("profiles")
    .select("role, is_provider")
    .eq("id", context.userId)
    .single();
  if (profileError || !profile || !(profile.is_provider || profile.role === "provider"))
    throw new Error("Only Pro accounts can save setup.");
  const { supabaseAdmin: db } = await import("@/integrations/supabase/client.server");
  const category = catalog.find((c) => c.slug === data.category_slugs[0]);
  const { starting_price: startingPrice, ...setupData } = data;
  const { error } = await db.rpc("save_provider_setup_for_user", {
    _user_id: context.userId,
    _data: {
      ...setupData,
      // Pros offering only an unlisted service still get a readable category for admin review.
      service_category: category?.name || (data.other_service_description ? "Other services" : null),
    },
  });
  if (error)
    throw new Error(
      "Your draft could not be saved. It may already be submitted. Please refresh and try again.",
    );
  // Going-forward only: write price and default hours after the existing RPC succeeds.
  if (startingPrice != null && startingPrice > 0) {
    const { error: priceError } = await db
      .from("provider_profiles")
      .update({ starting_price: startingPrice })
      .eq("user_id", context.userId);
    if (priceError)
      throw new Error("Your draft was saved, but we could not save your starting price. Please try again.");
  }

  const { count, error: hoursLookupError } = await db
    .from("provider_availability")
    .select("id", { count: "exact", head: true })
    .eq("provider_id", context.userId);
  if (hoursLookupError)
    throw new Error("Your draft was saved, but we could not check your hours. Please try again.");
  if (!count) {
    const { error: hoursError } = await db.from("provider_availability").insert(
      signupDefaultWeeklyHours().map((h) => ({
        provider_id: context.userId,
        weekday: h.weekday,
        start_minute: h.startMinute,
        end_minute: h.endMinute,
      })),
    );
    // A unique-constraint race from a parallel save is fine — hours already exist.
    if (hoursError && hoursError.code !== "23505")
      throw new Error("Your draft was saved, but we could not save your default hours. Please try again.");
  }

  return { saved: true };
}

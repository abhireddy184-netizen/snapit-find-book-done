import { createServerFn } from "@tanstack/react-start";
import { generateText } from "ai";
import { z } from "zod";
import { requireCurrentUser } from "./current-user-middleware";
import { ImageDataUrl } from "./security-inputs";
import { createLovableAiGatewayProvider } from "./ai-gateway.server";

const Input = z.object({
  beforeImage: ImageDataUrl,
  afterImage: ImageDataUrl,
  scope: z.string().min(1).max(4000),
  jobId: z.string().uuid().optional(),
});

export type VerificationVerdict = {
  result: "appears_completed" | "needs_manual_review" | "unable_to_verify";
  summary: string;
  observations: string[];
};

const SYSTEM = `You compare a BEFORE photo and an AFTER photo of a service or repair job.
You are a conservative visual assistant, NOT a professional inspector. Never claim certainty.

Return ONLY minified JSON matching:
{"result":"appears_completed"|"needs_manual_review"|"unable_to_verify","summary":string,"observations":string[]}

Rules:
- "appears_completed" only when the after photo clearly shows the described work done and the original problem no longer visible.
- "needs_manual_review" when the photos are of the same subject but the outcome is partial, ambiguous, or new issues appear.
- "unable_to_verify" when the photos show different subjects, are unclear, or nothing can be compared.
- summary: one short sentence, hedged language ("appears", "looks like").
- observations: 2-4 short factual visual differences.`;

export const verifyJobCompletion = createServerFn({ method: "POST" })
  .middleware([requireCurrentUser])
  .inputValidator((input: unknown) => Input.parse(input))
  .handler(async ({ data, context }): Promise<VerificationVerdict> => {
    let job: { id: string; status: string; before_image_path: string | null; after_image_path: string | null } | null = null;
    if (data.jobId) {
      const { data: stored } = await context.supabase.from("service_requests")
        .select("id,status,before_image_path,after_image_path,scope_of_work,problem_statement")
        .eq("id", data.jobId).eq("customer_id", context.userId).maybeSingle();
      if (!stored || stored.status !== "needs_verification") throw new Error("This job is not ready for completion verification.");
      const { data: bookings } = await context.supabase.from("bookings").select("id")
        .eq("customer_id", context.userId).eq("status", "completed")
        .or(`job_id.eq.${stored.id},service_request_id.eq.${stored.id}`).limit(1);
      if (!bookings?.length || !stored.before_image_path || !stored.after_image_path) throw new Error("Completed work and both photos are required.");
      const [before, after] = await Promise.all([
        context.supabase.storage.from("job-media").download(stored.before_image_path),
        context.supabase.storage.from("job-media").download(stored.after_image_path),
      ]);
      if (before.error || after.error || !before.data || !after.data) throw new Error("Could not read the job photos.");
      if (before.data.size > 2_200_000 || after.data.size > 2_200_000) throw new Error("Use smaller job photos for verification.");
      data.beforeImage = ImageDataUrl.parse(`data:${before.data.type};base64,${Buffer.from(await before.data.arrayBuffer()).toString("base64")}`);
      data.afterImage = ImageDataUrl.parse(`data:${after.data.type};base64,${Buffer.from(await after.data.arrayBuffer()).toString("base64")}`);
      data.scope = (stored.scope_of_work.join("; ") || stored.problem_statement).slice(0, 4000);
      job = stored;
    }
    const { allowAiShared, AI_LIMIT_MESSAGE } = await import("./ai-rate-limit.server");
    if (!(await allowAiShared("verify", context.userId))) throw new Error(AI_LIMIT_MESSAGE);
    const key = process.env.LOVABLE_API_KEY;
    if (!key) throw new Error("Missing LOVABLE_API_KEY");
    const gateway = createLovableAiGatewayProvider(key);

    const { text } = await generateText({
      model: gateway("openai/gpt-5.5"),
      system: SYSTEM,
      messages: [
        {
          role: "user",
          content: [
            { type: "text", text: `Agreed scope of work: ${data.scope}. First image is BEFORE, second is AFTER. Respond with JSON only.` },
            { type: "image", image: data.beforeImage },
            { type: "image", image: data.afterImage },
          ],
        },
      ],
    });

    const match = text.match(/\{[\s\S]*\}/);
    try {
      const parsed = JSON.parse(match ? match[0] : text) as VerificationVerdict;
      if (!Array.isArray(parsed.observations)) parsed.observations = [];
      if (!["appears_completed", "needs_manual_review", "unable_to_verify"].includes(parsed.result)) {
        parsed.result = "needs_manual_review";
      }
      parsed.summary = typeof parsed.summary === "string" ? parsed.summary.slice(0, 1000) : "The job needs manual review.";
      parsed.observations = parsed.observations.filter((o): o is string => typeof o === "string").slice(0, 6).map((o) => o.slice(0, 500));
      if (job) {
        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const { data: updated, error } = await supabaseAdmin.from("service_requests").update({
          verification_status: parsed.result, verification_note: [parsed.summary, ...parsed.observations].join("\n"),
          verified_at: new Date().toISOString(),
          ...(parsed.result === "appears_completed" ? { status: "completed", completed_at: new Date().toISOString() } : {}),
        }).eq("id", job.id).eq("customer_id", context.userId).eq("status", "needs_verification")
          .eq("before_image_path", job.before_image_path ?? "").eq("after_image_path", job.after_image_path ?? "").select("id").maybeSingle();
        if (error || !updated) throw new Error("The job changed. Refresh before checking it again.");
      }
      return parsed;
    } catch {
      return {
        result: "unable_to_verify",
        summary: "The AI visual check could not read these photos clearly.",
        observations: [],
      };
    }
  });
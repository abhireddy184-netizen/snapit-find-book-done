import { createServerFn } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";
import { streamText } from "ai";
import { SupportInput } from "./security-inputs";
import { createLovableAiGatewayProvider } from "./ai-gateway.server";
import {
  SUPPORT_SYSTEM_PROMPT,
  allowRequest,
  fallbackReply,
  languageInstruction,
  limitedReply,
} from "./support-chat.server";

/** Same model family the planner already uses through the existing gateway provider. */
const SUPPORT_MODEL = "google/gemini-3.7-flash";

export type SupportReply = {
  reply: string;
  /** "ai" = generated live; "faq" = scripted fallback; "limited" = rate limited. */
  source: "ai" | "faq" | "limited";
};

export const askSupport = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => SupportInput.parse(input))
  .handler(async ({ data }): Promise<SupportReply> => {
    const messages = data.messages;
    const last = messages.at(-1)?.content ?? "";
    const fallback = (): SupportReply => ({ source: "faq", reply: fallbackReply(last, data.lang) });
    const { currentUserId } = await import("./current-user.server");
    const userId = await currentUserId();
    // Public help remains available, but never spends credits without a current session.
    if (!userId) return fallback();
    const req = getRequest();
    const ip =
      req?.headers.get("cf-connecting-ip") ??
      req?.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
      "anon";
    const { allowAiShared } = await import("./ai-rate-limit.server");
    if (!allowRequest(ip) || !(await allowAiShared("support", userId))) {
      return { source: "limited", reply: limitedReply(data.lang) };
    }

    const key = process.env["LOVABLE_API_KEY"];
    if (!key) return fallback();

    try {
      const gateway = createLovableAiGatewayProvider(key);
      const result = streamText({
        model: gateway(SUPPORT_MODEL),
        system: `${SUPPORT_SYSTEM_PROMPT}\n\n${languageInstruction(data.lang)}`,
        messages,
        maxOutputTokens: 600,
        maxRetries: 0,
      });
      const text = (await result.text).trim();
      if (!text) return fallback();
      return { source: "ai", reply: text.slice(0, 2000) };
    } catch (error) {
      console.error("[support-chat] AI call failed; using FAQ fallback", error);
      return fallback();
    }
  });

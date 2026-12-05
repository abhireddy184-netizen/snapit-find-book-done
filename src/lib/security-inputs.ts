import { z } from "zod";

export const MAX_IMAGE_CHARS = 3_000_000;
export const MAX_AUDIO_CHARS = 8 * 1024 * 1024;
const base64 = /^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/;
export function validBase64(value: string): boolean {
  return value.length > 0 && base64.test(value);
}
/** Reject external/internal URLs, SVG and MIME spoofing before inference. */
export function validImageDataUrl(value: string): boolean {
  const match = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/.exec(value);
  if (!match?.[1] || !match[2] || !validBase64(match[2])) return false;
  const bytes = atob(match[2].slice(0, 32));
  if (match[1] === "image/jpeg") return bytes.startsWith("\xff\xd8\xff");
  if (match[1] === "image/png") return bytes.startsWith("\x89PNG\r\n\x1a\n");
  return bytes.startsWith("RIFF") && bytes.slice(8, 12) === "WEBP";
}
export const ImageDataUrl = z.string().min(20).max(MAX_IMAGE_CHARS).refine(validImageDataUrl, "Use a valid JPEG, PNG or WebP photo.");
export const SupportInput = z.object({
  messages: z.array(z.object({ role: z.literal("user"), content: z.string().trim().min(1).max(1000) }).strict()).min(1).max(10),
  lang: z.enum(["en", "es"]).default("en"),
}).strict();
export const AudioInput = z.object({
  audioDataBase64: z.string().min(100).max(MAX_AUDIO_CHARS).refine(validBase64, "Invalid audio encoding."),
  mimeType: z.string().max(100).regex(/^audio\/(?:mp4|m4a|x-m4a|webm|ogg|wav|x-wav|mpeg|mp3)(?:;\s*codecs=[a-z0-9.,-]+)?$/i).default("audio/mp4"),
}).strict();
/** Reject browser-normalized external redirects, escaped slashes and control characters. */
export function safeInternalPath(value: unknown): string | null {
  if (typeof value !== "string" || value.length > 2048 || !value.startsWith("/") || value.startsWith("//")) return null;
  let decoded: string;
  try { decoded = decodeURIComponent(value); } catch { return null; }
  const decodedPath = decoded.split(/[?#]/)[0] ?? "";
  if (/[\\\u0000-\u001f\u007f]/.test(decoded) || /\s/.test(decodedPath) || decoded.startsWith("//") || /%(?:2f|5c|0[0-9a-f]|1[0-9a-f]|7f)/i.test(decoded)) return null;
  const origin = "https://getpros.ai";
  try {
    const url = new URL(value, origin);
    if (url.origin !== origin || url.pathname.startsWith("/api/") || url.pathname.startsWith("/_serverFn/")) return null;
    return `${url.pathname}${url.search}${url.hash}`;
  } catch { return null; }
}
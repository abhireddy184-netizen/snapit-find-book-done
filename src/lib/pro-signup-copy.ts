/**
 * Pro signup (ProSignup.tsx) copy — every visible and accessibility string in
 * English and natural US Spanish. Browser-safe. Errors are stored as keys so a
 * language switch re-renders them in the chosen language.
 */
export type SignupLang = "en" | "es";

export const SIGNUP_LANGS: readonly SignupLang[] = ["en", "es"];
export const DEFAULT_SIGNUP_LANG: SignupLang = "en";

export type SignupErrorKey =
  | "missingContact"
  | "codeInvalid"
  | "startFailed"
  | "rateLimit"
  | "resendFailed";

export type SignupCopy = {
  langGroupLabel: string;
  langNames: Record<SignupLang, string>;
  tagline: string;
  offerDeadline: string;
  title: string;
  customerAccount: string;
  signOut: string;
  introStart: string;
  introSent: string;
  nameLabel: string;
  namePlaceholder: string;
  emailLabel: string;
  emailPlaceholder: string;
  phoneLabel: string;
  phonePlaceholder: string;
  consentBefore: string;
  terms: string;
  consentAnd: string;
  privacy: string;
  consentAfter: string;
  /** Screen-reader note on the Terms and Privacy links, which open in a new tab so the form keeps its entries. */
  opensNewTab: string;
  codeLabel: string;
  codePlaceholder: string;
  continue: string;
  verifyContinue: string;
  working: string;
  useAnotherEmail: string;
  resend: string;
  alreadyPro: string;
  resume: string;
  required: string;
  nameShort: string;
  invalidEmail: string;
  invalidPhone: string;
  consentRequired: string;
  errors: Record<SignupErrorKey, string>;
};

export const SIGNUP_COPY: Record<SignupLang, SignupCopy> = {
  en: {
    langGroupLabel: "Form language",
    langNames: { en: "English", es: "Español" },
    tagline: "Keep 100% of your first 3 jobs through Dec 31, 2026, then 85%. No lead fees.",
    offerDeadline: "Founding Pro offer ends Dec 31, 2026",
    title: "Join GetPros as a Pro",
    customerAccount:
      "Your signed-in account is a customer account. Sign out and use your Pro account to continue.",
    signOut: "Sign out",
    introStart: "Start with your contact details. Next: pick your services and service area — takes about 3 minutes.",
    introSent:
      "Open the secure sign-in link sent to your email. If your email includes a code, enter it below.",
    nameLabel: "Name",
    namePlaceholder: "Your full name",
    emailLabel: "Email",
    emailPlaceholder: "you@example.com",
    phoneLabel: "Phone number",
    phonePlaceholder: "(555) 123-4567",
    consentBefore: "I accept the ",
    terms: "Terms of Service",
    consentAnd: " and ",
    privacy: "Privacy Policy",
    consentAfter: ".",
    opensNewTab: " (opens in a new tab)",
    codeLabel: "Email code (if included)",
    codePlaceholder: "6-digit code",
    continue: "Continue",
    verifyContinue: "Verify & continue setup",
    working: "Please wait…",
    useAnotherEmail: "Use another email",
    resend: "Resend sign-in email",
    alreadyPro: "Already a Pro?",
    resume: "Resume your setup",
    required: "Please fill out this field.",
    nameShort: "Enter your full name.",
    invalidEmail: "Enter a valid email address.",
    invalidPhone: "Enter a valid phone number.",
    consentRequired: "Please accept the Terms of Service and Privacy Policy to continue.",
    errors: {
      missingContact:
        "Enter your name, email and phone number, and accept the Terms and Privacy Policy.",
      codeInvalid:
        "That code could not be verified. Use the secure sign-in link in your email or try again.",
      startFailed: "We could not start signup. Please try again.",
      rateLimit: "Too many attempts. Please wait a minute and try again.",
      resendFailed: "We could not resend the sign-in email. Please wait a moment and try again.",
    },
  },
  es: {
    langGroupLabel: "Idioma del formulario",
    langNames: { en: "English", es: "Español" },
    tagline: "Quédate con el 100% de tus primeros 3 trabajos hasta el 31 de diciembre de 2026; después, el 85%. Sin cargos por contactos.",
    offerDeadline: "La oferta de Pro fundador termina el 31 de diciembre de 2026",
    title: "Únete a GetPros como Pro",
    customerAccount:
      "Iniciaste sesión con una cuenta de cliente. Cierra sesión y usa tu cuenta de Pro para continuar.",
    signOut: "Cerrar sesión",
    introStart:
      "Empieza con tus datos de contacto. Siguiente: elige tus servicios y tu zona de servicio — toma unos 3 minutos.",
    introSent:
      "Abre el enlace seguro de inicio de sesión que enviamos a tu correo. Si el correo incluye un código, escríbelo abajo.",
    nameLabel: "Nombre",
    namePlaceholder: "Tu nombre completo",
    emailLabel: "Correo electrónico",
    emailPlaceholder: "tu@ejemplo.com",
    phoneLabel: "Número de teléfono",
    phonePlaceholder: "(555) 123-4567",
    consentBefore: "Acepto los ",
    terms: "Términos del servicio",
    consentAnd: " y la ",
    privacy: "Política de privacidad",
    consentAfter: ".",
    opensNewTab: " (se abre en una pestaña nueva)",
    codeLabel: "Código del correo (si lo incluye)",
    codePlaceholder: "Código de 6 dígitos",
    continue: "Continuar",
    verifyContinue: "Verificar y continuar",
    working: "Espera un momento…",
    useAnotherEmail: "Usar otro correo",
    resend: "Reenviar correo de inicio de sesión",
    alreadyPro: "¿Ya eres Pro?",
    resume: "Continúa con tu registro",
    required: "Completa este campo.",
    nameShort: "Escribe tu nombre completo.",
    invalidEmail: "Escribe un correo electrónico válido.",
    invalidPhone: "Escribe un número de teléfono válido.",
    consentRequired: "Acepta los Términos del servicio y la Política de privacidad para continuar.",
    errors: {
      missingContact:
        "Escribe tu nombre, correo y número de teléfono, y acepta los Términos y la Política de privacidad.",
      codeInvalid:
        "No pudimos verificar ese código. Usa el enlace seguro de inicio de sesión de tu correo o inténtalo de nuevo.",
      startFailed: "No pudimos iniciar el registro. Inténtalo de nuevo.",
      rateLimit: "Demasiados intentos. Espera un minuto y vuelve a intentarlo.",
      resendFailed:
        "No pudimos reenviar el correo de inicio de sesión. Espera un momento y vuelve a intentarlo.",
    },
  },
};

/** Same rule the form has always used before sending the sign-in email. */
export function isContactComplete(input: {
  name: string;
  email: string;
  phone: string;
  consent: boolean;
}): boolean {
  return (
    input.name.trim().length >= 2 &&
    /^\S+@\S+\.\S+$/.test(input.email.trim()) &&
    input.phone.replace(/\D/g, "").length >= 10 &&
    input.consent
  );
}

export type ContactField = "name" | "email" | "phone" | "consent";

/** Inline message for each missing or invalid contact field. Empty when the contact can be submitted. */
export function contactFieldErrors(
  input: { name: string; email: string; phone: string; consent: boolean },
  lang: SignupLang,
): Partial<Record<ContactField, string>> {
  const t = SIGNUP_COPY[lang];
  const errors: Partial<Record<ContactField, string>> = {};
  const name = input.name.trim();
  if (!name) errors.name = t.required;
  else if (name.length < 2) errors.name = t.nameShort;
  const email = input.email.trim();
  if (!email) errors.email = t.required;
  else if (!/^\S+@\S+\.\S+$/.test(email)) errors.email = t.invalidEmail;
  const digits = input.phone.replace(/\D/g, "");
  if (!input.phone.trim()) errors.phone = t.required;
  else if (digits.length < 10) errors.phone = t.invalidPhone;
  if (!input.consent) errors.consent = t.consentRequired;
  return errors;
}

/** A form error: a translatable key, or a raw service message (shown as-is in English). */
export type SignupError = { key: SignupErrorKey; raw?: string } | null;

export function toSignupError(err: unknown, fallback: SignupErrorKey): SignupError {
  const message = err instanceof Error ? err.message : "";
  const status = (err as { status?: number } | null)?.status;
  if (status === 429 || /rate limit|too many/i.test(message)) return { key: "rateLimit" };
  return { key: fallback, raw: message || undefined };
}

export function signupErrorText(error: SignupError, lang: SignupLang): string {
  if (!error) return "";
  // Service messages are English-only; Spanish shows the translated fallback.
  if (lang === "en" && error.raw) return error.raw;
  return SIGNUP_COPY[lang].errors[error.key];
}

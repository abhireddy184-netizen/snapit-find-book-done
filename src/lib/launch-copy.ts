import type { PreferredLanguage } from "./language-preference";

const COPY = {
  en: {
    langGroupLabel: "Waitlist language",
    title: "Something Great Is Coming Your Way!",
    description: (service: string) => `We're currently welcoming skilled professionals to our network. Be the first to know when ${service} becomes available in your area.`,
    duplicate: "You're already on the list!",
    saved: "You're on the list!",
    confirmation: (service: string, zip: string) => `Your request for ${service} in ${zip} is saved. We'll email you once when it becomes available.`,
    noBooking: "No booking was made and no payment was collected.",
    keepBrowsing: "Keep browsing",
    email: "Email",
    emailPlaceholder: "you@example.com",
    zip: "ZIP code",
    zipPlaceholder: "92131",
    service: "Service",
    consentBefore: "Yes, email me once when this service is available in my area. No marketing. See our ",
    privacy: "Privacy Policy",
    consentAfter: ".",
    notify: "Notify Me When Available",
    joinPro: "Join as a Pro",
    error: "We couldn't save your request. Check your details and try again.",
  },
  es: {
    langGroupLabel: "Idioma de la lista de espera",
    title: "¡Algo increíble está por llegar!",
    description: (service: string) => `Estamos incorporando profesionales calificados a nuestra red. Te avisaremos cuando ${service} esté disponible en tu área.`,
    duplicate: "¡Ya estás en la lista!",
    saved: "¡Estás en la lista!",
    confirmation: (service: string, zip: string) => `Guardamos tu solicitud para ${service} en ${zip}. Te enviaremos un correo cuando esté disponible.`,
    noBooking: "No se hizo ninguna reserva ni se cobró ningún pago.",
    keepBrowsing: "Seguir explorando",
    email: "Correo electrónico",
    emailPlaceholder: "tu@ejemplo.com",
    zip: "Código postal",
    zipPlaceholder: "92131",
    service: "Servicio",
    consentBefore: "Sí, envíenme un correo cuando este servicio esté disponible en mi área. Sin publicidad. Consulta nuestra ",
    privacy: "Política de privacidad",
    consentAfter: ".",
    notify: "Avísame cuando esté disponible",
    joinPro: "Regístrate como profesional",
    error: "No pudimos guardar tu solicitud. Revisa tus datos e inténtalo de nuevo.",
  },
} as const;

export function launchCopy(language: PreferredLanguage) {
  return COPY[language];
}

/** Keep server failures safe and useful in the selected language. */
export function launchErrorText(message: string, language: PreferredLanguage): string {
  if (language === "en") return message;
  const known: Record<string, string> = {
    "Choose a valid GetPros service.": "Elige un servicio válido de GetPros.",
    "We couldn't save that right now. Please try again later.": "No pudimos guardarlo en este momento. Inténtalo de nuevo más tarde.",
    "Too many tries. Please wait a minute and try again.": "Demasiados intentos. Espera un minuto e inténtalo de nuevo.",
    "Enter a valid 5-digit US ZIP code.": "Ingresa un código postal válido de 5 dígitos en EE. UU.",
    "We couldn't save that. Please try again.": "No pudimos guardarlo. Inténtalo de nuevo.",
  };
  return known[message] ?? COPY.es.error;
}

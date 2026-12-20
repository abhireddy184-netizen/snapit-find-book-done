import type { PreferredLanguage } from "./language-preference";

export type HeroCtaCopy = {
  label: Record<PreferredLanguage, string>;
};

export type HeroSlideCopy = {
  id: string;
  eyebrow: Record<PreferredLanguage, string>;
  title: Record<PreferredLanguage, string>;
  accent: Record<PreferredLanguage, string>;
  body: Record<PreferredLanguage, string>;
  titleLines?: Record<PreferredLanguage, readonly [string, string]>;
  customer?: Record<PreferredLanguage, string>;
  soon?: Record<PreferredLanguage, string>;
  service?: Record<PreferredLanguage, string>;
};

export const PROMO_UI_COPY = {
  joinPro: { en: "Join as a Pro", es: "Únete como Pro" },
  searchPlaceholder: { en: "Search for a service", es: "Buscar un servicio" },
  searchAction: { en: "Search", es: "Buscar" },
  proDashboard: { en: "Pro dashboard", es: "Panel Pro" },
} as const;

export const HERO_OFFER_COPY = {
  lead: {
    en: { before: "Keep ", highlight: "100%", after: " of your first 3 jobs · No lead fees" },
    es: { before: "Conserva el ", highlight: "100%", after: " de tus primeros 3 trabajos · Sin cargos por contactos" },
  },
  note: {
    en: "then 85%, valid through Dec 31, 2026",
    es: "después 85%, válido hasta el 31 de dic. de 2026",
  },
} as const;

export const HERO_SLIDE_COPY: HeroSlideCopy[] = [
  {
    id: "welcome-pros",
    eyebrow: { en: "Now welcoming pros across America", es: "Ahora aceptamos profesionales en EE. UU." },
    title: { en: "Your Skills. Your Business.", es: "Tus habilidades. Tu negocio." },
    titleLines: {
      en: ["Your Skills.", "Your Business."],
      es: ["Tus habilidades.", "Tu negocio."],
    },
    accent: { en: "Your Future.", es: "Tu futuro." },
    body: { en: "Set your services, hours and service area.", es: "Define tus servicios, horarios y área de servicio." },
    customer: { en: "I need a service", es: "Necesito un servicio" },
    soon: { en: "→ coming soon", es: "→ próximamente" },
    service: { en: "Plumbing", es: "Plomería" },
  },
  {
    id: "cleaning",
    eyebrow: { en: "Cleaning · Early access", es: "Limpieza · Acceso anticipado" },
    title: { en: "A spotless home,", es: "Un hogar impecable," },
    accent: { en: "starting with the right Pro", es: "empezando con el Pro indicado" },
    body: {
      en: "Explore standard, deep and move-out cleaning services. Customer booking is not open yet.",
      es: "Explora limpieza estándar, profunda y de mudanza. Las reservas de clientes aún no están abiertas.",
    },
  },
  {
    id: "plumbing",
    eyebrow: { en: "Plumbing · Early access", es: "Plomería · Acceso anticipado" },
    title: { en: "Leaks and clogs,", es: "Fugas y atascos," },
    accent: { en: "understood by GP", es: "entendidos por GP" },
    body: {
      en: "Try the photo demo for drains, faucets, water heaters and hidden leaks. No booking or payment is collected.",
      es: "Prueba la demo con foto para drenajes, llaves, calentadores y fugas ocultas. No se cobra reserva ni pago.",
    },
  },
  {
    id: "electrical",
    eyebrow: { en: "Electrical & HVAC · Early access", es: "Electricidad y HVAC · Acceso anticipado" },
    title: { en: "Power and comfort,", es: "Energía y confort," },
    accent: { en: "built with skilled Pros", es: "con Pros calificados" },
    body: {
      en: "Explore outlets, lighting, panels, AC repair and tune-ups while we welcome qualified technicians.",
      es: "Explora tomas, iluminación, paneles, reparación y mantenimiento de AC mientras damos la bienvenida a técnicos calificados.",
    },
  },
  {
    id: "beauty",
    eyebrow: { en: "Beauty at home · Early access", es: "Belleza en casa · Acceso anticipado" },
    title: { en: "Salon services,", es: "Servicios de salón," },
    accent: { en: "coming area by area", es: "llegando zona por zona" },
    body: {
      en: "Browse haircuts, color, nails, makeup and massage services. Join the Pro network or explore the GP demo.",
      es: "Explora cortes, color, uñas, maquillaje y masajes. Únete a la red de Pros o prueba la demo de GP.",
    },
  },
  {
    id: "auto",
    eyebrow: { en: "Auto & mobile · Early access", es: "Autos y servicio móvil · Acceso anticipado" },
    title: { en: "Car care that", es: "Cuidado del auto que" },
    accent: { en: "starts with local Pros", es: "empieza con Pros locales" },
    body: {
      en: "Explore detailing, oil changes, batteries and tires. Customer booking becomes available only after local activation.",
      es: "Explora detailing, cambios de aceite, baterías y llantas. Las reservas se habilitan solo después de la activación local.",
    },
  },
  {
    id: "founding-pros",
    eyebrow: { en: "Founding Pros offer", es: "Oferta para Pros fundadores" },
    title: { en: "Keep 100% of your", es: "Quédate con el 100% de tus" },
    accent: { en: "first 3 jobs", es: "primeros 3 trabajos" },
    body: {
      en: "Then keep 85%. No lead fees, free sign-up. Ends December 31, 2026.",
      es: "Después quédate con el 85%. Sin cargos por contactos, registro gratis. Termina el 31 de diciembre de 2026.",
    },
  },
];

export const HERO_CTA_COPY = {
  joinPro: { en: "Join as a Pro", es: "Únete como Pro" },
  exploreServices: { en: "Explore services", es: "Explorar servicios" },
  exploreCleaning: { en: "Explore cleaning", es: "Explorar limpieza" },
  tryDemo: { en: "Try the GP demo", es: "Probar la demo de GP" },
  exploreBeauty: { en: "Explore beauty", es: "Explorar belleza" },
  exploreAuto: { en: "Explore auto", es: "Explorar autos" },
  proSignupDetails: { en: "Pro sign-up details", es: "Detalles de registro Pro" },
} as const;

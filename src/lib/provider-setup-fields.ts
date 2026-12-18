/**
 * Field checks for the service area in Pro setup (ProviderSetup.tsx), shared by
 * the inline errors and missingSetupItems so both say the same thing. Rules
 * match provider-setup-schema.ts and the provider_profiles DB checks: a
 * 5-digit ZIP and a whole-number radius from 1 to 200 miles. Browser-safe, no
 * imports. Copy is English and US Spanish, kept in step.
 */
export type SetupFieldErrorKey = "zipFormat" | "radiusRange" | "radiusWhole";

export const SETUP_FIELD_ERRORS: Record<SetupFieldErrorKey, { en: string; es: string }> = {
  zipFormat: {
    en: "Enter a 5-digit US ZIP code.",
    es: "Escribe un código postal (ZIP) de EE. UU. de 5 dígitos.",
  },
  radiusRange: {
    en: "Enter a radius from 1 to 200 miles.",
    es: "Escribe un radio de 1 a 200 millas.",
  },
  radiusWhole: {
    en: "Use a whole number of miles, like 25.",
    es: "Usa un número entero de millas, por ejemplo 25.",
  },
};

export function serviceZipError(zip: string): SetupFieldErrorKey | null {
  return /^\d{5}$/.test(zip) ? null : "zipFormat";
}

export function serviceRadiusError(miles: number | null): SetupFieldErrorKey | null {
  if (miles == null || !Number.isFinite(miles) || miles < 1 || miles > 200) return "radiusRange";
  if (!Number.isInteger(miles)) return "radiusWhole";
  return null;
}

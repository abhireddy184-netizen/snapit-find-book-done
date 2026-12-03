export const PRO_WELCOME_STORAGE_KEY = "getpros:pro-welcome-dismissed-at";
export const PRO_WELCOME_DISMISSAL_MS = 24 * 60 * 60 * 1000;
export const PRO_WELCOME_DELAY_MS = 2_000;

type WelcomeEligibility = {
  pathname: string;
  isProvider: boolean;
  now: number;
  dismissedAt: number | null;
};

/** Homepage guests only; a dismissal suppresses the welcome for exactly 24 hours. */
export function shouldShowProWelcome({ pathname, isProvider, now, dismissedAt }: WelcomeEligibility): boolean {
  if (pathname !== "/" || isProvider) return false;
  if (dismissedAt === null || !Number.isFinite(dismissedAt)) return true;
  return now - dismissedAt >= PRO_WELCOME_DISMISSAL_MS;
}

export const PULSE_GREETING_KEY = "getpros-pulse-greeting-seen";

export type PulseGreetingStorage = Pick<Storage, "getItem" | "setItem">;

/** The teaser is eligible only until this browser has seen or dismissed it. */
export function shouldShowPulseGreeting(storage: PulseGreetingStorage): boolean {
  try {
    return storage.getItem(PULSE_GREETING_KEY) === null;
  } catch {
    return false;
  }
}

export function markPulseGreetingSeen(storage: PulseGreetingStorage): void {
  try {
    storage.setItem(PULSE_GREETING_KEY, "1");
  } catch {
    // The current dismissal still works when browser storage is unavailable.
  }
}

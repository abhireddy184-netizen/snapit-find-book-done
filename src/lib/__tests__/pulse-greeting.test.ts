import { describe, expect, it } from "vitest";
import { markPulseGreetingSeen, PULSE_GREETING_KEY, shouldShowPulseGreeting } from "../pulse-greeting";

function memoryStorage() {
  const values = new Map<string, string>();
  return {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => { values.set(key, value); },
  };
}

describe("Pulse first-visit greeting", () => {
  it("shows once, then stays dismissed after it is shown or closed", () => {
    const storage = memoryStorage();
    expect(shouldShowPulseGreeting(storage)).toBe(true);
    markPulseGreetingSeen(storage);
    expect(storage.getItem(PULSE_GREETING_KEY)).toBe("1");
    expect(shouldShowPulseGreeting(storage)).toBe(false);
  });

  it("does not show or throw when browser storage is unavailable", () => {
    const storage = {
      getItem: () => { throw new Error("blocked"); },
      setItem: () => { throw new Error("blocked"); },
    };
    expect(shouldShowPulseGreeting(storage)).toBe(false);
    expect(() => markPulseGreetingSeen(storage)).not.toThrow();
  });
});

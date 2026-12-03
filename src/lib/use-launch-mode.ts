import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { getLaunchMode } from "@/lib/launch.functions";
import type { LaunchMode } from "@/lib/launch-eligibility";

/** Public launch mode only; failures remain closed to new customer bookings. */
export function useLaunchMode(): { mode: LaunchMode | null; loading: boolean } {
  const read = useServerFn(getLaunchMode);
  const [state, setState] = useState<{ mode: LaunchMode | null; loading: boolean }>({ mode: null, loading: true });
  useEffect(() => {
    let active = true;
    read()
      .then((r) => { if (active) setState({ mode: r.mode, loading: false }); })
      .catch(() => { if (active) setState({ mode: "prelaunch", loading: false }); });
    return () => { active = false; };
  }, [read]);
  return state;
}

import { useCallback, useState } from "react";
import { fetchConditions } from "../../core/conditions";
import { kmBetween, type LatLng } from "../../core/geo";
import { checkRoute, samplePoints, windowHours, type RouteCheck } from "../../core/route";
import type { Craft } from "../../core/safety";
import { CONDITIONS_PROXY, SUPABASE_PUBLISHABLE_KEY } from "../../lib/config";

const SOURCE = { proxyUrl: CONDITIONS_PROXY, apiKey: SUPABASE_PUBLISHABLE_KEY };

type State = { status: "idle" } | { status: "loading" } | { status: "error" } | { status: "ready"; check: RouteCheck; hours: number; key: string };

/** Wind and waves along the way to a destination, judged for the chosen craft. */
export function useRouteCheck() {
  const [state, setState] = useState<State>({ status: "idle" });
  const run = useCallback(async (from: LatLng, to: LatLng, craft: Craft) => {
    setState({ status: "loading" });
    try {
      const pts = samplePoints(from, to);
      const series = await Promise.all(pts.map((p) => fetchConditions(p, { days: 2, source: SOURCE })));
      const hours = windowHours(kmBetween(from, to), craft);
      const check = checkRoute(series, pts, new Date(), hours, craft);
      setState({ status: "ready", check, hours, key: `${to.lat},${to.lng},${craft}` });
    } catch {
      setState({ status: "error" });
    }
  }, []);
  const reset = useCallback(() => setState({ status: "idle" }), []);
  return { state, run, reset };
}

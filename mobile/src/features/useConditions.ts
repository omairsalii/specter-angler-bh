import { useCallback, useEffect, useRef, useState } from "react";
import { fetchConditions, type Row } from "../core/conditions";
import { scoreAll, type Scored } from "../core/score";
import { usePlace } from "./place";
import { refreshWindowAlerts } from "./now/AlertsCard";
import { updateWidget } from "../widget/update";
import { CONDITIONS_PROXY, SUPABASE_PUBLISHABLE_KEY } from "../lib/config";
import { tt } from "../i18n";

const SOURCE = { proxyUrl: CONDITIONS_PROXY, apiKey: SUPABASE_PUBLISHABLE_KEY };

type State =
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "ready"; rows: Row[]; scored: Scored[]; at: number };

export function useConditions() {
  const { place, craft } = usePlace();
  const craftRef = useRef(craft);
  craftRef.current = craft;
  const [state, setState] = useState<State>({ status: "loading" });

  const load = useCallback(async () => {
    setState({ status: "loading" });
    try {
      const rows = await fetchConditions(place, { tideOffsetMin: place.tideOffsetMin, days: 7, source: SOURCE });
      const scored = scoreAll(rows, place.lat, place.lng);
      setState({ status: "ready", rows, scored, at: Date.now() });
      refreshWindowAlerts(scored, craftRef.current, place.name).catch(() => undefined);
      updateWidget(place.name, rows, scored, craftRef.current).catch(() => undefined);
    } catch {
      setState({ status: "error", message: tt("تعذر جلب حالة البحر. تأكد من الاتصال ثم أعد المحاولة.") });
    }
  }, [place]);

  useEffect(() => {
    load();
  }, [load]);

  return { state, reload: load, place };
}

/** The scored hour that contains "now". */
export function currentHour(scored: Scored[], now = Date.now()): Scored | null {
  let best: Scored | null = null;
  for (const s of scored) if (+s.row.t <= now) best = s;
  return best ?? scored[0] ?? null;
}

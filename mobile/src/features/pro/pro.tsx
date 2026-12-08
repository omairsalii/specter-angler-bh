import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { router } from "expo-router";
import { PRO_ENFORCED } from "../../lib/config";
import { identify, onProChange, proStatus } from "../../lib/purchases";
import { supabase } from "../../lib/supabase";

/** What the subscription adds. Safety (MOB, emergency numbers, anchor alarm, trip plan) is always free. */
export type ProFeature = "days" | "offline" | "depth" | "insights";

type Ctx = { isPro: boolean; unlocked: boolean; gate: (f: ProFeature) => boolean };
const ProCtx = createContext<Ctx>({ isPro: false, unlocked: true, gate: () => true });

export function ProProvider({ children }: { children: ReactNode }) {
  const [isPro, setPro] = useState(false);
  useEffect(() => {
    proStatus().then(setPro);
    const off = onProChange(setPro);
    const { data } = supabase.auth.onAuthStateChange((_e, s) => {
      identify(s?.user.id ?? null).then(() => proStatus().then(setPro));
    });
    return () => {
      off();
      data.subscription.unsubscribe();
    };
  }, []);
  const unlocked = !PRO_ENFORCED || isPro;
  /** True if the feature may be used now; otherwise opens the subscription page. */
  const gate = useCallback(
    (f: ProFeature) => {
      if (unlocked) return true;
      router.navigate({ pathname: "/pro", params: { f } });
      return false;
    },
    [unlocked],
  );
  const v = useMemo(() => ({ isPro, unlocked, gate }), [isPro, unlocked, gate]);
  return <ProCtx.Provider value={v}>{children}</ProCtx.Provider>;
}

export const usePro = () => useContext(ProCtx);

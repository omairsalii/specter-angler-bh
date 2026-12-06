// The place every screen is looking at: one of the angler's spots, or the default.
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { DEFAULT_POINT } from "../lib/config";
import { spotsStore, tideCalStore, type Spot } from "../lib/local";

type Place = { name: string; lat: number; lng: number; spotId?: string; tideOffsetMin: number };

type Ctx = {
  place: Place;
  spots: Spot[];
  choose: (s: Spot | null) => void;
  reloadSpots: () => Promise<void>;
};

const PlaceCtx = createContext<Ctx | null>(null);

export function PlaceProvider({ children }: { children: ReactNode }) {
  const [spots, setSpots] = useState<Spot[]>([]);
  const [place, setPlace] = useState<Place>({ ...DEFAULT_POINT, tideOffsetMin: 0 });

  const reloadSpots = useCallback(async () => setSpots(await spotsStore.all()), []);
  useEffect(() => {
    reloadSpots();
  }, [reloadSpots]);

  const choose = useCallback((s: Spot | null) => {
    if (!s) return setPlace({ ...DEFAULT_POINT, tideOffsetMin: 0 });
    tideCalStore.offsetAt(s.lat, s.lng).then((off) =>
      setPlace({ name: s.name, lat: s.lat, lng: s.lng, spotId: s.id, tideOffsetMin: off }),
    );
  }, []);

  const value = useMemo(() => ({ place, spots, choose, reloadSpots }), [place, spots, choose, reloadSpots]);
  return <PlaceCtx.Provider value={value}>{children}</PlaceCtx.Provider>;
}

export function usePlace() {
  const c = useContext(PlaceCtx);
  if (!c) throw new Error("usePlace outside PlaceProvider");
  return c;
}

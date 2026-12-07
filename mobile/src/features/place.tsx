// The place every screen is looking at: one of the angler's spots, or the default.
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { DEFAULT_POINT } from "../lib/config";
import { spotsStore, tideCalStore, type Spot } from "../lib/local";
import AsyncStorage from "@react-native-async-storage/async-storage";
import type { Craft } from "../core/safety";

type Place = { name: string; lat: number; lng: number; spotId?: string; tideOffsetMin: number };

type Ctx = {
  place: Place;
  spots: Spot[];
  choose: (s: Spot | null) => void;
  reloadSpots: () => Promise<void>;
  craft: Craft;
  setCraft: (c: Craft) => void;
};

const PlaceCtx = createContext<Ctx | null>(null);

export function PlaceProvider({ children }: { children: ReactNode }) {
  const [spots, setSpots] = useState<Spot[]>([]);
  const [place, setPlace] = useState<Place>({ ...DEFAULT_POINT, tideOffsetMin: 0 });

  const reloadSpots = useCallback(async () => setSpots(await spotsStore.all()), []);

  // How the angler goes out (shore, boat, jet ski, kayak): remembered on the device.
  const [craft, setCraftState] = useState<Craft>("shore");
  useEffect(() => {
    AsyncStorage.getItem("sa.craft").then((c) => {
      if (c === "shore" || c === "boat" || c === "yacht" || c === "jetski" || c === "kayak") setCraftState(c);
    });
  }, []);
  const setCraft = useCallback((c: Craft) => {
    setCraftState(c);
    AsyncStorage.setItem("sa.craft", c);
  }, []);
  useEffect(() => {
    reloadSpots();
  }, [reloadSpots]);

  const choose = useCallback((s: Spot | null) => {
    if (!s) return setPlace({ ...DEFAULT_POINT, tideOffsetMin: 0 });
    tideCalStore.offsetAt(s.lat, s.lng).then((off) =>
      setPlace({ name: s.name, lat: s.lat, lng: s.lng, spotId: s.id, tideOffsetMin: off }),
    );
  }, []);

  const value = useMemo(() => ({ place, spots, choose, reloadSpots, craft, setCraft }), [place, spots, choose, reloadSpots, craft, setCraft]);
  return <PlaceCtx.Provider value={value}>{children}</PlaceCtx.Provider>;
}

export function usePlace() {
  const c = useContext(PlaceCtx);
  if (!c) throw new Error("usePlace outside PlaceProvider");
  return c;
}

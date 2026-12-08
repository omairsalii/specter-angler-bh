import { useCallback, useEffect, useRef, useState } from "react";
import * as Location from "expo-location";

export type Me = { lat: number; lng: number; accuracy: number | null; heading: number | null; speedKn: number | null };
type Status = "off" | "asking" | "denied" | "on" | "error";

/** Live position while the map is open. Foreground only: we never track in the background. */
export function useMyLocation() {
  const [status, setStatus] = useState<Status>("off");
  const [me, setMe] = useState<Me | null>(null);
  const sub = useRef<Location.LocationSubscription | null>(null);
  const hsub = useRef<Location.LocationSubscription | null>(null);
  /** Compass heading (where the phone's top points), for when the boat is still. */
  const [compass, setCompass] = useState<number | null>(null);

  const stop = useCallback(() => {
    sub.current?.remove();
    sub.current = null;
    hsub.current?.remove();
    hsub.current = null;
    setStatus("off");
  }, []);

  const start = useCallback(async () => {
    if (sub.current) return true;
    setStatus("asking");
    try {
      const perm = await Location.requestForegroundPermissionsAsync();
      if (!perm.granted) {
        setStatus("denied");
        return false;
      }
      sub.current = await Location.watchPositionAsync(
        { accuracy: Location.Accuracy.High, distanceInterval: 5, timeInterval: 2000 },
        (p) =>
          setMe({
            lat: p.coords.latitude,
            lng: p.coords.longitude,
            accuracy: p.coords.accuracy ?? null,
            heading: p.coords.heading != null && p.coords.heading >= 0 ? p.coords.heading : null,
            speedKn: p.coords.speed != null && p.coords.speed >= 0 ? p.coords.speed * 1.94384 : null,
          }),
      );
      setStatus("on");
      try {
        hsub.current = await Location.watchHeadingAsync((h) => {
          const v = h.trueHeading >= 0 ? h.trueHeading : h.magHeading;
          if (v >= 0) setCompass((c) => (c == null || Math.abs(((v - c + 540) % 360) - 180) >= 4 ? Math.round(v) : c));
        });
      } catch {
        /* no compass on this device or on the web */
      }
      return true;
    } catch {
      setStatus("error");
      return false;
    }
  }, []);

  useEffect(
    () => () => {
      sub.current?.remove();
      hsub.current?.remove();
    },
    [],
  );
  return { status, me, compass, start, stop };
}

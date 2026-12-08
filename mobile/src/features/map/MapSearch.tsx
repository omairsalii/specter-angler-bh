import { useEffect, useRef, useState } from "react";
import { ActivityIndicator, Keyboard, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import Svg, { Circle, Line } from "react-native-svg";
import { fmtDM } from "../../core/nav";
import { parseCoords, photonHits, photonUrl, type Hit } from "../../core/search";
import type { LatLng } from "../../core/geo";
import type { Spot } from "../../lib/local";
import { tap } from "../../components/ui";
import { C, F } from "../../theme";

const norm = (s: string) => s.toLowerCase().replace(/[أإآ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي").trim();

/** Search bar over the map: your spots, typed coordinates, and places from OpenStreetMap. */
export function MapSearch({ spots, near, onPick }: { spots: Spot[]; near?: LatLng; onPick: (h: Hit & { spotId?: string }) => void }) {
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const [places, setPlaces] = useState<Hit[]>([]);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState(false);
  const ctl = useRef<AbortController | null>(null);

  const coords = parseCoords(q);
  const mine = q.trim().length < 1 ? [] : spots.filter((s) => norm(s.name).includes(norm(q))).slice(0, 5);

  useEffect(() => {
    ctl.current?.abort();
    setErr(false);
    if (coords || q.trim().length < 2) {
      setPlaces([]);
      setBusy(false);
      return;
    }
    const c = new AbortController();
    ctl.current = c;
    setBusy(true);
    const t = setTimeout(() => {
      fetch(photonUrl(q.trim(), near), { signal: c.signal })
        .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
        .then((j) => setPlaces(photonHits(j)))
        .catch((e) => {
          if ((e as Error).name !== "AbortError") setErr(true);
        })
        .finally(() => !c.signal.aborted && setBusy(false));
    }, 400);
    return () => {
      clearTimeout(t);
      c.abort();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q]);

  const pick = (h: Hit & { spotId?: string }) => {
    tap();
    Keyboard.dismiss();
    setOpen(false);
    setQ(h.name);
    onPick(h);
  };
  const clear = () => {
    setQ("");
    setPlaces([]);
  };

  const showList = open && q.trim().length > 0;
  return (
    <View>
      <View style={st.bar}>
        <Svg width={18} height={18} viewBox="0 0 24 24">
          <Circle cx={10.5} cy={10.5} r={6.5} stroke={C.mute as string} strokeWidth={2.2} fill="none" />
          <Line x1={15.5} y1={15.5} x2={21} y2={21} stroke={C.mute as string} strokeWidth={2.2} strokeLinecap="round" />
        </Svg>
        <TextInput
          style={st.in}
          value={q}
          onChangeText={(t) => { setQ(t); setOpen(true); }}
          onFocus={() => setOpen(true)}
          placeholder="ابحث عن مكان أو نقطة أو إحداثيات"
          placeholderTextColor={C.mute}
          returnKeyType="search"
          onSubmitEditing={() => {
            const first = coords ? { name: fmtDM(coords), sub: "إحداثيات", ...coords, kind: "coords" as const } : mine[0] ? { name: mine[0].name, sub: "نقطتي", lat: mine[0].lat, lng: mine[0].lng, kind: "spot" as const, spotId: mine[0].id } : places[0];
            if (first) pick(first);
          }}
          accessibilityLabel="بحث في الخريطة"
        />
        {busy && <ActivityIndicator size="small" color={C.accent as string} />}
        {q.length > 0 && (
          <Pressable onPress={clear} hitSlop={10} accessibilityRole="button" accessibilityLabel="مسح">
            <Text style={st.x}>×</Text>
          </Pressable>
        )}
      </View>
      {showList && (
        <ScrollView style={st.list} keyboardShouldPersistTaps="handled">
          {coords && <Row t={fmtDM(coords)} s="انتقل إلى هذه الإحداثيات" on={() => pick({ name: fmtDM(coords), sub: "إحداثيات", ...coords, kind: "coords" })} />}
          {mine.map((s) => (
            <Row key={s.id} t={s.name} s="من نقاطي" gold on={() => pick({ name: s.name, sub: "نقطتي", lat: s.lat, lng: s.lng, kind: "spot", spotId: s.id })} />
          ))}
          {places.map((h, i) => (
            <Row key={`${h.name}${i}`} t={h.name} s={h.sub} on={() => pick(h)} />
          ))}
          {!busy && !coords && !mine.length && !places.length && q.trim().length >= 2 && (
            <Text style={st.empty}>{err ? "تعذر البحث الآن. تأكد من الإنترنت، أو اكتب الإحداثيات." : "لا نتائج. جرب اسما آخر أو بالإنجليزية."}</Text>
          )}
          <Text style={st.credit}>الأماكن من OpenStreetMap عبر Photon</Text>
        </ScrollView>
      )}
    </View>
  );
}

const Row = ({ t, s, on, gold }: { t: string; s: string; on: () => void; gold?: boolean }) => (
  <Pressable onPress={on} style={({ pressed }) => [st.row, pressed && { backgroundColor: C.cardHi }]} accessibilityRole="button">
    <Text style={[st.rowT, gold && { color: C.accent }]} numberOfLines={1}>{t}</Text>
    {!!s && <Text style={st.rowS} numberOfLines={1}>{s}</Text>}
  </Pressable>
);

const st = StyleSheet.create({
  bar: { flexDirection: "row", alignItems: "center", gap: 8, backgroundColor: C.card, borderColor: C.line, borderWidth: 1, borderRadius: 999, paddingHorizontal: 14, height: 46 },
  in: { flex: 1, color: C.text, fontFamily: F.reg, fontSize: 15, textAlign: "right", paddingVertical: 0 },
  x: { color: C.mute, fontSize: 22, lineHeight: 24, paddingHorizontal: 2 },
  list: { marginTop: 6, maxHeight: 320, backgroundColor: C.card, borderColor: C.line, borderWidth: 1, borderRadius: 18 },
  row: { paddingVertical: 10, paddingHorizontal: 14, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: C.line },
  rowT: { color: C.text, fontFamily: F.semi, fontSize: 15, textAlign: "left" },
  rowS: { color: C.mute, fontFamily: F.reg, fontSize: 12, textAlign: "left" },
  empty: { color: C.mute, fontFamily: F.reg, fontSize: 13, padding: 14, textAlign: "left" },
  credit: { color: C.mute, fontFamily: F.reg, fontSize: 10, paddingHorizontal: 14, paddingVertical: 8, textAlign: "left" },
});

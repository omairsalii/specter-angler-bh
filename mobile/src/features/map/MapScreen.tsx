import { useEffect, useMemo, useState } from "react";
import { Linking, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { router } from "expo-router";
import { Button } from "../../components/ui";
import { spotsStore } from "../../lib/local";
import { tideModelFor } from "../../core/tide";
import { drivingUrl, guidance } from "../../core/nav";
import { C } from "../../theme";
import { usePlace } from "../place";
import SpotMap from "./SpotMap";
import { RouteCard } from "./RouteCard";
import { useMyLocation } from "./useMyLocation";

export function MapScreen() {
  const insets = useSafeAreaInsets();
  const { spots, place, choose, reloadSpots } = usePlace();
  const loc = useMyLocation();
  const [pending, setPending] = useState<{ lat: number; lng: number } | null>(null);
  const [selected, setSelected] = useState<string | undefined>(place.spotId);
  // Guidance target: a saved spot or any point tapped on the map.
  const [navTo, setNavTo] = useState<{ lat: number; lng: number; name: string; spotId?: string } | null>(null);
  const [name, setName] = useState("");
  const [seamarks, setSeamarks] = useState(true);
  const [depth, setDepth] = useState(false);
  const [focus, setFocus] = useState<{ lat: number; lng: number; key: string } | null>(null);
  const [fit, setFit] = useState<{ a: { lat: number; lng: number }; b: { lat: number; lng: number }; key: string } | null>(null);
  const [fitPending, setFitPending] = useState(false);
  const sel = useMemo(() => spots.find((s) => s.id === selected), [spots, selected]);
  const navSpot = navTo;
  const g = navSpot && loc.me ? guidance(loc.me, navSpot) : null;

  // First fix after pressing "my location": centre on it once.
  const [wantCentre, setWantCentre] = useState(false);
  useEffect(() => {
    if (wantCentre && loc.me) {
      setFocus({ lat: loc.me.lat, lng: loc.me.lng, key: "me" + Date.now() });
      setWantCentre(false);
    }
  }, [wantCentre, loc.me]);

  const myLocation = async () => {
    if (loc.me) return setFocus({ lat: loc.me.lat, lng: loc.me.lng, key: "me" + Date.now() });
    if (await loc.start()) setWantCentre(true);
  };

  const startNav = async (to: { lat: number; lng: number; name: string; spotId?: string }) => {
    if (!(await loc.start())) return;
    setNavTo(to);
    setSelected(undefined);
    setPending(null);
    setFitPending(true);
  };
  // Once we know where the angler is, show both ends of the trip; after that the map follows the angler.
  useEffect(() => {
    if (fitPending && navSpot && loc.me) {
      setFit({ a: loc.me, b: navSpot, key: "fit" + Date.now() });
      setFitPending(false);
    }
  }, [fitPending, navSpot, loc.me]);

  const save = async () => {
    if (!pending) return;
    const s = await spotsStore.add({ name: name.trim() || `نقطة ${spots.length + 1}`, ...pending });
    await reloadSpots();
    setPending(null);
    setName("");
    setSelected(s.id);
    choose(s);
  };

  return (
    <View style={st.wrap}>
      <SpotMap
        spots={spots}
        selectedId={navTo?.spotId ?? selected}
        pending={pending ?? (navTo && !navTo.spotId ? navTo : null)}
        seamarks={seamarks}
        depth={depth}
        focus={focus}
        me={loc.me}
        route={navSpot && loc.me ? { from: loc.me, to: navSpot } : null}
        follow={!!navSpot && !fitPending && !!fit}
        fit={fit}
        onPressMap={(p) => {
          if (navSpot) return;
          setSelected(undefined);
          setPending(p);
        }}
        onPressSpot={(id) => {
          if (navSpot) return;
          setPending(null);
          setSelected(id);
        }}
      />

      <View style={[st.top, { top: insets.top + 10 }]} pointerEvents="box-none">
        <Pressable onPress={() => setSeamarks((v) => !v)} style={[st.pill, seamarks && st.pillOn]} accessibilityRole="switch" accessibilityState={{ checked: seamarks }}>
          <Text style={[st.pillT, seamarks && { color: "#04121c" }]}>العلامات البحرية</Text>
        </Pressable>
        <Pressable onPress={() => setDepth((v) => !v)} style={[st.pill, depth && st.pillOn]} accessibilityRole="switch" accessibilityState={{ checked: depth }}>
          <Text style={[st.pillT, depth && { color: "#04121c" }]}>الأعماق</Text>
        </Pressable>
        <Pressable onPress={myLocation} style={[st.pill, loc.status === "on" && st.pillOn]} accessibilityRole="button" accessibilityLabel="موقعي">
          <Text style={[st.pillT, loc.status === "on" && { color: "#04121c" }]}>{loc.status === "asking" ? "..." : "📍 موقعي"}</Text>
        </Pressable>
      </View>

      {loc.status === "denied" && !navSpot && (
        <View style={[st.toast, { top: insets.top + 60 }]}>
          <Text style={st.toastT}>اسمح للتطبيق بمعرفة موقعك من إعدادات الجوال لاستعمال موقعي والتوجيه.</Text>
        </View>
      )}

      {navSpot && (
        <View style={st.sheet}>
          <Text style={st.title}>إلى {navSpot.name}</Text>
          {!g && <Text style={st.hint}>أحدد موقعك...</Text>}
          {g && !g.arrived && (
            <>
              <Text style={st.big}>{g.text}</Text>
              <Text style={st.note}>
                {g.nm >= 0.5 ? `${g.nm.toFixed(1)} ميل بحري · ` : ""}
                {loc.me?.speedKn != null && loc.me.speedKn > 1 ? `سرعتك ${loc.me.speedKn.toFixed(1)} عقدة` : "اتبع الخط الأصفر"}
              </Text>
            </>
          )}
          {g?.arrived && <Text style={[st.big, { color: C.good }]}>وصلت إلى نقطتك ✓</Text>}
          {g && !g.arrived && <RouteCard from={loc.me} to={navSpot} />}
          <Pressable onPress={() => router.navigate({ pathname: "/trip", params: { lat: String(navSpot.lat), lng: String(navSpot.lng), name: navSpot.name } })} accessibilityRole="link">
            <Text style={st.link}>📝 أرسل خطة الرحلة لأهلك</Text>
          </Pressable>
          <View style={st.row}>
            <View style={{ flex: 1 }}>
              <Button title="طريق السيارة" kind="ghost" onPress={() => Linking.openURL(drivingUrl(navSpot))} />
            </View>
            <View style={{ flex: 1 }}>
              <Button title="إنهاء" onPress={() => setNavTo(null)} />
            </View>
          </View>
          <Text style={st.note}>للإرشاد فقط، وليس بديلا عن أدوات الملاحة البحرية المعتمدة.</Text>
        </View>
      )}

      {!navSpot && !pending && !sel && (
        <View style={st.sheet}>
          <Text style={st.hint}>اضغط على الخريطة في أي مكان لتضيف نقطة صيد خاصة بك.</Text>
          {depth && <Text style={st.note}>الأعماق من GEBCO: الأزرق الأغمق أعمق. للإرشاد فقط، وليست خريطة ملاحية.</Text>}
          {loc.me && (
            <Pressable onPress={() => setPending({ lat: loc.me!.lat, lng: loc.me!.lng })} accessibilityRole="button">
              <Text style={st.link}>📍 احفظ موقعي الحالي نقطة</Text>
            </Pressable>
          )}
          <Pressable onPress={() => router.navigate("/spots")} accessibilityRole="link">
            <Text style={st.link}>إدارة نقاطي ({spots.length})</Text>
          </Pressable>
          {spots.length > 0 && (
            <View style={st.chips}>
              {spots.slice(0, 6).map((s) => (
                <Pressable key={s.id} style={st.chip} onPress={() => { setSelected(s.id); setFocus({ lat: s.lat, lng: s.lng, key: s.id + Date.now() }); }}>
                  <Text style={st.chipT}>{s.name}</Text>
                </Pressable>
              ))}
            </View>
          )}
        </View>
      )}

      {!navSpot && pending && (
        <View style={st.sheet}>
          <Text style={st.title}>نقطة جديدة</Text>
          <Text style={st.coords}>{pending.lat.toFixed(5)}, {pending.lng.toFixed(5)}</Text>
          {!tideModelFor(pending) && <Text style={st.note}>لا تتوفر أوقات المد لهذه النقطة، وقد تكون على اليابسة. التقييم يعمل في كل مكان.</Text>}
          <TextInput style={st.in} placeholder="اسم النقطة (للحفظ)" placeholderTextColor={C.mute} value={name} onChangeText={setName} />
          {loc.me && <Text style={st.note}>{guidance(loc.me, pending).text} من موقعك</Text>}
          <RouteCard from={loc.me} to={{ ...pending, name: name.trim() || "النقطة المحددة" }} />
          <View style={st.row}>
            <View style={{ flex: 1 }}><Button title="احفظ نقطتي" onPress={save} /></View>
            <View style={{ flex: 1 }}>
              <Button title="🧭 انطلق إليها" kind="ghost" onPress={() => startNav({ ...pending, name: name.trim() || "النقطة المحددة" })} />
            </View>
          </View>
          <Pressable onPress={() => setPending(null)} accessibilityRole="button"><Text style={st.link}>إلغاء</Text></Pressable>
          <Text style={st.note}>الحفظ على جهازك فقط، ولا يراها أحد. ويمكنك الانطلاق إليها دون حفظها.</Text>
        </View>
      )}

      {!navSpot && sel && !pending && (
        <View style={st.sheet}>
          <Text style={st.title}>{sel.name}</Text>
          <Text style={st.coords}>{sel.lat.toFixed(5)}, {sel.lng.toFixed(5)}</Text>
          {loc.me && <Text style={st.note}>{guidance(loc.me, sel).text} من موقعك</Text>}
          <RouteCard from={loc.me} to={sel} />
          <Button title="🧭 انطلق إليها" onPress={() => startNav({ lat: sel.lat, lng: sel.lng, name: sel.name, spotId: sel.id })} />
          <View style={st.row}>
            <View style={{ flex: 1 }}>
              <Button title="تقييم الصيد هنا" kind="ghost" onPress={() => { choose(sel); router.navigate("/"); }} />
            </View>
            <View style={{ flex: 1 }}>
              <Button title="المد هنا" kind="ghost" onPress={() => { choose(sel); router.navigate("/tide"); }} />
            </View>
          </View>
          <Pressable onPress={() => setSelected(undefined)} accessibilityRole="button"><Text style={st.link}>إغلاق</Text></Pressable>
        </View>
      )}
    </View>
  );
}

const st = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: C.bg },
  top: { position: "absolute", end: 12, flexDirection: "row", gap: 8 },
  pill: { backgroundColor: C.card, borderColor: C.line, borderWidth: 1, borderRadius: 999, paddingVertical: 8, paddingHorizontal: 12 },
  pillOn: { backgroundColor: C.accent, borderColor: C.accent },
  pillT: { color: C.text, fontWeight: "600" },
  toast: { position: "absolute", start: 12, end: 12, backgroundColor: C.card, borderRadius: 12, padding: 10, borderWidth: 1, borderColor: C.line },
  toastT: { color: C.text, fontSize: 13, textAlign: "left" },
  sheet: {
    position: "absolute", start: 12, end: 12, bottom: 12, backgroundColor: C.card, borderRadius: 18,
    borderWidth: 1, borderColor: C.line, padding: 16, gap: 8,
  },
  hint: { color: C.text, fontSize: 15, textAlign: "left" },
  link: { color: C.accent, fontSize: 14, fontWeight: "600", textAlign: "left" },
  title: { color: C.text, fontSize: 18, fontWeight: "700", textAlign: "left" },
  big: { color: C.text, fontSize: 22, fontWeight: "800", textAlign: "left" },
  coords: { color: C.mute, fontSize: 13, textAlign: "left", writingDirection: "ltr" },
  note: { color: C.mute, fontSize: 13, textAlign: "left" },
  in: { backgroundColor: C.bg, color: C.text, borderWidth: 1, borderColor: C.line, borderRadius: 12, padding: 12, fontSize: 15, textAlign: "right" },
  row: { flexDirection: "row", gap: 8 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  chip: { backgroundColor: C.cardHi, borderRadius: 999, paddingVertical: 6, paddingHorizontal: 12 },
  chipT: { color: C.text, fontSize: 13 },
});

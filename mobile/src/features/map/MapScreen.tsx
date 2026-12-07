import { useMemo, useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { router } from "expo-router";
import { Button } from "../../components/ui";
import { spotsStore } from "../../lib/local";
import { stationFor } from "../../core/tide";
import { C } from "../../theme";
import { usePlace } from "../place";
import SpotMap from "./SpotMap";

export function MapScreen() {
  const insets = useSafeAreaInsets();
  const { spots, place, choose, reloadSpots } = usePlace();
  const [pending, setPending] = useState<{ lat: number; lng: number } | null>(null);
  const [selected, setSelected] = useState<string | undefined>(place.spotId);
  const [name, setName] = useState("");
  const [seamarks, setSeamarks] = useState(true);
  const [focus, setFocus] = useState<{ lat: number; lng: number; key: string } | null>(null);
  const sel = useMemo(() => spots.find((s) => s.id === selected), [spots, selected]);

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
        selectedId={selected}
        pending={pending}
        seamarks={seamarks}
        focus={focus}
        onPressMap={(p) => {
          setSelected(undefined);
          setPending(p);
        }}
        onPressSpot={(id) => {
          setPending(null);
          setSelected(id);
        }}
      />

      <View style={[st.top, { top: insets.top + 10 }]} pointerEvents="box-none">
        <Pressable onPress={() => setSeamarks((v) => !v)} style={[st.pill, seamarks && st.pillOn]} accessibilityRole="switch" accessibilityState={{ checked: seamarks }}>
          <Text style={[st.pillT, seamarks && { color: "#04121c" }]}>العلامات البحرية</Text>
        </Pressable>
      </View>

      {!pending && !sel && (
        <View style={st.sheet}>
          <Text style={st.hint}>اضغط على الخريطة في أي مكان لتضيف نقطة صيد خاصة بك.</Text>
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

      {pending && (
        <View style={st.sheet}>
          <Text style={st.title}>نقطة جديدة</Text>
          <Text style={st.coords}>{pending.lat.toFixed(5)}, {pending.lng.toFixed(5)}</Text>
          {!stationFor(pending) && <Text style={st.note}>المد الدقيق متاح حاليا لسواحل البحرين فقط. التقييم يعمل في كل مكان.</Text>}
          <TextInput style={st.in} placeholder="اسم النقطة" placeholderTextColor={C.mute} value={name} onChangeText={setName} autoFocus />
          <View style={st.row}>
            <View style={{ flex: 1 }}><Button title="احفظ نقطتي" onPress={save} /></View>
            <View style={{ flex: 1 }}><Button title="إلغاء" kind="ghost" onPress={() => setPending(null)} /></View>
          </View>
          <Text style={st.note}>تحفظ على جهازك فقط، ولا يراها أحد.</Text>
        </View>
      )}

      {sel && !pending && (
        <View style={st.sheet}>
          <Text style={st.title}>{sel.name}</Text>
          <Text style={st.coords}>{sel.lat.toFixed(5)}, {sel.lng.toFixed(5)}</Text>
          <View style={st.row}>
            <View style={{ flex: 1 }}>
              <Button title="تقييم الصيد هنا" onPress={() => { choose(sel); router.navigate("/"); }} />
            </View>
            <View style={{ flex: 1 }}>
              <Button title="المد هنا" kind="ghost" onPress={() => { choose(sel); router.navigate("/tide"); }} />
            </View>
          </View>
          <Button title="إغلاق" kind="ghost" onPress={() => setSelected(undefined)} />
        </View>
      )}
    </View>
  );
}

const st = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: C.bg },
  top: { position: "absolute", end: 12, flexDirection: "row", gap: 8 },
  pill: { backgroundColor: C.card, borderColor: C.line, borderWidth: 1, borderRadius: 999, paddingVertical: 8, paddingHorizontal: 14 },
  pillOn: { backgroundColor: C.accent, borderColor: C.accent },
  pillT: { color: C.text, fontWeight: "600" },
  sheet: {
    position: "absolute", start: 12, end: 12, bottom: 12, backgroundColor: C.card, borderRadius: 18,
    borderWidth: 1, borderColor: C.line, padding: 16, gap: 8,
  },
  hint: { color: C.text, fontSize: 15, textAlign: "left" },
  link: { color: C.accent, fontSize: 14, fontWeight: "600", textAlign: "left" },
  title: { color: C.text, fontSize: 18, fontWeight: "700", textAlign: "left" },
  coords: { color: C.mute, fontSize: 13, textAlign: "left", writingDirection: "ltr" },
  note: { color: C.mute, fontSize: 13, textAlign: "left" },
  in: { backgroundColor: C.bg, color: C.text, borderWidth: 1, borderColor: C.line, borderRadius: 12, padding: 12, fontSize: 15, textAlign: "right" },
  row: { flexDirection: "row", gap: 8 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  chip: { backgroundColor: C.cardHi, borderRadius: 999, paddingVertical: 6, paddingHorizontal: 12 },
  chipT: { color: C.text, fontSize: 13 },
});

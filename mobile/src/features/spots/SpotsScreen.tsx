import { useState } from "react";
import { Alert, Platform, StyleSheet, Text, TextInput, View } from "react-native";
import { Button, Card, H2, P, Screen } from "../../components/ui";
import { spotsStore } from "../../lib/local";
import { C, F } from "../../theme";
import { usePlace } from "../place";

// Coordinates are typed or pasted for now; picking on the map arrives with the MapLibre map.
const parseCoords = (s: string) => {
  const m = s.replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d))).match(/(-?\d+(?:\.\d+)?)\s*[,،\s]\s*(-?\d+(?:\.\d+)?)/);
  if (!m) return null;
  const lat = Number(m[1]), lng = Number(m[2]);
  return Math.abs(lat) <= 90 && Math.abs(lng) <= 180 ? { lat, lng } : null;
};

export function SpotsScreen() {
  const { spots, reloadSpots, choose, place } = usePlace();
  const [name, setName] = useState("");
  const [coords, setCoords] = useState("");
  const [err, setErr] = useState("");

  const add = async () => {
    const c = parseCoords(coords);
    if (!name.trim()) return setErr("اكتب اسما للنقطة");
    if (!c) return setErr("اكتب الإحداثيات هكذا: 26.21, 50.58");
    setErr("");
    const s = await spotsStore.add({ name: name.trim(), ...c });
    setName("");
    setCoords("");
    await reloadSpots();
    choose(s);
  };

  const remove = (id: string, n: string) => {
    const go = async () => {
      await spotsStore.remove(id);
      if (place.spotId === id) choose(null);
      await reloadSpots();
    };
    if (Platform.OS === "web") return void go();
    Alert.alert("حذف النقطة", `هل تحذف «${n}»؟`, [
      { text: "إلغاء", style: "cancel" },
      { text: "حذف", style: "destructive", onPress: go },
    ]);
  };

  return (
    <Screen underHeader>
      <Card>
        <H2>أضف نقطتي</H2>
        <P mute>نقاطك محفوظة على جهازك فقط، ولا يراها أحد.</P>
        <TextInput style={st.in} placeholder="اسم النقطة" placeholderTextColor={C.mute} value={name} onChangeText={setName} />
        <TextInput
          style={st.in}
          placeholder="الإحداثيات (العرض ثم الطول)"
          placeholderTextColor={C.mute}
          value={coords}
          onChangeText={setCoords}
          keyboardType="numbers-and-punctuation"
        />
        {!!err && <Text style={{ color: C.bad, textAlign: "left" }}>{err}</Text>}
        <Button title="+ أضف نقطتي" onPress={add} />
      </Card>

      <H2>نقاطي ({spots.length})</H2>
      {spots.length === 0 && <P mute>لا توجد نقاط بعد. أضف أول نقطة لترى تقييمها ومدها.</P>}
      {spots.map((s) => (
        <Card key={s.id}>
          <View style={st.row}>
            <View style={{ flex: 1 }}>
              <Text style={st.name}>{s.name}</Text>
              <Text style={st.coords}>
                {s.lat.toFixed(4)}, {s.lng.toFixed(4)}
              </Text>
            </View>
            <Button title="اختر" kind="ghost" onPress={() => choose(s)} />
          </View>
          <Button title="حذف" kind="danger" onPress={() => remove(s.id, s.name)} />
        </Card>
      ))}
    </Screen>
  );
}

const st = StyleSheet.create({
  in: { backgroundColor: C.bg, color: C.text, borderWidth: 1, borderColor: C.line, borderRadius: 12, padding: 12, fontFamily: F.reg, fontSize: 15, textAlign: "right" },
  row: { flexDirection: "row", alignItems: "center", gap: 12 },
  name: { color: C.text, fontFamily: F.bold, fontSize: 16, textAlign: "left" },
  coords: { color: C.mute, fontFamily: F.reg, fontSize: 13, textAlign: "left", writingDirection: "ltr" },
});

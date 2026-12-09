import { useCallback, useEffect, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { router, useFocusEffect } from "expo-router";
import { Button, Card, H2, P, Screen } from "../../components/ui";
import { OFFLINE_SUPPORTED, deleteArea, listAreas, type Area } from "../../lib/offline";
import { C, F } from "../../theme";
import { usePro } from "../pro/pro";
import { tt } from "../../i18n";

/** Saved map areas: the map works at sea without signal inside them. */
export function OfflineScreen() {
  const [areas, setAreas] = useState<Area[]>([]);
  const { gate } = usePro();
  const load = useCallback(() => {
    listAreas().then(setAreas).catch(() => {});
  }, []);
  useFocusEffect(load);
  useEffect(() => {
    const t = setInterval(load, 3000); // progress while a download runs
    return () => clearInterval(t);
  }, [load]);

  if (!OFFLINE_SUPPORTED) {
    return (
      <Screen underHeader>
        <P>{tt("حفظ الخرائط يعمل في تطبيق الجوال فقط.")}</P>
      </Screen>
    );
  }
  return (
    <Screen underHeader>
      <P mute>
        {tt("في البحر ينقطع الإرسال غالبا. احفظ منطقتك وأنت على الشاطئ، فتظهر الخريطة كاملة دون إنترنت: الساحل والجزر والمرافئ. الأعماق تعمل دون إنترنت دائما، أما العلامات البحرية فتحتاج إنترنت.")}
      </P>
      <Button title={tt("حفظ منطقة من الخريطة")} onPress={() => gate("offline") && router.navigate({ pathname: "/map", params: { save: "1" } })} />
      {areas.length === 0 && <P mute>{tt("لا توجد مناطق محفوظة بعد.")}</P>}
      {areas.map((a) => (
        <Card key={a.id}>
          <View style={st.row}>
            <View style={{ flex: 1 }}>
              <H2>{a.name}</H2>
              <Text style={st.s}>{a.done ? tt("جاهزة دون إنترنت · {0} ميغابايت", a.sizeMb) : tt("يتم التحميل {0}%", a.percent)}</Text>
            </View>
            <Pressable onPress={() => deleteArea(a.id).then(load)} accessibilityRole="button">
              <Text style={st.del}>{tt("حذف")}</Text>
            </Pressable>
          </View>
          {!a.done && (
            <View style={st.bar}>
              <View style={[st.fill, { width: `${Math.max(3, a.percent)}%` }]} />
            </View>
          )}
        </Card>
      ))}
    </Screen>
  );
}

const st = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: 10 },
  s: { color: C.mute, fontFamily: F.reg, fontSize: 13, textAlign: "left" },
  del: { color: C.bad, fontFamily: F.semi, fontSize: 14 },
  bar: { height: 6, borderRadius: 3, backgroundColor: C.cardHi, overflow: "hidden" },
  fill: { height: 6, backgroundColor: C.accent },
});

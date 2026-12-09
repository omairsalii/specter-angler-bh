import { useMemo, useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { router } from "expo-router";
import { P, Screen } from "../../components/ui";
import { COUNTRIES, REGIONS } from "../../core/countries";
import { fold } from "../../core/search";
import { C, F } from "../../theme";
import { usePlace } from "../place";
import { IS_RTL, tt } from "../../i18n";

export function CountryScreen() {
  const { country, setCountry } = usePlace();
  const [q, setQ] = useState("");
  const groups = useMemo(() => {
    const fq = fold(q);
    const list = fq ? COUNTRIES.filter((c) => fold(c.name).includes(fq) || c.id === fq) : COUNTRIES;
    return REGIONS.map((r) => ({ r, list: list.filter((c) => c.region === r) })).filter((g) => g.list.length);
  }, [q]);
  return (
    <Screen underHeader>
      <P mute>{tt("اختر دولتك لتفتح الخريطة والتقييم على سواحلها. نقاطك المحفوظة تبقى كما هي في أي دولة.")}</P>
      <TextInput style={st.in} value={q} onChangeText={setQ} placeholder={tt("ابحث عن دولة")} placeholderTextColor={C.mute} accessibilityLabel={tt("بحث عن دولة")} />
      {groups.map(({ r, list }) => (
        <View key={r} style={{ gap: 8 }}>
          <Text style={st.region}>{r}</Text>
          {list.map((c) => {
            const on = c.id === country.id;
            return (
              <Pressable
                key={c.id}
                style={[st.row, on && st.rowOn]}
                onPress={() => { setCountry(c.id); router.back(); }}
                accessibilityRole="radio"
                accessibilityState={{ checked: on }}
              >
                <View style={{ flex: 1 }}>
                  <Text style={st.t}>{c.name}</Text>
                  {!!c.note && <Text style={st.s}>{c.note}</Text>}
                </View>
                {on && <Text style={st.check}>✓</Text>}
              </Pressable>
            );
          })}
        </View>
      ))}
      {!groups.length && <P mute>{tt("لم أجد دولة بهذا الاسم. إن كانت دولتك غير موجودة، اختر الأقرب لك، والتطبيق يعمل في أي مكان تحدده على الخريطة.")}</P>}
    </Screen>
  );
}

const st = StyleSheet.create({
  in: { backgroundColor: C.card, borderColor: C.line, borderWidth: 1, borderRadius: 14, paddingHorizontal: 14, height: 46, color: C.text, fontFamily: F.reg, fontSize: 15, textAlign: IS_RTL ? "right" : "left" },
  region: { color: C.accent, fontFamily: F.semi, fontSize: 13, textAlign: "left", marginTop: 6 },
  row: { flexDirection: "row", alignItems: "center", backgroundColor: C.card, borderRadius: 16, borderWidth: 1, borderColor: C.line, padding: 14 },
  rowOn: { borderColor: C.accent },
  t: { color: C.text, fontFamily: F.bold, fontSize: 16, textAlign: "left" },
  s: { color: C.mute, fontFamily: F.reg, fontSize: 12, textAlign: "left", marginTop: 4, lineHeight: 18 },
  check: { color: C.accent, fontFamily: F.bold, fontSize: 20 },
});

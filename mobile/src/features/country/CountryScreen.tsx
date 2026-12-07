import { Pressable, StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import { P, Screen } from "../../components/ui";
import { COUNTRIES } from "../../core/countries";
import { C, F } from "../../theme";
import { usePlace } from "../place";

export function CountryScreen() {
  const { country, setCountry } = usePlace();
  return (
    <Screen underHeader>
      <P mute>اختر دولتك لتفتح الخريطة والتقييم على سواحلها. نقاطك المحفوظة تبقى كما هي في أي دولة.</P>
      {COUNTRIES.map((c) => {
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
    </Screen>
  );
}

const st = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", backgroundColor: C.card, borderRadius: 16, borderWidth: 1, borderColor: C.line, padding: 16 },
  rowOn: { borderColor: C.accent },
  t: { color: C.text, fontFamily: F.bold, fontSize: 16, textAlign: "left" },
  s: { color: C.mute, fontFamily: F.reg, fontSize: 12, textAlign: "left", marginTop: 4, lineHeight: 18 },
  check: { color: C.accent, fontFamily: F.bold, fontSize: 20 },
});

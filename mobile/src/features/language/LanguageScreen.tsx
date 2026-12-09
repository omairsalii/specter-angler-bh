import { Pressable, StyleSheet, Text, View } from "react-native";
import { P, Screen } from "../../components/ui";
import { LANG, LANGS, switchLang, tt } from "../../i18n";
import { C, F } from "../../theme";

export function LanguageScreen() {
  return (
    <Screen underHeader>
      <P mute>{tt("يعاد فتح التطبيق عند التغيير. إن بقي اتجاه الشاشة كما هو، أغلق التطبيق وافتحه.")}</P>
      <View style={{ gap: 8 }}>
        {LANGS.map((l) => {
          const on = l.id === LANG;
          return (
            <Pressable key={l.id} onPress={() => switchLang(l.id)} style={[st.row, on && st.rowOn]} accessibilityRole="radio" accessibilityState={{ checked: on }}>
              <Text style={st.t}>{l.name}</Text>
              {on && <Text style={st.check}>✓</Text>}
            </Pressable>
          );
        })}
      </View>
    </Screen>
  );
}

const st = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", backgroundColor: C.card, borderRadius: 16, borderWidth: 1, borderColor: C.line, paddingVertical: 14, paddingHorizontal: 16 },
  rowOn: { borderColor: C.accent },
  t: { color: C.text, fontFamily: F.semi, fontSize: 16 },
  check: { color: C.accent, fontFamily: F.bold, fontSize: 20 },
});

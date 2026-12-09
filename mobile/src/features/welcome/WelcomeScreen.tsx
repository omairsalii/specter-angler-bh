import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Button, Rise, tap } from "../../components/ui";
import { LogoMark } from "../../components/Logo";
import { COUNTRIES } from "../../core/countries";
import { CRAFT_NAME, type Craft } from "../../core/safety";
import { C, F } from "../../theme";
import { usePlace } from "../place";
import { HeroScene, phaseAt } from "../scene/HeroScene";
import { boatFor } from "../scene/boats";
import { IS_AR, switchLang, tt } from "../../i18n";

const CRAFTS: Craft[] = ["shore", "boat", "yacht", "jetski", "kayak"];

/** First run: two questions, then the sea. The scene changes as the angler picks a country. */
export function WelcomeScreen() {
  const insets = useSafeAreaInsets();
  const { country, setCountry, craft, setCraft, finishWelcome } = usePlace();
  const go = () => {
    finishWelcome();
    router.replace("/");
    router.push("/tour");
  };
  return (
    <ScrollView style={{ flex: 1, backgroundColor: C.bg }} contentContainerStyle={{ paddingBottom: insets.bottom + 28 }}>
      <HeroScene country={country.id} phase={phaseAt(new Date(), country.lat, country.lng)} height={300 + insets.top}>
        <View style={[st.logo, { paddingTop: insets.top + 36 }]}>
          <LogoMark size={84} />
        </View>
        <Pressable
          onPress={() => switchLang(IS_AR ? "en" : "ar")}
          style={[st.lang, { top: insets.top + 12 }]}
          accessibilityRole="button"
          accessibilityLabel={IS_AR ? "Switch to English" : "التحويل إلى العربية"}
        >
          <Text style={st.langT}>{IS_AR ? "English" : "العربية"}</Text>
        </Pressable>
      </HeroScene>
      <View style={st.body}>
        <Rise>
          <Text style={st.h1}>{tt("أهلا بك على البحر")}</Text>
          <Text style={st.p}>{tt("سؤالان فقط لنجهز لك التطبيق.")}</Text>
        </Rise>

        <Rise delay={120} style={{ gap: 10 }}>
          <Text style={st.q}>{tt("أين تصطاد؟")}</Text>
          <View style={st.wrap}>
            {COUNTRIES.filter((c) => c.region === tt("الخليج") || c.id === country.id).map((c) => {
              const on = c.id === country.id;
              return (
                <Pressable key={c.id} onPress={() => { tap(); setCountry(c.id); }} style={[st.chip, on && st.chipOn]} accessibilityState={{ selected: on }}>
                  <Text style={[st.chipT, on && { color: C.onAccent }]}>{c.name}</Text>
                </Pressable>
              );
            })}
            <Pressable onPress={() => { tap(); router.push("/country"); }} style={st.chip} accessibilityRole="button">
              <Text style={st.chipT}>{tt("دولة أخرى…")}</Text>
            </Pressable>
          </View>
          <Text style={st.note}>{tt("سفينة بلدك على الشاشة:")} {boatFor(country.id).name}</Text>
        </Rise>

        <Rise delay={240} style={{ gap: 10 }}>
          <Text style={st.q}>{tt("كيف تخرج غالبا؟")}</Text>
          <View style={st.wrap}>
            {CRAFTS.map((c) => {
              const on = c === craft;
              return (
                <Pressable key={c} onPress={() => { tap(); setCraft(c); }} style={[st.chip, on && st.chipOn]} accessibilityState={{ selected: on }}>
                  <Text style={[st.chipT, on && { color: C.onAccent }]}>{CRAFT_NAME[c]}</Text>
                </Pressable>
              );
            })}
          </View>
        </Rise>

        <Rise delay={360} style={{ gap: 8, marginTop: 8 }}>
          <Button title={tt("ابدأ")} onPress={go} />
          <Text style={[st.note, { textAlign: "center" }]}>{tt("لا حاجة لحساب. تقدر تغير هذا لاحقا من المزيد.")}</Text>
        </Rise>
      </View>
    </ScrollView>
  );
}

const st = StyleSheet.create({
  logo: { alignItems: "center" },
  lang: { position: "absolute", end: 16, backgroundColor: "rgba(0,0,0,0.35)", borderRadius: 999, paddingHorizontal: 14, paddingVertical: 7 },
  langT: { color: "#fff", fontFamily: F.semi, fontSize: 13 },
  body: { padding: 22, gap: 22 },
  h1: { color: C.text, fontFamily: F.display, fontSize: 30, lineHeight: 44, textAlign: "left" },
  p: { color: C.mute, fontFamily: F.reg, fontSize: 14, lineHeight: 24, textAlign: "left" },
  q: { color: C.text, fontFamily: F.semi, fontSize: 15, textAlign: "left" },
  wrap: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: { minHeight: 44, justifyContent: "center", paddingHorizontal: 16, borderRadius: 22, borderWidth: 1, borderColor: C.line, backgroundColor: C.card },
  chipOn: { backgroundColor: C.accent, borderColor: C.accent },
  chipT: { color: C.text, fontFamily: F.semi, fontSize: 14 },
  note: { color: C.mute, fontFamily: F.reg, fontSize: 12, textAlign: "left" },
});

import { Pressable, StyleSheet, Text, View } from "react-native";
import { BRAND } from "../../lib/config";
import { router, type Href } from "expo-router";
import { Rise, Screen } from "../../components/ui";
import { LogoMark } from "../../components/Logo";
import { EmergencyCard } from "../country/EmergencyCard";
import { C, F, MODE, saveMode, type ThemeMode } from "../../theme";
import { Platform } from "react-native";
import * as Updates from "expo-updates";
import { usePlace } from "../place";
import { IS_RTL, LANG, LANGS, tt } from "../../i18n";

const ITEMS: { title: string; sub: string; href: Href }[] = [
  { title: tt("ماذا أربط؟"), sub: tt("الطعم واللون والوزن والخيط حسب ظروف البحر الآن"), href: "/rig" },
  { title: tt("خطة الرحلة"), sub: tt("أرسلها لأهلك مع موعد العودة، وتذكير، ومدى الوقود"), href: "/trip" },
  { title: tt("الدليل"), sub: tt("الأسماك، والطعوم، والمعدات وعدتي، والمصطلحات"), href: "/guide" },
  { title: tt("خرائط دون إنترنت"), sub: tt("احفظ منطقتك لتعمل الخريطة في البحر بلا إرسال"), href: "/offline" },
  { title: tt("العقد"), sub: tt("متى تستعمل كل عقدة، مع مقاطع تعليمية"), href: "/knots" },
  { title: tt("تقارير الرحلات"), sub: tt("مسار كل رحلة ومدتها ومسافتها وصيدها"), href: "/report" },
  { title: tt("نقاطي"), sub: tt("نقاط الصيد الخاصة بك"), href: "/spots" },
  { title: tt("حسابي"), sub: tt("اختياري: نسخ احتياطي ومزامنة"), href: "/account" },
  { title: tt("{0} برو", BRAND), sub: tt("أفضل الأيام، خرائط دون إنترنت، الأعماق"), href: "/pro" },
  { title: tt("جولة في التطبيق"), sub: tt("شرح سريع للشاشات وكلمات المبتدئ"), href: "/tour" },
  { title: tt("عن التطبيق"), sub: tt("مصادر البيانات والتراخيص"), href: "/about" },
];

function setMode(m: ThemeMode) {
  if (m === MODE) return;
  saveMode(m);
  if (Platform.OS === "web") (globalThis as { location?: Location }).location?.reload();
  else Updates.reloadAsync().catch(() => {});
}

export function MoreScreen() {
  const { country } = usePlace();
  const items = [{ title: tt("الدولة"), sub: country.name, href: "/country" as Href }, ...ITEMS];
  return (
    <Screen>
      <Rise style={st.head}>
        <LogoMark size={56} />
        <View style={{ flex: 1 }}>
          <Text style={st.brand}>{BRAND}</Text>
          <Text style={st.s}>{tt("رفيقك على البحر في")} {country.name}</Text>
        </View>
      </Rise>
      <EmergencyCard country={country} />
      <View style={st.modeBox}>
        <Text style={st.t}>{tt("المظهر")}</Text>
        <View style={st.modes}>
          {(["auto", "day", "night"] as ThemeMode[]).map((m) => (
            <Pressable key={m} onPress={() => setMode(m)} style={[st.mode, m === MODE && st.modeOn]} accessibilityState={{ selected: m === MODE }}>
              <Text style={[st.modeT, m === MODE && { color: C.onAccent }]}>{m === "auto" ? tt("تلقائي") : m === "day" ? tt("نهاري") : tt("ليلي")}</Text>
            </Pressable>
          ))}
        </View>
        <Text style={st.s}>{tt("التلقائي فاتح نهارا وداكن ليلا. يعاد فتح التطبيق عند التغيير.")}</Text>
      </View>
      <Pressable style={({ pressed }) => [st.row, pressed && { opacity: 0.7 }]} onPress={() => router.navigate("/language")} accessibilityRole="link">
        <View style={{ flex: 1 }}>
          <Text style={st.t}>{tt("اللغة")} · Language</Text>
          <Text style={st.s}>{LANGS.find((l) => l.id === LANG)?.name}</Text>
        </View>
        <Text style={st.chev}>{IS_RTL ? "‹" : "›"}</Text>
      </Pressable>
      {items.map((it) => (
        <Pressable key={it.title} style={({ pressed }) => [st.row, pressed && { opacity: 0.7 }]} onPress={() => router.navigate(it.href)} accessibilityRole="link">
          <View style={{ flex: 1 }}>
            <Text style={st.t}>{it.title}</Text>
            <Text style={st.s}>{it.sub}</Text>
          </View>
          <Text style={st.chev}>{IS_RTL ? "‹" : "›"}</Text>
        </Pressable>
      ))}
      <Text style={[st.s, { textAlign: "center", marginTop: 8 }]} selectable>
        {`${Updates.runtimeVersion ?? ""} · ${Updates.updateId ? Updates.updateId.slice(0, 8) : "build"}${Updates.createdAt ? " · " + Updates.createdAt.toISOString().slice(0, 16).replace("T", " ") : ""}`}
      </Text>
    </Screen>
  );
}

const st = StyleSheet.create({
  modeBox: { backgroundColor: C.card, borderRadius: 16, borderWidth: 1, borderColor: C.line, padding: 16, gap: 10 },
  modes: { flexDirection: "row", gap: 8 },
  mode: { flex: 1, minHeight: 44, borderRadius: 22, borderWidth: 1, borderColor: C.line, alignItems: "center", justifyContent: "center", backgroundColor: C.cardHi },
  modeOn: { backgroundColor: C.accent, borderColor: C.accent },
  modeT: { color: C.text, fontFamily: F.semi, fontSize: 14 },
  head: { flexDirection: "row", alignItems: "center", gap: 14, paddingVertical: 6 },
  brand: { color: C.accentHi, fontFamily: F.display, fontSize: 26, lineHeight: 38, textAlign: "left" },
  row: { flexDirection: "row", alignItems: "center", backgroundColor: C.card, borderRadius: 16, borderWidth: 1, borderColor: C.line, padding: 16 },
  t: { color: C.text, fontFamily: F.bold, fontSize: 16, textAlign: "left" },
  s: { color: C.mute, fontFamily: F.reg, fontSize: 13, textAlign: "left", marginTop: 2 },
  chev: { color: C.mute, fontFamily: F.reg, fontSize: 24 },
});

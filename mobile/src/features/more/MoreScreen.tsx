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

const ITEMS: { title: string; sub: string; href: Href }[] = [
  { title: "ماذا أربط؟", sub: "الطعم واللون والوزن والخيط حسب ظروف البحر الآن", href: "/rig" },
  { title: "خطة الرحلة", sub: "أرسلها لأهلك مع موعد العودة، وتذكير، ومدى الوقود", href: "/trip" },
  { title: "الدليل", sub: "الأسماك، والطعوم، والمعدات وعدتي، والمصطلحات", href: "/guide" },
  { title: "خرائط دون إنترنت", sub: "احفظ منطقتك لتعمل الخريطة في البحر بلا إرسال", href: "/offline" },
  { title: "العقد", sub: "متى تستعمل كل عقدة، مع مقاطع تعليمية", href: "/knots" },
  { title: "تقارير الرحلات", sub: "مسار كل رحلة ومدتها ومسافتها وصيدها", href: "/report" },
  { title: "نقاطي", sub: "نقاط الصيد الخاصة بك", href: "/spots" },
  { title: "حسابي", sub: "اختياري: نسخ احتياطي ومزامنة", href: "/account" },
  { title: `${BRAND} برو`, sub: "أفضل الأيام، خرائط دون إنترنت، الأعماق", href: "/pro" },
  { title: "جولة في التطبيق", sub: "شرح سريع للشاشات وكلمات المبتدئ", href: "/tour" },
  { title: "عن التطبيق", sub: "مصادر البيانات والتراخيص", href: "/about" },
];

function setMode(m: ThemeMode) {
  if (m === MODE) return;
  saveMode(m);
  if (Platform.OS === "web") (globalThis as { location?: Location }).location?.reload();
  else Updates.reloadAsync().catch(() => {});
}

export function MoreScreen() {
  const { country } = usePlace();
  const items = [{ title: "الدولة", sub: country.name, href: "/country" as Href }, ...ITEMS];
  return (
    <Screen>
      <Rise style={st.head}>
        <LogoMark size={56} />
        <View style={{ flex: 1 }}>
          <Text style={st.brand}>{BRAND}</Text>
          <Text style={st.s}>رفيقك على البحر في {country.name}</Text>
        </View>
      </Rise>
      <EmergencyCard country={country} />
      <View style={st.modeBox}>
        <Text style={st.t}>المظهر</Text>
        <View style={st.modes}>
          {(["auto", "day", "night"] as ThemeMode[]).map((m) => (
            <Pressable key={m} onPress={() => setMode(m)} style={[st.mode, m === MODE && st.modeOn]} accessibilityState={{ selected: m === MODE }}>
              <Text style={[st.modeT, m === MODE && { color: C.onAccent }]}>{m === "auto" ? "تلقائي" : m === "day" ? "نهاري" : "ليلي"}</Text>
            </Pressable>
          ))}
        </View>
        <Text style={st.s}>التلقائي فاتح نهارا وداكن ليلا. يعاد فتح التطبيق عند التغيير.</Text>
      </View>
      {items.map((it) => (
        <Pressable key={it.title} style={({ pressed }) => [st.row, pressed && { opacity: 0.7 }]} onPress={() => router.navigate(it.href)} accessibilityRole="link">
          <View style={{ flex: 1 }}>
            <Text style={st.t}>{it.title}</Text>
            <Text style={st.s}>{it.sub}</Text>
          </View>
          <Text style={st.chev}>‹</Text>
        </Pressable>
      ))}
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

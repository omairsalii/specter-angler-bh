import { useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Button, Rise, tap } from "../../components/ui";
import { IconLog, IconMap, IconMore, IconNow, IconTide } from "../../components/icons";
import { GUIDE } from "../../core/guide";
import { C, F } from "../../theme";
import { tt } from "../../i18n";

type Slide = { icon: (c: string) => React.ReactNode; title: string; lines: string[] };

const SLIDES: Slide[] = [
  {
    icon: (c) => <IconNow color={c} size={56} />,
    title: tt("الآن: هل البحر مناسب؟"),
    lines: [
      tt("رقم من 100 يحسب من المد والرياح والموج وحرارة الماء والقمر."),
      tt("تحت الرقم ساعات اليوم، والأعلى منها أنسب وقت للخروج."),
      tt("كل رقم يخص المكان الذي اخترته، فاختر نقطتك أولا."),
    ],
  },
  {
    icon: (c) => <IconTide color={c} size={56} />,
    title: tt("المد: متى يتحرك الماء؟"),
    lines: [
      tt("السمك ينشط حين يتحرك الماء، قبل ذروة المد أو الجزر وبعدها."),
      tt("معامل المد يبين قوة الحركة: كلما كبر الرقم كان التيار أقوى."),
      tt("إن لاحظت فرقا على شاطئك، عاير الوقت ليصير أدق لك."),
    ],
  },
  {
    icon: (c) => <IconMap color={c} size={56} />,
    title: tt("الخريطة: نقاطك ومسارك"),
    lines: [
      tt("اضغط على أي مكان لتحفظه نقطة صيد."),
      tt("حدد البداية والوجهة، والتطبيق يفصل طريق السيارة عن طريق البحر."),
      tt("في البحر: وضع القيادة، والأعماق، والعودة على مسارك، ومنبه المرساة."),
    ],
  },
  {
    icon: (c) => <IconLog color={c} size={56} />,
    title: tt("سجلي: ماذا ينجح معك؟"),
    lines: [
      tt("سجل كل رحلة: الطعم واللون والسمك والصور."),
      tt("التطبيق يحفظ ظروف البحر معها، ثم يخبرك بما ينجح معك أكثر."),
    ],
  },
  {
    icon: (c) => <IconMore color={c} size={56} />,
    title: tt("قبل أن تخرج"),
    lines: [
      tt("خطة الرحلة: أرسلها لأهلك مع موعد العودة، وسيذكرك التطبيق."),
      tt("رقم طوارئ البحر لدولتك في المزيد، وزر رجل في الماء على الخريطة."),
      tt("احفظ خريطة منطقتك لتعمل في البحر بلا إنترنت."),
    ],
  },
];

const BASICS = [tt("المد"), tt("الجزر"), tt("الركود"), tt("المضفر (PE)"), tt("القائد (Leader)"), tt("الدراغ (الفرامل)"), tt("الجك (Jig)"), tt("الكاسر")];

/** A short tour after the welcome questions; also reachable from More. */
export function TourScreen() {
  const insets = useSafeAreaInsets();
  const [i, setI] = useState(0);
  const total = SLIDES.length + 1;
  const terms = BASICS.map((t) => GUIDE.terms.find((x) => x.t === t)).filter(Boolean) as { t: string; d: string }[];

  const done = () => (router.canGoBack() ? router.back() : router.replace("/"));
  const go = (n: number) => {
    tap();
    setI(n);
  };
  const s = SLIDES[i];

  return (
    <View style={{ flex: 1, backgroundColor: C.bg, paddingTop: insets.top + 8, paddingBottom: insets.bottom + 16 }}>
      <View style={st.top}>
        <Text style={st.step}>{i + 1} {tt("من")} {total}</Text>
        <Pressable onPress={done} hitSlop={12} accessibilityRole="button">
          <Text style={st.skip}>{tt("تخطى")}</Text>
        </Pressable>
      </View>
      <ScrollView key={i} style={{ flex: 1 }} contentContainerStyle={st.page}>
        {s ? (
          <Rise style={{ gap: 14 }}>
            <View style={st.badge}>{s.icon(C.accent as string)}</View>
            <Text style={st.h1}>{s.title}</Text>
            {s.lines.map((l) => (
              <View key={l} style={st.line}>
                <View style={st.dot} />
                <Text style={st.p}>{l}</Text>
              </View>
            ))}
          </Rise>
        ) : (
          <Rise style={{ gap: 10 }}>
            <Text style={st.h1}>{tt("كلمات ستسمعها كثيرا")}</Text>
            {terms.map((t) => (
              <View key={t.t} style={st.term}>
                <Text style={st.termT}>{t.t}</Text>
                <Text style={st.p}>{t.d}</Text>
              </View>
            ))}
            <Text style={st.note}>{tt("تجد بقية المصطلحات في الدليل.")}</Text>
          </Rise>
        )}
      </ScrollView>
      <View style={st.dots}>
        {Array.from({ length: total }, (_, n) => (
          <Pressable key={n} onPress={() => go(n)} hitSlop={6}>
            <View style={[st.pip, n === i && st.pipOn]} />
          </Pressable>
        ))}
      </View>
      <View style={{ paddingHorizontal: 22, gap: 8 }}>
        <Button title={i < total - 1 ? tt("التالي") : tt("ابدأ الصيد")} onPress={() => (i < total - 1 ? go(i + 1) : done())} />
        {i > 0 && <Button kind="ghost" title={tt("السابق")} onPress={() => go(i - 1)} />}

      </View>
    </View>
  );
}

const st = StyleSheet.create({
  top: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingHorizontal: 22, paddingBottom: 6 },
  step: { color: C.mute, fontFamily: F.semi, fontSize: 13 },
  skip: { color: C.accent, fontFamily: F.semi, fontSize: 14 },
  page: { padding: 22, gap: 14 },
  badge: { width: 96, height: 96, borderRadius: 48, backgroundColor: C.card, borderWidth: 1, borderColor: C.line, alignItems: "center", justifyContent: "center", alignSelf: "center", marginVertical: 18 },
  h1: { color: C.text, fontFamily: F.display, fontSize: 26, lineHeight: 40, textAlign: "left" },
  line: { flexDirection: "row", gap: 10, alignItems: "flex-start" },
  dot: { width: 7, height: 7, borderRadius: 4, backgroundColor: C.accent, marginTop: 10 },
  p: { color: C.text, fontFamily: F.reg, fontSize: 15, lineHeight: 26, textAlign: "left", flex: 1 },
  term: { backgroundColor: C.card, borderRadius: 14, borderWidth: 1, borderColor: C.line, padding: 12, gap: 2 },
  termT: { color: C.accent, fontFamily: F.bold, fontSize: 14, textAlign: "left" },
  note: { color: C.mute, fontFamily: F.reg, fontSize: 12, textAlign: "left" },
  dots: { flexDirection: "row", justifyContent: "center", gap: 8, paddingVertical: 14 },
  pip: { width: 8, height: 8, borderRadius: 4, backgroundColor: C.line },
  pipOn: { width: 22, backgroundColor: C.accent },
});

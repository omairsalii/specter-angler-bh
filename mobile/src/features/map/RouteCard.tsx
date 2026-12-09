import { Pressable, StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import { fmtTime } from "../../components/ui";
import type { LatLng } from "../../core/geo";
import { whereText } from "../../core/route";
import { CRAFT_NAME, LEVEL_TEXT } from "../../core/safety";
import { C, F } from "../../theme";
import { usePlace } from "../place";
import { useRouteCheck } from "./useRouteCheck";
import { tt } from "../../i18n";

const COLOR = { go: C.good, caution: C.mid, nogo: C.bad } as const;

/** "Sea on the way": a one-tap check of wind and waves between the start and the destination. */
export function RouteCard({ from, to }: { from: LatLng | null; to: LatLng & { name: string } }) {
  const { craft } = usePlace();
  const { state, run } = useRouteCheck();

  if (craft === "shore") {
    return (
      <Pressable onPress={() => router.navigate("/")} accessibilityRole="link">
        <Text style={st.link}>{tt("للخروج بقارب أو جتسكي أو كاياك: اختر وسيلتك في شاشة الآن لنفحص البحر على الطريق.")}</Text>
      </Pressable>
    );
  }
  const start = from ?? to;
  const fresh = state.status === "ready" && state.key === `${to.lat},${to.lng},${craft}`;

  if (!fresh) {
    return (
      <Pressable style={st.btn} onPress={() => run(start, to, craft)} accessibilityRole="button" disabled={state.status === "loading"}>
        <Text style={st.btnT}>
          {state.status === "loading" ? tt("أفحص الريح والموج على الطريق...") : tt("البحر على الطريق ({0})", CRAFT_NAME[craft])}
        </Text>
        {state.status === "error" && <Text style={st.note}>{tt("تعذر الفحص. تأكد من الاتصال وأعد المحاولة.")}</Text>}
        {!from && <Text style={st.note}>{tt("لم نحدد موقعك بعد، فالفحص عند الوجهة فقط.")}</Text>}
      </Pressable>
    );
  }
  const { check, hours } = state;
  const col = COLOR[check.level];
  return (
    <View style={[st.box, { borderColor: col }]}>
      <Text style={[st.head, { color: col }]}>
        {LEVEL_TEXT[check.level]} · {CRAFT_NAME[craft]}
      </Text>
      <Text style={st.v}>
        {tt("أقصى ريح")} {check.wind != null ? Math.round(check.wind) : tt("؟")} {tt("كم/س · هبات")} {check.gust != null ? Math.round(check.gust) : tt("؟")} {tt("· موج")}{" "}
        {check.wave != null ? check.wave.toFixed(1) : tt("؟")} {tt("م")}
      </Text>
      {check.level !== "go" && check.worstTime && (
        <Text style={st.note}>
          {tt("الأسوأ")} {whereText(check.worstAt, check.points)} {tt("نحو الساعة")} {fmtTime(check.worstTime)}: {check.reasons.join(tt("، "))}
        </Text>
      )}
      <Text style={st.note}>
        {tt("فحصنا")} {check.points === 2 ? tt("نقطتين") : tt("{0} نقاط", check.points)} {tt("على الخط المستقيم خلال")} {hours} {hours <= 10 ? tt("ساعات") : tt("ساعة")} {tt("من الآن (ذهاب وصيد وعودة). للإرشاد فقط، وراجع النشرة البحرية الرسمية.")}
      </Text>
      <Pressable onPress={() => run(start, to, craft)} accessibilityRole="button">
        <Text style={st.link}>{tt("أعد الفحص")}</Text>
      </Pressable>
    </View>
  );
}

const st = StyleSheet.create({
  btn: { backgroundColor: C.cardHi, borderRadius: 12, padding: 12, gap: 4 },
  btnT: { color: C.accent, fontFamily: F.bold, fontSize: 14, textAlign: "left" },
  box: { borderWidth: 1.5, borderRadius: 12, padding: 12, gap: 4 },
  head: { fontFamily: F.bold, fontSize: 16, textAlign: "left" },
  v: { color: C.text, fontFamily: F.reg, fontSize: 14, textAlign: "left" },
  note: { color: C.mute, fontFamily: F.reg, fontSize: 12, textAlign: "left", lineHeight: 18 },
  link: { color: C.accent, fontFamily: F.semi, fontSize: 13, textAlign: "left" },
});

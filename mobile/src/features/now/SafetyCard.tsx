import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { Card, P, fmtTime, tap } from "../../components/ui";
import { CRAFT_NAME, LEVEL_TEXT, safeUntil, verdict, type Craft } from "../../core/safety";
import { sunTimes } from "../../core/astro";
import type { Scored } from "../../core/score";
import { C, F } from "../../theme";
import { usePlace } from "../place";
import { tt } from "../../i18n";

const COLOR = { go: C.good, caution: C.mid, nogo: C.bad } as const;
const ICON = { go: "✓", caution: "!", nogo: "✕" } as const;

export function CraftPicker() {
  const { craft, setCraft } = usePlace();
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
      {(Object.keys(CRAFT_NAME) as Craft[]).map((c) => (
        <Pressable key={c} onPress={() => { tap(); setCraft(c); }} style={[st.opt, c === craft && st.optOn]} accessibilityState={{ selected: c === craft }}>
          <Text style={[st.optT, c === craft && { color: C.onAccent }]}>{CRAFT_NAME[c]}</Text>
        </Pressable>
      ))}
    </ScrollView>
  );
}

export function SafetyCard({ scored, idx }: { scored: Scored[]; idx: number }) {
  const { craft, place } = usePlace();
  const rows = scored.map((s) => s.row);
  const night = (t: Date) => {
    const n = new Date(t);
    n.setHours(12, 0, 0, 0);
    const s = sunTimes(n, place.lat, place.lng);
    return t < s.sunrise || t > s.sunset;
  };
  const v = verdict(rows[idx], craft, night(rows[idx].t));
  const until = safeUntil(rows, idx, craft, night);
  const col = COLOR[v.level];

  return (
    <Card style={{ borderColor: col }}>
      <View style={st.head}>
        <Text style={[st.badge, { backgroundColor: col }]}>{ICON[v.level]}</Text>
        <View style={{ flex: 1 }}>
          <Text style={[st.title, { color: col }]}>{LEVEL_TEXT[v.level]} ({CRAFT_NAME[craft]})</Text>
          {!!v.reasons.length && <Text style={st.sub}>{v.reasons.join(" · ")}</Text>}
        </View>
      </View>
      {v.level !== "nogo" && until && (
        <P>{v.level === "go" ? tt("تبقى مناسبة حتى قرابة الساعة ") : tt("تسوء أكثر قرابة الساعة ")}{fmtTime(until)}{tt("، فخطط لعودتك قبلها.")}</P>
      )}
      {v.level !== "nogo" && !until && <P mute>{tt("لا يتوقع تغير كبير خلال الساعات القادمة.")}</P>}
      <P mute>{tt("إرشاد تقريبي من توقعات الطقس. تأكد من النشرة البحرية الرسمية قبل الخروج، والبس سترة النجاة.")}</P>
    </Card>
  );
}

const st = StyleSheet.create({
  opt: { borderWidth: 1, borderColor: C.line, borderRadius: 999, paddingVertical: 7, paddingHorizontal: 14, backgroundColor: C.card },
  optOn: { backgroundColor: C.accent, borderColor: C.accent },
  optT: { color: C.text, fontFamily: F.semi, fontSize: 13 },
  head: { flexDirection: "row", alignItems: "center", gap: 12 },
  badge: { width: 34, height: 34, borderRadius: 17, textAlign: "center", lineHeight: 34, color: C.onAccent, fontFamily: F.bold, fontSize: 18, overflow: "hidden" },
  title: { fontFamily: F.bold, fontSize: 17, textAlign: "left" },
  sub: { color: C.text, fontFamily: F.reg, fontSize: 13, textAlign: "left", marginTop: 2 },
});

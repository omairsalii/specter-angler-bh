import { memo } from "react";
import { StyleSheet, Text, View } from "react-native";
import { Card, ErrorBox, H2, Loading, P, Screen, fmtTime } from "../../components/ui";
import { bestWindow, scoreHex, scoreLabel, type Scored } from "../../core/score";
import { moonName } from "../../core/astro";
import { C } from "../../theme";
import { currentHour, useConditions } from "../useConditions";
import { PlacePicker } from "../spots/PlacePicker";
import { CraftPicker, SafetyCard } from "./SafetyCard";
import { CRAFT_NAME, verdict } from "../../core/safety";
import { usePlace } from "../place";
import { router } from "expo-router";
import { Button } from "../../components/ui";

export function NowScreen() {
  const { state, reload, place } = useConditions();

  return (
    <Screen>
      <PlacePicker />
      <CraftPicker />
      {state.status === "loading" && <Loading label="أقرأ حالة البحر..." />}
      {state.status === "error" && <ErrorBox message={state.message} onRetry={reload} />}
      {state.status === "ready" && <NowBody scored={state.scored} placeName={place.name} />}
    </Screen>
  );
}

function NowBody({ scored, placeName }: { scored: Scored[]; placeName: string }) {
  const { craft } = usePlace();
  const cur = currentHour(scored);
  if (!cur) return <P mute>لا توجد بيانات لهذه الساعة.</P>;
  const bw = bestWindow(scored);
  const start = scored.indexOf(cur);
  const next = scored.slice(Math.max(0, start - 2), start + 30);
  const r = cur.row;
  const unsafe = craft !== "shore" && verdict(r, craft, cur.lightK === "night").level === "nogo";

  return (
    <>
      <SafetyCard scored={scored} idx={start} />
      <Card style={{ alignItems: "center" }}>
        <P mute>تقييم الصيد الآن في {placeName}</P>
        <Text style={[st.score, { color: scoreHex(cur.score) }]}>{cur.score}</Text>
        <Text style={[st.label, { color: scoreHex(cur.score) }]}>{scoreLabel(cur.score)}</Text>
        {unsafe && <P>للسمك، لكن البحر الآن غير مناسب لـ{CRAFT_NAME[craft]}.</P>}
        {bw && (
          <P>
            أفضل وقت اليوم: {fmtTime(bw.row.t)} إلى {fmtTime(+bw.row.t + 2 * 36e5)}
          </P>
        )}
        <Button title="🎣 ماذا أربط الآن؟" onPress={() => router.navigate("/rig")} />
      </Card>

      <Card>
        <H2>الساعات القادمة</H2>
        <View style={st.bars} accessibilityLabel="تقييم الساعات القادمة">
          {next.map((x) => (
            <Bar key={+x.row.t} s={x} now={x === cur} />
          ))}
        </View>
        <View style={st.ticks}>
          {next.map((x, i) =>
            i % 6 === 0 ? (
              <Text key={+x.row.t} style={[st.tick, { left: `${(i / next.length) * 100}%` }]}>
                {x.row.t.getHours()}:00
              </Text>
            ) : null,
          )}
        </View>
        <P mute>الأخضر وقت ممتاز، والأصفر متوسط، والأحمر ضعيف. العمود المحاط بإطار هو الساعة الحالية.</P>
      </Card>

      <Card>
        <H2>لماذا هذا التقييم</H2>
        {cur.why.length === 0 && <P mute>الظروف عادية، لا عامل بارز.</P>}
        {cur.why.map(([sign, text], i) => (
          <P key={i}>
            <Text style={{ color: sign === "+" ? C.good : C.bad }}>{sign === "+" ? "▲ " : "▼ "}</Text>
            {text}
          </P>
        ))}
      </Card>

      <Card>
        <H2>حالة البحر</H2>
        <View style={st.chips}>
          <Chip k="المد" v={cur.tideState} />
          <Chip k="الريح" v={r.wind != null ? `${Math.round(r.wind)} كم/س` : "—"} />
          <Chip k="الموج" v={r.wave != null ? `${r.wave.toFixed(1)} م` : "—"} />
          <Chip k="حرارة الماء" v={r.sst != null ? `${Math.round(r.sst)}°` : "—"} />
          <Chip k="الضغط" v={cur.p3 != null ? `${cur.p3 > 0 ? "+" : ""}${cur.p3.toFixed(1)} خلال 3 س` : "—"} />
          <Chip k="القمر" v={moonName(cur.moon)} />
        </View>
      </Card>
    </>
  );
}

const Bar = memo(function Bar({ s, now }: { s: Scored; now: boolean }) {
  return (
    <View
      style={[st.bar, { height: Math.max(6, s.score * 0.7), backgroundColor: scoreHex(s.score) }, now && st.barNow]}
    />
  );
});

const Chip = ({ k, v }: { k: string; v: string }) => (
  <View style={st.chip}>
    <Text style={st.chipK}>{k}</Text>
    <Text style={st.chipV}>{v}</Text>
  </View>
);

const st = StyleSheet.create({
  score: { fontSize: 72, fontWeight: "800", lineHeight: 84 },
  label: { fontSize: 18, fontWeight: "700" },
  bars: { flexDirection: "row", direction: "ltr", alignItems: "flex-end", gap: 2, height: 76 },
  bar: { flex: 1, borderRadius: 2 },
  barNow: { borderWidth: 2, borderColor: "#fff" },
  ticks: { height: 16, direction: "ltr" },
  tick: { position: "absolute", color: C.mute, fontSize: 11 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: { backgroundColor: C.cardHi, borderRadius: 12, paddingVertical: 8, paddingHorizontal: 12, minWidth: "30%" },
  chipK: { color: C.mute, fontSize: 12, textAlign: "left" },
  chipV: { color: C.text, fontSize: 14, fontWeight: "600", textAlign: "left" },
});

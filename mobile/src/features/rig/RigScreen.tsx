import { useEffect, useMemo, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import { Card, H2, P, Screen } from "../../components/ui";
import { RIG_LABELS, recommend, type Bottom, type Clarity, type Depth, type Light, type RigInput } from "../../core/rig";
import { KNOTS } from "../../core/knots";
import { boatTips } from "../../core/boat";
import { gearWarning } from "../../core/gear";
import { gearStore, type MyGear } from "../../lib/local";
import { CRAFT_NAME } from "../../core/safety";
import { C, F } from "../../theme";
import { usePlace } from "../place";
import { currentHour, useConditions } from "../useConditions";

type Picks = { clarity: Clarity; light: Light; bottom: Bottom; depth: Depth };

export function RigScreen() {
  const { place, craft } = usePlace();
  const [boatDepth, setBoatDepth] = useState(10);
  const { state } = useConditions();
  const cur = state.status === "ready" ? currentHour(state.scored) : null;
  const [p, setP] = useState<Picks>({ clarity: "stained", light: "day", bottom: "sand", depth: "mid" });

  // Light follows the clock until the angler changes it.
  const [lightTouched, setLightTouched] = useState(false);
  useEffect(() => {
    if (cur && !lightTouched) setP((x) => ({ ...x, light: cur.lightK }));
  }, [cur, lightTouched]);

  const input: RigInput = {
    ...p,
    wind: cur?.row.wind ?? 12,
    wave: cur?.row.wave ?? 0.4,
    sst: cur?.row.sst ?? 25,
  };
  const [myGear, setMyGear] = useState<MyGear | null>(null);
  useEffect(() => {
    gearStore.get().then(setMyGear);
  }, []);
  const rig = useMemo(() => recommend(input), [input.clarity, input.light, input.bottom, input.depth, input.wind, input.wave, input.sst]); // eslint-disable-line react-hooks/exhaustive-deps

  const knotName = (id: string) => KNOTS.find((k) => k.id === id)?.name ?? id;

  return (
    <Screen underHeader>
      <P mute>
        {cur
          ? `الريح والموج وحرارة الماء من بيانات البحر الآن في ${place.name}. اختر ما تراه أمامك:`
          : "بيانات البحر غير متوفرة الآن، فالاقتراح على ظروف معتادة. اختر ما تراه أمامك:"}
      </P>
      <Seg k="clarity" value={p.clarity} onChange={(v) => setP({ ...p, clarity: v as Clarity })} />
      <Seg k="light" value={p.light} onChange={(v) => { setLightTouched(true); setP({ ...p, light: v as Light }); }} />
      <Seg k="bottom" value={p.bottom} onChange={(v) => setP({ ...p, bottom: v as Bottom })} />
      <Seg k="depth" value={p.depth} onChange={(v) => setP({ ...p, depth: v as Depth })} />

      <Card>
        <H2>تجهيزتك</H2>
        <Text style={st.lure}>{rig.lure}</Text>
        {!!rig.alt && <P mute>البديل: {rig.alt}</P>}
        <Row k="اللون" v={rig.color} />
        <Row k="الوزن" v={rig.weight} />
        <Pressable onPress={() => router.navigate({ pathname: "/guide", params: { tab: "lures" } })} accessibilityRole="link">
          <Text style={st.link}>كيف تحرك هذا الطعم؟ دليل الطعوم</Text>
        </Pressable>
        {!myGear && (
          <Pressable onPress={() => router.navigate({ pathname: "/guide", params: { tab: "gear" } })} accessibilityRole="link">
            <Text style={st.link}>سجل عدتك ليناسب الاقتراح قصبتك</Text>
          </Pressable>
        )}
        {!!gearWarning(rig.weight, myGear) && <P><Text style={{ color: C.mid }}>{gearWarning(rig.weight, myGear)}</Text></P>}
        <Row k="السحب" v={rig.retrieve} />
        <Row k="الخيط" v={rig.main} />
        <Row k="القائد" v={rig.leader} />
        <View style={st.row}>
          <Text style={st.k}>العقد</Text>
          <View style={{ flex: 1, flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
            {rig.knots.map((id) => (
              <Pressable key={id} onPress={() => router.navigate("/knots")} accessibilityRole="link">
                <Text style={st.link}>{knotName(id)}</Text>
              </Pressable>
            ))}
          </View>
        </View>
        <P mute>لماذا؟ {rig.why.join("، ")}.</P>
        <P mute>إن كنت تستهدف الكنعد أو الباراكودا فأسنانهما تقطع الفلوروكربون، فاستعمل سلكا معدنيا قصيرا قبل الطعم.</P>
      </Card>
      {craft !== "shore" && (
        <Card>
          <H2>من {CRAFT_NAME[craft]}</H2>
          <Text style={st.segT}>العمق تحت {craft === "kayak" ? "الكاياك" : craft === "jetski" ? "الجتسكي" : craft === "yacht" ? "اليخت" : "القارب"}</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
            {[3, 5, 10, 15, 20, 30, 40].map((m) => (
              <Pressable key={m} onPress={() => setBoatDepth(m)} style={[st.opt, m === boatDepth && st.optOn]} accessibilityState={{ selected: m === boatDepth }}>
                <Text style={[st.optT, m === boatDepth && { color: C.onAccent }]}>{m} م</Text>
              </Pressable>
            ))}
          </ScrollView>
          {boatTips(craft, boatDepth, input.wind).map((t) => (
            <View key={t.title} style={{ gap: 4, marginTop: 6 }}>
              <Text style={st.tipT}>{t.title}</Text>
              {t.lines.map((l) => (
                <Text key={l} style={st.v}>• {ltrRanges(l)}</Text>
              ))}
            </View>
          ))}
        </Card>
      )}
      {craft === "shore" && (
        <Pressable onPress={() => router.navigate("/")} accessibilityRole="link">
          <Text style={st.link}>تخرج بقارب أو جتسكي أو كاياك؟ اختر وسيلتك في شاشة الآن لتظهر نصائح الجر والجك.</Text>
        </Pressable>
      )}
      {cur && (
        <P mute>
          الريح {Math.round(input.wind)} كم/س · الموج {input.wave.toFixed(1)} م · حرارة الماء {Math.round(input.sst)}°
        </P>
      )}
    </Screen>
  );
}

function Seg({ k, value, onChange }: { k: keyof typeof RIG_LABELS; value: string; onChange: (v: string) => void }) {
  const L = RIG_LABELS[k];
  return (
    <View style={{ gap: 6 }}>
      <Text style={st.segT}>{L.title}</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
        {Object.entries(L.opts).map(([v, label]) => (
          <Pressable key={v} onPress={() => onChange(v)} style={[st.opt, v === value && st.optOn]} accessibilityState={{ selected: v === value }}>
            <Text style={[st.optT, v === value && { color: C.onAccent }]}>{label}</Text>
          </Pressable>
        ))}
      </ScrollView>
    </View>
  );
}

// Keep number ranges such as 9–15 in reading order inside Arabic text.
const ltrRanges = (t: string) => t.replace(/(\d+(?:\.\d+)?\s*[–-]\s*\d+(?:\.\d+)?)/g, "\u2066$1\u2069");

const Row = ({ k, v }: { k: string; v: string }) => (
  <View style={st.row}>
    <Text style={st.k}>{k}</Text>
    <Text style={st.v}>{ltrRanges(v)}</Text>
  </View>
);

const st = StyleSheet.create({
  segT: { color: C.mute, fontFamily: F.reg, fontSize: 13, textAlign: "left" },
  opt: { borderWidth: 1, borderColor: C.line, borderRadius: 999, paddingVertical: 8, paddingHorizontal: 12, backgroundColor: C.card },
  optOn: { backgroundColor: C.accent, borderColor: C.accent },
  optT: { color: C.text, fontFamily: F.semi, fontSize: 13 },
  lure: { color: C.accent, fontFamily: F.bold, fontSize: 18, textAlign: "left" },
  row: { flexDirection: "row", gap: 10, paddingVertical: 6, borderBottomWidth: 1, borderBottomColor: C.line },
  k: { color: C.mute, width: 56, fontFamily: F.reg, fontSize: 14, textAlign: "left" },
  v: { color: C.text, flex: 1, fontFamily: F.reg, fontSize: 14, lineHeight: 22, textAlign: "left" },
  link: { color: C.accent, fontFamily: F.bold, fontSize: 14, textAlign: "left" },
  tipT: { color: C.accent, fontFamily: F.bold, fontSize: 15, textAlign: "left" },
});

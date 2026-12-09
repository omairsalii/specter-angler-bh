import { useEffect, useState } from "react";
import { Linking, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { Button, Card, H2, P, tap } from "../../components/ui";
import { GUIDE, youtube } from "../../core/guide";
import { checklistStore, gearStore, type MyGear } from "../../lib/local";
import { C, F } from "../../theme";
import { Rich } from "./GuideScreen";
import { tt } from "../../i18n";

const FIELDS: [keyof MyGear, string, string][] = [
  ["min", tt("أقل وزن رمي للقصبة (غ)"), "15"],
  ["max", tt("أعلى وزن رمي للقصبة (غ)"), "40"],
  ["reel", tt("مقاس البكرة"), "3000"],
  ["pe", tt("رقم المضفر PE"), "1"],
  ["leader", tt("القائد (رطل)"), "25"],
];

export function GearSection() {
  const [g, setG] = useState<Record<string, string>>({});
  const [saved, setSaved] = useState(false);
  const [done, setDone] = useState<string[]>([]);
  useEffect(() => {
    gearStore.get().then((x) => x && setG(Object.fromEntries(Object.entries(x).map(([k, v]) => [k, String(v)]))));
    checklistStore.get().then(setDone);
  }, []);
  const save = async () => {
    const out: MyGear = {};
    for (const [k] of FIELDS) {
      const v = Number(String(g[k] ?? "").replace(",", "."));
      if (v > 0) out[k] = v;
    }
    await gearStore.set(Object.keys(out).length ? out : null);
    setSaved(true);
  };
  const toggle = (i: string) => {
    tap();
    const v = done.includes(i) ? done.filter((x) => x !== i) : [...done, i];
    setDone(v);
    checklistStore.set(v);
  };

  return (
    <>
      <Card style={{ borderColor: C.accent }}>
        <H2>{tt("عدتي")}</H2>
        <P mute>{tt("سجل معداتك مرة واحدة، فيراعيها \"ماذا أربط؟\" وينبهك إن اقترح وزنا لا يناسب قصبتك.")}</P>
        {FIELDS.map(([k, label, ph]) => (
          <View key={k} style={st.field}>
            <Text style={st.fk}>{label}</Text>
            <TextInput
              style={st.fin}
              keyboardType="decimal-pad"
              placeholder={ph}
              placeholderTextColor={C.mute}
              value={g[k] ?? ""}
              onChangeText={(v) => { setSaved(false); setG({ ...g, [k]: v }); }}
              maxLength={6}
            />
          </View>
        ))}
        <Button title={saved ? tt("حفظت عدتك") : tt("احفظ عدتي")} onPress={save} />
      </Card>

      <Card>
        <H2>{tt("قائمة قبل الخروج")}</H2>
        {GUIDE.gear.checklist.map((i) => (
          <Pressable key={i} style={st.check} onPress={() => toggle(i)} accessibilityRole="checkbox" accessibilityState={{ checked: done.includes(i) }}>
            <View style={[st.box, done.includes(i) && st.boxOn]}>{done.includes(i) && <Text style={st.tick}>✓</Text>}</View>
            <Text style={[st.p, done.includes(i) && { color: C.mute, textDecorationLine: "line-through" }]}>{i}</Text>
          </Pressable>
        ))}
        {done.length > 0 && (
          <Pressable onPress={() => { setDone([]); checklistStore.set([]); }}><Text style={st.link}>{tt("ابدأ القائمة من جديد")}</Text></Pressable>
        )}
      </Card>

      <Card>
        <H2>{tt("ثلاث تجهيزات جاهزة")}</H2>
        {GUIDE.gear.setups.map((s) => (
          <View key={s.id} style={st.setup}>
            <Text style={st.sn}>{s.name}</Text>
            <Text style={st.mute}>{s.for}</Text>
            {([[tt("القصبة"), s.rod], [tt("البكرة"), s.reel], [tt("المضفر"), s.braid], [tt("القائد"), s.leader], [tt("الطعوم"), s.lures]] as const).map(([k, v]) => (
              <View key={k} style={st.kv}>
                <Text style={st.k}>{k}</Text>
                <Text style={st.v}>{v}</Text>
              </View>
            ))}
          </View>
        ))}
      </Card>

      <Card>
        <H2>{tt("أي مقاس بكرة يناسبك؟")}</H2>
        {GUIDE.gear.reelSizes.map(([size, use, pe, note]) => (
          <View key={size} style={st.kv}>
            <Text style={st.size}>{size}</Text>
            <View style={{ flex: 1 }}>
              <Text style={st.p}>{use}</Text>
              <Text style={st.mute}>{pe}{note ? ` · ${note}` : ""}</Text>
            </View>
          </View>
        ))}
      </Card>

      {GUIDE.gear.basics.map((b) => (
        <Card key={b.t}>
          <H2>{tt("كيف تختار")} {b.t}{tt("؟")}</H2>
          {b.b.map((x, i) => <Rich key={i} s={`• ${x}`} />)}
        </Card>
      ))}

      {GUIDE.gear.accessories.map((a) => (
        <Card key={a.g}>
          <H2>{a.g}</H2>
          {a.items.map((it) => (
            <View key={it.n} style={{ gap: 2, marginBottom: 6 }}>
              <Text style={st.sn}>{it.n}</Text>
              <Rich s={it.w} />
              {it.q && (
                <Pressable onPress={() => Linking.openURL(youtube(it.q!))}><Text style={st.link}>{tt("شاهد على يوتيوب")}</Text></Pressable>
              )}
            </View>
          ))}
        </Card>
      ))}
    </>
  );
}

const st = StyleSheet.create({
  field: { flexDirection: "row", alignItems: "center", gap: 10 },
  fk: { flex: 1, color: C.text, fontFamily: F.reg, fontSize: 14, textAlign: "left" },
  fin: { width: 96, backgroundColor: C.bg, color: C.text, borderWidth: 1, borderColor: C.line, borderRadius: 10, paddingVertical: 8, textAlign: "center", fontFamily: F.semi, fontSize: 15 },
  check: { flexDirection: "row", alignItems: "center", gap: 10, minHeight: 40 },
  box: { width: 24, height: 24, borderRadius: 7, borderWidth: 1.5, borderColor: C.line, alignItems: "center", justifyContent: "center" },
  boxOn: { backgroundColor: C.accent, borderColor: C.accent },
  tick: { color: C.onAccent, fontFamily: F.bold, fontSize: 14 },
  p: { color: C.text, fontFamily: F.reg, fontSize: 14, lineHeight: 22, textAlign: "left", flexShrink: 1 },
  mute: { color: C.mute, fontFamily: F.reg, fontSize: 12, lineHeight: 19, textAlign: "left" },
  setup: { gap: 4, paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: C.line },
  sn: { color: C.accent, fontFamily: F.bold, fontSize: 15, textAlign: "left" },
  kv: { flexDirection: "row", gap: 10, alignItems: "flex-start" },
  k: { width: 60, color: C.mute, fontFamily: F.semi, fontSize: 13, textAlign: "left" },
  v: { flex: 1, color: C.text, fontFamily: F.reg, fontSize: 13, lineHeight: 21, textAlign: "left" },
  size: { width: 52, color: C.accent, fontFamily: F.display, fontSize: 18 },
  link: { color: C.accent, fontFamily: F.semi, fontSize: 13, textAlign: "left" },
});

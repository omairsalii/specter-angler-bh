import { memo, useState } from "react";
import { Image, Linking, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { SvgXml } from "react-native-svg";
import { useLocalSearchParams } from "expo-router";
import { Card, H2, P, Rise, Screen, tap } from "../../components/ui";
import { FIRST_AID, GUIDE, commonsImg, commonsPage, isDanger, runs, youtube, type Fish, type Lure, type Photo } from "../../core/guide";
import { C, F } from "../../theme";
import { usePlace } from "../place";
import { GearSection } from "./GearSection";

type Tab = "fish" | "lures" | "gear" | "terms";
const TABS: [Tab, string][] = [["fish", "الأسماك"], ["lures", "الطعوم"], ["gear", "المعدات"], ["terms", "المصطلحات"]];

/** The field guide from the first app: Gulf fish, lures, gear, terms. */
export function GuideScreen() {
  const p = useLocalSearchParams<{ tab?: string }>();
  const [tab, setTab] = useState<Tab>((TABS.find(([k]) => k === p.tab)?.[0] as Tab) ?? "fish");
  return (
    <Screen underHeader>
      <View style={st.seg}>
        {TABS.map(([k, l]) => (
          <Pressable key={k} style={[st.segB, tab === k && st.segOn]} onPress={() => { tap(); setTab(k); }} accessibilityState={{ selected: tab === k }}>
            <Text style={[st.segT, tab === k && { color: C.onAccent }]}>{l}</Text>
          </Pressable>
        ))}
      </View>
      {tab === "fish" && <FishList />}
      {tab === "lures" && GUIDE.lures.map((l, i) => <LureCard key={l.id} l={l} delay={i * 40} />)}
      {tab === "gear" && <GearSection />}
      {tab === "terms" && <Terms />}
    </Screen>
  );
}

export function Rich({ s, style }: { s: string; style?: object }) {
  return (
    <Text style={[st.p, style]}>
      {runs(s).map((r, i) => (
        <Text key={i} style={r.b ? { fontFamily: F.bold, color: C.text } : undefined}>{r.t}</Text>
      ))}
    </Text>
  );
}

/** A real photo when one is licensed, else the drawing; a broken link falls back to the drawing. */
function Picture({ photo, svg, h, label }: { photo: Photo | null; svg: string | null; h: number; label: string }) {
  const [err, setErr] = useState(false);
  if (photo && !err) {
    return <Image source={{ uri: commonsImg(photo.file, 800) }} style={[st.pic, { height: h }]} resizeMode="cover" onError={() => setErr(true)} accessibilityLabel={label} />;
  }
  return <View style={[st.pic, st.picBg, { height: h }]}>{svg ? <SvgXml xml={svg} width="80%" height={h * 0.8} /> : null}</View>;
}

const Credit = ({ photo }: { photo: Photo | null }) =>
  photo ? (
    <Pressable onPress={() => Linking.openURL(commonsPage(photo.file))} accessibilityRole="link">
      <Text style={st.credit}>صورة: {photo.by || "Wikimedia Commons"}{photo.lic ? ` · ${photo.lic}` : ""} · Wikimedia Commons{photo.note ? ` · ${photo.note}` : ""}</Text>
    </Pressable>
  ) : (
    <Text style={st.credit}>رسم توضيحي، لا تتوفر صورة مرخصة لهذا النوع بعد.</Text>
  );

function FishList() {
  const [filter, setFilter] = useState<"all" | "lure" | "danger">("all");
  const [open, setOpen] = useState<string | null>(null);
  const list = GUIDE.fish.filter((f) => filter === "all" || (filter === "danger" ? isDanger(f) : f.tags.includes("lure")));
  return (
    <>
      <View style={st.chips}>
        {([["all", "الكل"], ["lure", "تصاد بالطعم الصناعي"], ["danger", "خطرة"]] as const).map(([k, l]) => (
          <Pressable key={k} style={[st.chip, filter === k && st.chipOn]} onPress={() => setFilter(k)}>
            <Text style={[st.chipT, filter === k && { color: C.onAccent }]}>{l}</Text>
          </Pressable>
        ))}
      </View>
      {list.map((f, i) => (
        <FishCard key={f.id} f={f} open={open === f.id} onToggle={() => setOpen(open === f.id ? null : f.id)} delay={i * 40} />
      ))}
      {filter === "danger" && <FirstAid />}
    </>
  );
}

const FishCard = memo(function FishCard({ f, open, onToggle, delay }: { f: Fish; open: boolean; onToggle: () => void; delay: number }) {
  const danger = isDanger(f);
  return (
    <Rise delay={delay}>
      <Pressable onPress={onToggle} style={[st.card, danger && { borderColor: C.bad }]} accessibilityRole="button" accessibilityState={{ expanded: open }}>
        <Picture photo={f.photo} svg={f.svg} h={open ? 200 : 140} label={f.ar} />
        <View style={st.cardBody}>
          <View style={st.row}>
            <Text style={st.name}>{f.ar}</Text>
            {danger && <Text style={st.danger}>خطرة</Text>}
          </View>
          <Text style={st.en}>{f.en} · {f.sci}</Text>
          {open ? (
            <View style={{ gap: 10, marginTop: 6 }}>
              <Sec t="كيف تميزها؟" b={f.look} />
              <Sec t="أين تجدها؟" b={f.where} />
              <Sec t="بماذا تصاد؟" b={f.lure} />
              {!!f.warn && (
                <View style={[st.warn, danger && { borderColor: C.bad }]}>
                  <Text style={[st.secT, { color: danger ? C.bad : C.mid }]}>تنبيه</Text>
                  <Text style={st.p}>{f.warn}</Text>
                </View>
              )}
              <Credit photo={f.photo} />
              {danger && <FirstAid />}
            </View>
          ) : (
            <Text style={st.more}>اضغط للتفاصيل</Text>
          )}
        </View>
      </Pressable>
    </Rise>
  );
});

const Sec = ({ t, b }: { t: string; b: string }) => (
  <View style={{ gap: 2 }}>
    <Text style={st.secT}>{t}</Text>
    <Text style={st.p}>{b}</Text>
  </View>
);

function FirstAid() {
  const { country } = usePlace();
  const n = country.sea[0];
  return (
    <Card style={{ borderColor: C.bad }}>
      <H2>إسعاف أولي عند اللسع</H2>
      {FIRST_AID.map((s, i) => (
        <Text key={i} style={st.p}>{i + 1}. {s}</Text>
      ))}
      {n && (
        <Pressable onPress={() => Linking.openURL(`tel:${n.number}`)} accessibilityRole="button">
          <Text style={[st.link, { color: C.bad }]}>اتصل بالطوارئ في {country.name}: {n.number}</Text>
        </Pressable>
      )}
      <P mute>إرشادات عامة للتوعية، وليست بديلا عن الطبيب.</P>
    </Card>
  );
}

function LureCard({ l, delay }: { l: Lure; delay: number }) {
  return (
    <Rise delay={delay}>
      <View style={st.card}>
        <Picture photo={l.photo} svg={l.svg} h={130} label={l.name} />
        <View style={st.cardBody}>
          <Text style={st.name}>{l.name}</Text>
          <Text style={st.p}>{l.desc}</Text>
          {l.tip && <Sec t="طريقة التحريك" b={l.tip} />}
          <Pressable onPress={() => Linking.openURL(youtube(l.video))} accessibilityRole="link">
            <Text style={st.link}>شاهد طريقة استعماله على يوتيوب</Text>
          </Pressable>
          {l.photo && <Credit photo={l.photo} />}
        </View>
      </View>
    </Rise>
  );
}

function Terms() {
  const [q, setQ] = useState("");
  const list = GUIDE.terms.filter((t) => !q.trim() || t.t.includes(q.trim()) || t.d.includes(q.trim()));
  return (
    <>
      <TextInput style={st.in} placeholder="ابحث عن مصطلح" placeholderTextColor={C.mute} value={q} onChangeText={setQ} />
      <ScrollView scrollEnabled={false} contentContainerStyle={{ gap: 8 }}>
        {list.map((t) => (
          <View key={t.t} style={st.term}>
            <Text style={st.secT}>{t.t}</Text>
            <Text style={st.p}>{t.d}</Text>
          </View>
        ))}
      </ScrollView>
    </>
  );
}

const st = StyleSheet.create({
  seg: { flexDirection: "row", gap: 6, backgroundColor: C.card, borderRadius: 999, padding: 4, borderWidth: 1, borderColor: C.line },
  segB: { flex: 1, minHeight: 40, borderRadius: 999, alignItems: "center", justifyContent: "center" },
  segOn: { backgroundColor: C.accent },
  segT: { color: C.text, fontFamily: F.semi, fontSize: 13 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  chip: { backgroundColor: C.cardHi, borderRadius: 999, paddingVertical: 7, paddingHorizontal: 12, borderWidth: 1, borderColor: C.line },
  chipOn: { backgroundColor: C.accent, borderColor: C.accent },
  chipT: { color: C.text, fontFamily: F.semi, fontSize: 13 },
  card: { backgroundColor: C.card, borderRadius: 20, borderWidth: 1, borderColor: C.line, overflow: "hidden" },
  cardBody: { padding: 14, gap: 4 },
  pic: { width: "100%", backgroundColor: C.cardHi },
  picBg: { alignItems: "center", justifyContent: "center" },
  row: { flexDirection: "row", alignItems: "center", gap: 8 },
  name: { color: C.text, fontFamily: F.display, fontSize: 21, lineHeight: 32, textAlign: "left", flexShrink: 1 },
  en: { color: C.mute, fontFamily: F.reg, fontSize: 12, textAlign: "left" },
  danger: { color: "#fff", backgroundColor: C.bad, fontFamily: F.bold, fontSize: 11, borderRadius: 8, paddingHorizontal: 8, paddingVertical: 2, overflow: "hidden" },
  more: { color: C.accent, fontFamily: F.semi, fontSize: 12, textAlign: "left", marginTop: 4 },
  secT: { color: C.accent, fontFamily: F.bold, fontSize: 14, textAlign: "left" },
  p: { color: C.text, fontFamily: F.reg, fontSize: 14, lineHeight: 23, textAlign: "left" },
  warn: { borderWidth: 1, borderColor: C.mid, borderRadius: 14, padding: 10, gap: 2 },
  credit: { color: C.mute, fontFamily: F.reg, fontSize: 11, textAlign: "left" },
  link: { color: C.accent, fontFamily: F.semi, fontSize: 14, textAlign: "left", marginTop: 4 },
  in: { backgroundColor: C.card, color: C.text, borderWidth: 1, borderColor: C.line, borderRadius: 12, padding: 12, fontFamily: F.reg, fontSize: 14, textAlign: "right" },
  term: { backgroundColor: C.card, borderRadius: 14, borderWidth: 1, borderColor: C.line, padding: 12, gap: 2 },
});

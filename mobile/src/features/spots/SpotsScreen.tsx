import { useEffect, useState } from "react";
import { Alert, Platform, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { router } from "expo-router";
import { Button, Card, H2, P, Screen } from "../../components/ui";
import { fetchConditions } from "../../core/conditions";
import { kmBetween } from "../../core/geo";
import { fmtDistance } from "../../core/nav";
import { scoreAll, scoreHex } from "../../core/score";
import { parseBackup, spotsGpx, spotsJson } from "../../core/backup";
import { CONDITIONS_PROXY, SUPABASE_PUBLISHABLE_KEY } from "../../lib/config";
import { spotsStore, type Spot } from "../../lib/local";
import { shareTextFile } from "../../lib/shareFile";
import { C, F } from "../../theme";
import { usePlace } from "../place";
import { currentHour } from "../useConditions";
import { useMyLocation } from "../map/useMyLocation";
import { IS_RTL, tt } from "../../i18n";

const SOURCE = { proxyUrl: CONDITIONS_PROXY, apiKey: SUPABASE_PUBLISHABLE_KEY };

const parseCoords = (s: string) => {
  const m = s.replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d))).match(/(-?\d+(?:\.\d+)?)\s*[,،\s]\s*(-?\d+(?:\.\d+)?)/);
  if (!m) return null;
  const lat = Number(m[1]), lng = Number(m[2]);
  return Math.abs(lat) <= 90 && Math.abs(lng) <= 180 ? { lat, lng } : null;
};

/** The angler's spots, best right now first; and the best one near him. */
export function SpotsScreen() {
  const { spots, reloadSpots, choose, place } = usePlace();
  const loc = useMyLocation();
  const [scores, setScores] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(false);
  const [name, setName] = useState("");
  const [coords, setCoords] = useState("");
  const [err, setErr] = useState("");
  const [showAdd, setShowAdd] = useState(false);
  const [importText, setImportText] = useState("");
  const [msg, setMsg] = useState("");

  useEffect(() => {
    loc.start();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    let alive = true;
    (async () => {
      setLoading(true);
      const out: Record<string, number> = {};
      for (const s of spots.slice(0, 15)) {
        try {
          const rows = await fetchConditions(s, { days: 1, source: SOURCE });
          const cur = currentHour(scoreAll(rows, s.lat, s.lng));
          if (cur) out[s.id] = cur.score;
        } catch {
          /* skip this spot */
        }
        if (alive) setScores({ ...out });
      }
      if (alive) setLoading(false);
    })();
    return () => {
      alive = false;
    };
  }, [spots]);

  const ranked = [...spots].sort((a, b) => (scores[b.id] ?? -1) - (scores[a.id] ?? -1));
  const near =
    loc.me && Object.keys(scores).length
      ? [...spots]
          .filter((s) => scores[s.id] != null)
          .map((s) => ({ s, km: kmBetween(loc.me!, s) }))
          .sort((a, b) => scores[b.s.id] - b.km * 1.5 - (scores[a.s.id] - a.km * 1.5))[0]
      : null;

  const add = async () => {
    const c = parseCoords(coords);
    if (!name.trim()) return setErr(tt("اكتب اسما للنقطة"));
    if (!c) return setErr(tt("اكتب الإحداثيات هكذا: 26.21, 50.58"));
    setErr("");
    const s = await spotsStore.add({ name: name.trim(), ...c });
    setName("");
    setCoords("");
    await reloadSpots();
    choose(s);
  };

  const remove = (id: string, n: string) => {
    const go = async () => {
      await spotsStore.remove(id);
      if (place.spotId === id) choose(null);
      await reloadSpots();
    };
    if (Platform.OS === "web") return void go();
    Alert.alert(tt("حذف النقطة"), tt("هل تحذف «{0}»؟", n), [
      { text: tt("إلغاء"), style: "cancel" },
      { text: tt("حذف"), style: "destructive", onPress: go },
    ]);
  };

  const doImport = async () => {
    try {
      const list = parseBackup(importText);
      if (!list.length) return setMsg(tt("لم نجد نقاطا في النص. الصق محتوى ملف النسخة أو ملف GPX."));
      const have = new Set(spots.map((s) => `${s.lat.toFixed(5)},${s.lng.toFixed(5)}`));
      let n = 0;
      for (const p of list) {
        if (have.has(`${p.lat.toFixed(5)},${p.lng.toFixed(5)}`)) continue;
        await spotsStore.add(p);
        n++;
      }
      await reloadSpots();
      setImportText("");
      setMsg(n ? tt("أضفنا {0} نقاط.", n) : tt("كل هذه النقاط موجودة عندك."));
    } catch {
      setMsg(tt("النص غير صالح. الصق محتوى الملف كما هو."));
    }
  };

  const open = (s: Spot) => {
    choose(s);
    router.navigate("/");
  };

  return (
    <Screen underHeader>
      {near && (
        <Card style={{ borderColor: C.accent }}>
          <Text style={st.k}>{tt("الأفضل قريبا منك الآن")}</Text>
          <Text style={st.big}>{near.s.name}</Text>
          <Text style={st.mute}>
            {tt("التقييم")} {scores[near.s.id]} {tt("· على بعد")} {fmtDistance(near.km)}
          </Text>
          <Button title={tt("اعرض التقييم")} onPress={() => open(near.s)} />
        </Card>
      )}

      <H2>{tt("نقاطي مرتبة حسب الأفضل الآن")}</H2>
      {spots.length === 0 && <P mute>{tt("لا توجد نقاط بعد. اضغط على الخريطة لتحفظ أول نقطة، أو أضفها بالإحداثيات.")}</P>}
      {loading && spots.length > 0 && <P mute>{tt("أقيم نقاطك...")}</P>}
      {ranked.map((s) => (
        <Pressable key={s.id} style={st.item} onPress={() => open(s)} accessibilityRole="button">
          <View style={[st.score, { backgroundColor: scores[s.id] != null ? scoreHex(scores[s.id]) : C.cardHi }]}>
            <Text style={st.scoreT}>{scores[s.id] ?? "…"}</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={st.name}>{s.name}</Text>
            <Text style={st.mute}>
              {loc.me ? `${fmtDistance(kmBetween(loc.me, s))} · ` : ""}
              {s.lat.toFixed(4)}, {s.lng.toFixed(4)}
            </Text>
          </View>
          <Pressable onPress={() => remove(s.id, s.name)} accessibilityRole="button" hitSlop={10}>
            <Text style={st.del}>{tt("حذف")}</Text>
          </Pressable>
        </Pressable>
      ))}

      <Pressable onPress={() => setShowAdd((v) => !v)} accessibilityRole="button">
        <Text style={st.link}>{showAdd ? tt("إخفاء") : tt("أضف نقطة بالإحداثيات")}</Text>
      </Pressable>
      {showAdd && (
        <Card>
          <TextInput style={st.in} placeholder={tt("اسم النقطة")} placeholderTextColor={C.mute} value={name} onChangeText={setName} />
          <TextInput style={st.in} placeholder={tt("الإحداثيات (العرض ثم الطول)")} placeholderTextColor={C.mute} value={coords} onChangeText={setCoords} keyboardType="numbers-and-punctuation" />
          {!!err && <Text style={{ color: C.bad, textAlign: "left", fontFamily: F.reg }}>{err}</Text>}
          <Button title={tt("أضف نقطتي")} onPress={add} />
        </Card>
      )}

      <Card>
        <H2>{tt("نسخة من نقاطي")}</H2>
        <P mute>{tt("دون حساب: احفظ نقاطك في ملف عندك (واتساب، الملفات، درايف). ملف GPX يفتح في Google Earth وأجهزة الملاحة.")}</P>
        <View style={{ flexDirection: "row", gap: 8 }}>
          <View style={{ flex: 1 }}>
            <Button title={tt("ملف النسخة")} kind="ghost" onPress={() => shareTextFile("my-spots.json", spotsJson(spots), "application/json").catch(() => {})} />
          </View>
          <View style={{ flex: 1 }}>
            <Button title={tt("ملف GPX")} kind="ghost" onPress={() => shareTextFile("my-spots.gpx", spotsGpx(spots), "application/gpx+xml").catch(() => {})} />
          </View>
        </View>
        <Text style={st.k}>{tt("استرجاع")}</Text>
        <TextInput
          style={[st.in, { minHeight: 70, textAlignVertical: "top" }]}
          placeholder={tt("الصق هنا محتوى ملف النسخة أو ملف GPX")}
          placeholderTextColor={C.mute}
          value={importText}
          onChangeText={setImportText}
          multiline
        />
        <Button title={tt("استرجع النقاط")} onPress={doImport} />
        {!!msg && <P mute>{msg}</P>}
      </Card>
    </Screen>
  );
}

const st = StyleSheet.create({
  in: { backgroundColor: C.bg, color: C.text, borderWidth: 1, borderColor: C.line, borderRadius: 12, padding: 12, fontFamily: F.reg, fontSize: 15, textAlign: IS_RTL ? "right" : "left" },
  item: { flexDirection: "row", alignItems: "center", gap: 12, backgroundColor: C.card, borderRadius: 16, borderWidth: 1, borderColor: C.line, padding: 12 },
  score: { width: 46, height: 46, borderRadius: 23, alignItems: "center", justifyContent: "center" },
  scoreT: { color: "#06121a", fontFamily: F.bold, fontSize: 16 },
  name: { color: C.text, fontFamily: F.bold, fontSize: 16, textAlign: "left" },
  big: { color: C.accent, fontFamily: F.display, fontSize: 24, lineHeight: 36, textAlign: "left" },
  k: { color: C.mute, fontFamily: F.semi, fontSize: 13, textAlign: "left" },
  mute: { color: C.mute, fontFamily: F.reg, fontSize: 12, textAlign: "left" },
  del: { color: C.bad, fontFamily: F.semi, fontSize: 13 },
  link: { color: C.accent, fontFamily: F.semi, fontSize: 14, textAlign: "left" },
});

import { memo, useCallback, useEffect, useState } from "react";
import { Alert, Image, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import * as ImagePicker from "expo-image-picker";
import { Button, Card, H2, P, Screen } from "../../components/ui";
import { COLORS, FISH, LURES, MAX_PHOTOS, fishName, label } from "../../core/catalog";
import { moonName } from "../../core/astro";
import { scoreHex } from "../../core/score";
import { tripsStore, type Trip } from "../../lib/local";
import { PICKER_BASE64, dropPhoto, keepPhoto } from "../../lib/photos";
import { C, F } from "../../theme";
import { usePlace } from "../place";
import { PlacePicker } from "../spots/PlacePicker";
import { ShareCard } from "./ShareCard";
import { insights } from "../../core/insights";
import { usePro } from "../pro/pro";
import { currentHour, useConditions } from "../useConditions";
import { IS_RTL, LOCALE, tt } from "../../i18n";

const fmtDate = (t: number) =>
  new Date(t).toLocaleString(LOCALE, { weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });

export function LogScreen() {
  const [trips, setTrips] = useState<Trip[]>([]);
  const [open, setOpen] = useState(false);
  const reload = useCallback(async () => setTrips(await tripsStore.all()), []);
  useEffect(() => {
    reload();
  }, [reload]);

  const remove = (t: Trip) => {
    const go = async () => {
      const gone = await tripsStore.remove(t.id);
      gone?.photos.forEach(dropPhoto);
      reload();
    };
    if (Platform.OS === "web") return void go();
    Alert.alert(tt("حذف الرحلة"), tt("تحذف الرحلة وصورها من جهازك. هل أنت متأكد؟"), [
      { text: tt("إلغاء"), style: "cancel" },
      { text: tt("حذف"), style: "destructive", onPress: go },
    ]);
  };

  const caught = trips.reduce((n, t) => n + (t.fish ? t.count : 0), 0);
  // The lure that caught most, among trips that caught something.
  const lureCount = new Map<string, number>();
  trips.forEach((t) => t.fish && lureCount.set(t.lure, (lureCount.get(t.lure) ?? 0) + t.count));
  const bestLure = [...lureCount.entries()].sort((a, b) => b[1] - a[1])[0]?.[0];
  const [sharing, setSharing] = useState<Trip | null>(null);

  return (
    <Screen>
      <Text style={st.h1}>{tt("سجلي")}</Text>
      <View style={st.stats}>
        <Stat k={tt("الرحلات")} v={String(trips.length)} />
        <Stat k={tt("الأسماك")} v={String(caught)} />
        <Stat k={tt("أنجح طعم")} v={bestLure ?? "—"} />
      </View>
      <Insights trips={trips} />
      {sharing && <ShareCard trip={sharing} onClose={() => setSharing(null)} />}
      {!open ? (
        <Button title={tt("+ سجل رحلة")} onPress={() => setOpen(true)} />
      ) : (
        <NewTrip onDone={() => { setOpen(false); reload(); }} onCancel={() => setOpen(false)} />
      )}

      {trips.length === 0 && !open && <P mute>{tt("لا توجد رحلات بعد. سجل رحلتك القادمة، وتحفظ ظروف البحر معها تلقائيا.")}</P>}
      {trips.map((t) => (
        <TripCard key={t.id} t={t} onDelete={() => remove(t)} onShare={() => setSharing(t)} />
      ))}
    </Screen>
  );
}

function NewTrip({ onDone, onCancel }: { onDone: () => void; onCancel: () => void }) {
  const { place } = usePlace();
  const { state } = useConditions();
  const [lure, setLure] = useState(LURES[0]);
  const [color, setColor] = useState(COLORS[0]);
  const [fish, setFish] = useState("");
  const [count, setCount] = useState(0);
  const [note, setNote] = useState("");
  const [photos, setPhotos] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);

  const addPhotos = async (camera: boolean) => {
    const left = MAX_PHOTOS - photos.length;
    if (left <= 0) return;
    if (camera && Platform.OS !== "web") {
      const perm = await ImagePicker.requestCameraPermissionsAsync();
      if (!perm.granted) {
        Alert.alert(tt("الكاميرا"), tt("اسمح للتطبيق باستخدام الكاميرا من إعدادات الجوال لالتقاط صور الرحلة."));
        return;
      }
    }
    const opts: ImagePicker.ImagePickerOptions = {
      mediaTypes: ["images"],
      quality: 0.6,
      base64: PICKER_BASE64,
      allowsMultipleSelection: !camera,
      selectionLimit: left,
    };
    const res = camera ? await ImagePicker.launchCameraAsync(opts) : await ImagePicker.launchImageLibraryAsync(opts);
    if (res.canceled) return;
    const kept = await Promise.all(
      res.assets.slice(0, left).map((a) => keepPhoto(PICKER_BASE64 && a.base64 ? `data:${a.mimeType ?? "image/jpeg"};base64,${a.base64}` : a.uri)),
    );
    setPhotos((p) => [...p, ...kept].slice(0, MAX_PHOTOS));
  };

  const save = async () => {
    setBusy(true);
    const cur = state.status === "ready" ? currentHour(state.scored) : null;
    await tripsStore.add({
      at: Date.now(),
      spotId: place.spotId,
      spotName: place.name,
      lat: place.lat,
      lng: place.lng,
      lure, color, fish, count: fish ? Math.max(1, count) : 0, note: note.trim(), photos,
      conditions: cur
        ? { score: cur.score, tideState: cur.tideState, wind: cur.row.wind, wave: cur.row.wave, sst: cur.row.sst, moon: moonName(cur.moon) }
        : undefined,
    });
    setBusy(false);
    onDone();
  };

  return (
    <Card>
      <H2>{tt("رحلة جديدة")}</H2>
      <P mute>{tt("المكان")}</P>
      <PlacePicker />
      <Choice label={tt("نوع الطعم")} options={LURES} value={lure} onChange={setLure} render={label} />
      <Choice label={tt("اللون")} options={COLORS} value={color} onChange={setColor} render={label} />
      <Choice
        label={tt("النوع المصطاد")}
        options={["", ...FISH.map((f) => f.id), "other"]}
        render={fishName}
        value={fish}
        onChange={(v) => { setFish(v); if (v && !count) setCount(1); }}
      />
      {!!fish && (
        <View style={st.counter}>
          <P>{tt("العدد")}</P>
          <Pressable style={st.step} onPress={() => setCount((c) => Math.max(1, c - 1))} accessibilityLabel={tt("أنقص")}><Text style={st.stepT}>−</Text></Pressable>
          <Text style={st.count}>{Math.max(1, count)}</Text>
          <Pressable style={st.step} onPress={() => setCount((c) => Math.max(1, c) + 1)} accessibilityLabel={tt("زد")}><Text style={st.stepT}>+</Text></Pressable>
        </View>
      )}
      <P mute>{tt("ملاحظات")}</P>
      <TextInput
        style={st.in}
        multiline
        placeholder={tt("مثلا: ضربات قرب نهاية الكاسر مع بداية المد")}
        placeholderTextColor={C.mute}
        value={note}
        onChangeText={setNote}
      />
      <P mute>{tt("صور الرحلة (حتى")} {MAX_PHOTOS})</P>
      <View style={st.row}>
        <View style={{ flex: 1 }}><Button title={tt("📷 التقط صورة")} kind="ghost" onPress={() => addPhotos(true)} /></View>
        <View style={{ flex: 1 }}><Button title={tt("🖼️ من الألبوم")} kind="ghost" onPress={() => addPhotos(false)} /></View>
      </View>
      {photos.length > 0 && (
        <View style={st.thumbs}>
          {photos.map((u, i) => (
            <Pressable key={u.slice(-40) + i} onPress={() => { dropPhoto(u); setPhotos((p) => p.filter((_, j) => j !== i)); }} accessibilityLabel={tt("احذف الصورة")}>
              <Image source={{ uri: u }} style={st.thumb} />
              <Text style={st.x}>✕</Text>
            </Pressable>
          ))}
        </View>
      )}
      <P mute>{tt("تحفظ ظروف البحر لحظة التسجيل تلقائيا مع الرحلة.")}</P>
      <View style={st.row}>
        <View style={{ flex: 1 }}><Button title={busy ? tt("جار الحفظ...") : tt("احفظ الرحلة")} onPress={busy ? () => {} : save} /></View>
        <View style={{ flex: 1 }}><Button title={tt("إلغاء")} kind="ghost" onPress={() => { photos.forEach(dropPhoto); onCancel(); }} /></View>
      </View>
    </Card>
  );
}

function Choice<T extends string>({ label, options, value, onChange, render = (v) => v }: {
  label: string; options: T[]; value: T; onChange: (v: T) => void; render?: (v: T) => string;
}) {
  return (
    <View style={{ gap: 6 }}>
      <P mute>{label}</P>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
        {options.map((o) => (
          <Pressable key={o || "none"} onPress={() => onChange(o)} style={[st.opt, o === value && st.optOn]} accessibilityState={{ selected: o === value }}>
            <Text style={[st.optT, o === value && { color: C.onAccent }]}>{render(o)}</Text>
          </Pressable>
        ))}
      </ScrollView>
    </View>
  );
}

function Insights({ trips }: { trips: Trip[] }) {
  const { unlocked, gate } = usePro();
  const list = insights(trips);
  return (
    <Card>
      <H2>{tt("ماذا تعلمنا من سجلك؟")}</H2>
      {trips.length < 3 || !list.length ? (
        <P mute>{tt("سجل بضع رحلات، حتى الرحلات التي لم تصطد فيها، لتظهر الأنماط: أي طعم ولون ومد ووقت ينجح معك.")}</P>
      ) : unlocked ? (
        list.map((x) => (
          <View key={x.label} style={st.ins}>
            <Text style={st.insK}>{x.label}</Text>
            <Text style={st.insV}>{x.best}</Text>
            <Text style={st.insR}>{tt("صدت في")} {x.rate}{tt("% من")} {x.trips} {tt("رحلات")}</Text>
          </View>
        ))
      ) : (
        <Button title={tt("اقرأ سجلك مع برو")} kind="ghost" onPress={() => gate("insights")} />
      )}
    </Card>
  );
}

const Stat = ({ k, v }: { k: string; v: string }) => (
  <View style={st.stat}>
    <Text style={st.statV} numberOfLines={1} adjustsFontSizeToFit>{v}</Text>
    <Text style={st.statK}>{k}</Text>
  </View>
);

const TripCard = memo(function TripCard({ t, onDelete, onShare }: { t: Trip; onDelete: () => void; onShare: () => void }) {
  const c = t.conditions;
  return (
    <Card>
      <View style={st.row}>
        <View style={{ flex: 1 }}>
          <Text style={st.title}>{label(t.spotName)}</Text>
          <Text style={st.sub}>{fmtDate(t.at)}</Text>
        </View>
        {c && <Text style={[st.badge, { color: scoreHex(c.score), borderColor: scoreHex(c.score) }]}>{c.score}</Text>}
      </View>
      <P>
        {t.fish ? `${fishName(t.fish)} × ${t.count}` : tt("لم أصطد شيئا")} · {label(t.lure)} · {label(t.color)}
      </P>
      {!!t.note && <P mute>{t.note}</P>}
      {c && (
        <P mute>
          {[label(c.tideState), `${tt("الريح")} ${c.wind != null ? Math.round(c.wind) : "—"} ${tt("كم/س")}`, `${tt("الموج")} ${c.wave != null ? c.wave.toFixed(1) : "—"} ${tt("م")}`, label(c.moon ?? "")].filter(Boolean).join(" · ")}
        </P>
      )}
      {t.photos.length > 0 && (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
          {t.photos.map((u, i) => <Image key={i} source={{ uri: u }} style={st.photo} />)}
        </ScrollView>
      )}
      <View style={[st.row, { justifyContent: "space-between", marginTop: 4 }]}>
        <Pressable onPress={onShare} accessibilityRole="button"><Text style={st.share}>{tt("شارك صورة الصيدة")}</Text></Pressable>
        <Pressable onPress={onDelete} accessibilityRole="button"><Text style={st.del}>{tt("حذف")}</Text></Pressable>
      </View>
    </Card>
  );
});

const st = StyleSheet.create({
  row: { flexDirection: "row", gap: 8, alignItems: "center" },
  in: { backgroundColor: C.bg, color: C.text, borderWidth: 1, borderColor: C.line, borderRadius: 12, padding: 12, fontFamily: F.reg, fontSize: 15, minHeight: 64, textAlign: IS_RTL ? "right" : "left" },
  opt: { borderWidth: 1, borderColor: C.line, borderRadius: 999, paddingVertical: 7, paddingHorizontal: 12, backgroundColor: C.bg },
  optOn: { backgroundColor: C.accent, borderColor: C.accent },
  optT: { color: C.text, fontFamily: F.semi, fontSize: 13 },
  counter: { flexDirection: "row", alignItems: "center", gap: 12 },
  step: { width: 36, height: 36, borderRadius: 18, borderWidth: 1, borderColor: C.accent, alignItems: "center", justifyContent: "center" },
  stepT: { color: C.accent, fontFamily: F.bold, fontSize: 20 },
  count: { color: C.text, fontFamily: F.bold, fontSize: 18, minWidth: 24, textAlign: "center" },
  thumbs: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  thumb: { width: 72, height: 72, borderRadius: 10 },
  x: { position: "absolute", top: 2, end: 6, color: "#fff", fontFamily: F.bold, textShadowColor: "#000", textShadowRadius: 3 },
  photo: { width: 180, height: 135, borderRadius: 14 },
  h1: { color: C.text, fontFamily: F.display, fontSize: 30, lineHeight: 44, textAlign: "left" },
  stats: { flexDirection: "row", gap: 8 },
  stat: { flex: 1, backgroundColor: C.card, borderRadius: 18, borderWidth: 1, borderColor: C.line, paddingVertical: 12, paddingHorizontal: 8, alignItems: "center", gap: 2 },
  statV: { color: C.accent, fontFamily: F.display, fontSize: 24, lineHeight: 34 },
  statK: { color: C.mute, fontFamily: F.reg, fontSize: 12 },
  share: { color: C.accent, fontFamily: F.semi, fontSize: 14 },
  ins: { flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 6, borderBottomWidth: 1, borderBottomColor: C.line },
  insK: { width: 72, color: C.mute, fontFamily: F.semi, fontSize: 13, textAlign: "left" },
  insV: { flex: 1, color: C.accent, fontFamily: F.bold, fontSize: 15, textAlign: "left" },
  insR: { color: C.mute, fontFamily: F.reg, fontSize: 12 },
  title: { color: C.text, fontFamily: F.bold, fontSize: 16, textAlign: "left" },
  sub: { color: C.mute, fontFamily: F.reg, fontSize: 13, textAlign: "left" },
  badge: { fontFamily: F.bold, fontSize: 18, borderWidth: 2, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 2 },
  del: { color: C.bad, fontFamily: F.semi, fontSize: 14 },
});

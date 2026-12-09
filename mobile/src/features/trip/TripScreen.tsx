import { useEffect, useMemo, useState } from "react";
import { Linking, Platform, Pressable, Share, StyleSheet, Text, TextInput, View } from "react-native";
import { useLocalSearchParams } from "expo-router";
import { Button, Card, H2, P, Screen, fmtTime } from "../../components/ui";
import { RANGE_DEFAULTS, fuelRange } from "../../core/boat";
import { tripMessage } from "../../core/trip";
import { activeReminder, cancelReturnReminder, scheduleReturnReminder } from "../../lib/reminder";
import { C, F } from "../../theme";
import { CraftPicker } from "../now/SafetyCard";
import { usePlace } from "../place";
import { IS_RTL, tt } from "../../i18n";

const HOURS = [2, 3, 4, 6, 8, 12];

/** Coordinates from a deep link are untrusted text: accept only real numbers in range. */
function parseTarget(p: Record<string, string | string[] | undefined>) {
  const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
  const lat = Number(one(p.lat)), lng = Number(one(p.lng));
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) return null;
  const name = (one(p.name) ?? "").slice(0, 60) || tt("النقطة المحددة");
  return { lat, lng, name };
}

export function TripScreen() {
  const { place, spots, craft, country } = usePlace();
  const params = useLocalSearchParams();
  const linked = useMemo(() => parseTarget(params), [params]);
  const [to, setTo] = useState(linked ?? { lat: place.lat, lng: place.lng, name: place.name });
  const [people, setPeople] = useState(2);
  const [hours, setHours] = useState(4);
  const [note, setNote] = useState("");
  const [reminder, setReminder] = useState<Date | null>(null);
  const [msg, setMsg] = useState("");

  useEffect(() => {
    activeReminder().then(setReminder);
  }, []);

  const back = useMemo(() => {
    const d = new Date(Date.now() + hours * 3600e3);
    d.setMinutes(Math.ceil(d.getMinutes() / 15) * 15, 0, 0); // round up to the quarter hour
    return d;
  }, [hours]);

  const text = tripMessage({ to, craft, people, back, note, coastGuard: country.sea[0]?.number });

  const share = async () => {
    const wa = `whatsapp://send?text=${encodeURIComponent(text)}`;
    if (Platform.OS !== "web") {
      try {
        return await Linking.openURL(wa);
      } catch {
        /* WhatsApp not installed: fall back to the share sheet */
      }
    }
    try {
      await Share.share({ message: text });
    } catch {
      setMsg(tt("تعذرت المشاركة هنا، انسخ النص الظاهر أدناه وأرسله."));
    }
  };

  const remind = async () => {
    const ok = await scheduleReturnReminder(back, to.name);
    if (ok) {
      setReminder(back);
      setMsg("");
    } else {
      setMsg(Platform.OS === "web" ? tt("التذكير يعمل في تطبيق الجوال فقط.") : tt("اسمح بالإشعارات من إعدادات الجوال ليصلك التذكير."));
    }
  };

  return (
    <Screen underHeader>
      <P mute>{tt("اكتب خطتك وأرسلها لأحد أهلك قبل أن تخرج، حتى يعرف أين أنت ومتى تعود.")}</P>

      <Card>
        <H2>{tt("الوجهة")}</H2>
        <Text style={st.v}>{to.name}</Text>
        <View style={st.chips}>
          {spots.slice(0, 8).map((s) => (
            <Pressable key={s.id} style={[st.chip, s.name === to.name && st.chipOn]} onPress={() => setTo({ lat: s.lat, lng: s.lng, name: s.name })}>
              <Text style={[st.chipT, s.name === to.name && { color: C.onAccent }]}>{s.name}</Text>
            </Pressable>
          ))}
        </View>
        <Text style={st.k}>{tt("الوسيلة")}</Text>
        <CraftPicker />
        <Text style={st.k}>{tt("عدد الأشخاص")}</Text>
        <View style={st.stepper}>
          <Pressable style={st.step} onPress={() => setPeople((n) => Math.max(1, n - 1))} accessibilityLabel={tt("أقل")}><Text style={st.stepT}>−</Text></Pressable>
          <Text style={st.num}>{people}</Text>
          <Pressable style={st.step} onPress={() => setPeople((n) => Math.min(30, n + 1))} accessibilityLabel={tt("أكثر")}><Text style={st.stepT}>+</Text></Pressable>
        </View>
        <Text style={st.k}>{tt("أعود بعد")}</Text>
        <View style={st.chips}>
          {HOURS.map((h) => (
            <Pressable key={h} style={[st.chip, h === hours && st.chipOn]} onPress={() => setHours(h)}>
              <Text style={[st.chipT, h === hours && { color: C.onAccent }]}>{h} {h <= 10 ? tt("ساعات") : tt("ساعة")}</Text>
            </Pressable>
          ))}
        </View>
        <Text style={st.v}>{tt("موعد العودة:")} {fmtTime(back)}</Text>
        <TextInput style={st.in} placeholder={tt("ملاحظة (لون القارب، رقمه، رقم جوال آخر...)")} placeholderTextColor={C.mute} value={note} onChangeText={setNote} maxLength={160} />
      </Card>

      <Button title={tt("أرسل الخطة (واتساب)")} onPress={share} />
      <Button title={reminder ? tt("ذكرني عند {0} (يستبدل تذكير {1})", fmtTime(back), fmtTime(reminder)) : tt("ذكرني عند موعد العودة {0}", fmtTime(back))} kind="ghost" onPress={remind} />
      {reminder && (
        <Pressable onPress={async () => { await cancelReturnReminder(); setReminder(null); }} accessibilityRole="button">
          <Text style={st.link}>{tt("عدت بالسلامة: ألغ التذكير")}</Text>
        </Pressable>
      )}
      {!!msg && <P mute>{msg}</P>}
      <Card>
        <Text style={st.k}>{tt("نص الرسالة")}</Text>
        <Text selectable style={st.msg}>{text}</Text>
      </Card>

      {craft !== "shore" && craft !== "kayak" && <RangeCard />}
    </Screen>
  );
}

function RangeCard() {
  const { craft } = usePlace();
  const d = RANGE_DEFAULTS[craft] ?? { litres: 60, lph: 20, kn: 20 };
  const [litres, setLitres] = useState(String(d.litres));
  const [lph, setLph] = useState(String(d.lph));
  const [kn, setKn] = useState(String(d.kn));
  useEffect(() => {
    setLitres(String(d.litres));
    setLph(String(d.lph));
    setKn(String(d.kn));
  }, [craft]); // eslint-disable-line react-hooks/exhaustive-deps
  const n = (s: string) => Number(s.replace(",", "."));
  const r = fuelRange(n(litres), n(lph), n(kn));

  return (
    <Card>
      <H2>{tt("مدى الوقود")}</H2>
      <P mute>{tt("أدخل وقودك واستهلاك محركك. القيم المبدئية تقريبية فقط، واستعمل أرقام محركك.")}</P>
      <Field label={tt("الوقود في الخزان (لتر)")} value={litres} onChange={setLitres} />
      <Field label={tt("الاستهلاك (لتر في الساعة)")} value={lph} onChange={setLph} />
      <Field label={tt("السرعة (عقدة)")} value={kn} onChange={setKn} />
      {r ? (
        <>
          <Text style={st.big}>{tt("أبعد مسافة للذهاب:")} {r.outNm.toFixed(1)} {tt("ميل بحري (")}{r.outKm.toFixed(0)} {tt("كم)")}</Text>
          <P mute>
            {tt("قاعدة الأثلاث: ثلث الوقود للذهاب، وثلث للعودة، وثلث احتياط للريح والموج والطوارئ. الوقود يكفي نحو")} {r.hours.toFixed(1)} {tt("ساعة تشغيل (")}{r.totalNm.toFixed(0)} {tt("ميل بحري).")}
          </P>
        </>
      ) : (
        <P mute>{tt("أدخل أرقاما أكبر من صفر.")}</P>
      )}
    </Card>
  );
}

const Field = ({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) => (
  <View style={st.field}>
    <Text style={st.fk}>{label}</Text>
    <TextInput style={st.fin} value={value} onChangeText={onChange} keyboardType="decimal-pad" maxLength={6} />
  </View>
);

const st = StyleSheet.create({
  v: { color: C.text, fontFamily: F.semi, fontSize: 15, textAlign: "left" },
  k: { color: C.mute, fontFamily: F.reg, fontSize: 13, textAlign: "left", marginTop: 6 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  chip: { backgroundColor: C.cardHi, borderRadius: 999, paddingVertical: 7, paddingHorizontal: 12, borderWidth: 1, borderColor: C.line },
  chipOn: { backgroundColor: C.accent, borderColor: C.accent },
  chipT: { color: C.text, fontFamily: F.semi, fontSize: 13 },
  stepper: { flexDirection: "row", alignItems: "center", gap: 14 },
  step: { width: 40, height: 40, borderRadius: 20, backgroundColor: C.cardHi, alignItems: "center", justifyContent: "center" },
  stepT: { color: C.text, fontFamily: F.bold, fontSize: 22 },
  num: { color: C.text, fontFamily: F.bold, fontSize: 20, minWidth: 28, textAlign: "center" },
  in: { backgroundColor: C.bg, color: C.text, borderWidth: 1, borderColor: C.line, borderRadius: 12, padding: 12, fontFamily: F.reg, fontSize: 14, textAlign: IS_RTL ? "right" : "left", marginTop: 6 },
  link: { color: C.accent, fontFamily: F.semi, fontSize: 14, textAlign: "left" },
  field: { flexDirection: "row", alignItems: "center", gap: 10 },
  fk: { color: C.text, fontFamily: F.reg, fontSize: 14, flex: 1, textAlign: "left" },
  fin: { backgroundColor: C.bg, color: C.text, borderWidth: 1, borderColor: C.line, borderRadius: 10, paddingVertical: 8, paddingHorizontal: 10, width: 90, fontFamily: F.reg, fontSize: 15, textAlign: "center" },
  msg: { color: C.text, fontFamily: F.reg, fontSize: 13, lineHeight: 21, textAlign: "left" },
  big: { color: C.accent, fontFamily: F.bold, fontSize: 16, textAlign: "left", marginTop: 4 },
});

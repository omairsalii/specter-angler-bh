import { useEffect, useMemo, useState } from "react";
import { Pressable, StyleSheet, Text, View, useWindowDimensions } from "react-native";
import Svg, { Circle, Defs, Line, LinearGradient, Path, Stop, Text as SvgText } from "react-native-svg";
import { Button, Card, H2, P, Screen, fmtTime } from "../../components/ui";
import { calibrationOffset, coefLabel, coefficient } from "../../core/tideExtra";
import { solunarPeriods, SOLUNAR_NAME } from "../../core/solunar";
import { moonName, moonPhase, sunTimes } from "../../core/astro";
import { tideCalStore } from "../../lib/local";
import { ensureTideFor, tideModelFor, type TideModel } from "../../core/tide";
import { Loading } from "../../components/ui";
import { C, F } from "../../theme";
import { usePlace } from "../place";
import { PlacePicker } from "../spots/PlacePicker";

const DAY = 864e5;

export function TideScreen() {
  const { place } = usePlace();
  const [fesReady, setFesReady] = useState(false);
  useEffect(() => {
    setFesReady(false);
    ensureTideFor(place).then(() => setFesReady(true));
  }, [place]);
  const model = useMemo(() => tideModelFor(place), [place, fesReady]); // eslint-disable-line react-hooks/exhaustive-deps
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const h = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(h);
  }, []);

  if (!model) {
    return (
      <Screen>
        <PlacePicker />
        {!fesReady ? (
          <Loading label="أجهز بيانات المد..." />
        ) : (
          <Card>
            <H2>المد والجزر</H2>
            <P>لا تتوفر أوقات المد لهذا المكان. قد يكون على اليابسة أو بعيدا عن البحر.</P>
          </Card>
        )}
      </Screen>
    );
  }
  return <TideBody now={now} off={place.tideOffsetMin} model={model} />;
}

function Calibrate({ model }: { model: TideModel }) {
  const { place, spots, choose } = usePlace();
  const [msg, setMsg] = useState("");
  const spot = spots.find((s) => s.id === place.spotId);
  if (!spot) return null;
  const mark = async (kind: "high" | "low") => {
    const off = calibrationOffset(model, kind);
    if (off == null) return setMsg(kind === "high" ? "لا يوجد مد عال متوقع قريب من الآن. سجل عند الذروة فعلا." : "لا يوجد جزر متوقع قريب من الآن. سجل عند أدنى مستوى فعلا.");
    await tideCalStore.add(spot.lat, spot.lng, spot.name, off);
    choose(spot);
    setMsg(`سجلنا ملاحظتك: الفرق ${off > 0 ? "+" : ""}${off} دقيقة عن التوقع. كل ملاحظة تحسن دقة نقطتك.`);
  };
  return (
    <Card>
      <H2>معايرة المد لنقطتك</H2>
      <P mute>إن رأيت الماء في أعلى مستوى أو أدناه الآن، اضغط الزر المناسب. نحسب الفرق ونصحح أوقات هذه النقطة.</P>
      <View style={{ flexDirection: "row", gap: 8 }}>
        <View style={{ flex: 1 }}><Button title="أعلى مد الآن" kind="ghost" onPress={() => mark("high")} /></View>
        <View style={{ flex: 1 }}><Button title="أدنى جزر الآن" kind="ghost" onPress={() => mark("low")} /></View>
      </View>
      {!!place.tideOffsetMin && (
        <Pressable onPress={async () => { await tideCalStore.clear(spot.lat, spot.lng); choose(spot); setMsg("مسحنا معايرة هذه النقطة."); }} accessibilityRole="button">
          <Text style={st.link}>امسح المعايرة ({place.tideOffsetMin > 0 ? "+" : ""}{place.tideOffsetMin} دقيقة)</Text>
        </Pressable>
      )}
      {!!msg && <P mute>{msg}</P>}
    </Card>
  );
}

const WEEKDAY = new Intl.DateTimeFormat("ar-BH-u-nu-latn", { weekday: "long", day: "numeric", month: "numeric" });

function SunMoon({ dayStart }: { dayStart: number }) {
  const { place } = usePlace();
  const sun = sunTimes(new Date(dayStart + DAY / 2), place.lat, place.lng);
  const per = solunarPeriods(dayStart, place.lat, place.lng);
  return (
    <Card>
      <H2>الشمس والقمر اليوم</H2>
      <View style={st.row}>
        <Text style={st.kind}>الشروق</Text><Text style={st.time}>{fmtTime(sun.sunrise)}</Text>
        <Text style={st.kind}>الغروب</Text><Text style={st.time}>{fmtTime(sun.sunset)}</Text>
      </View>
      <P mute>القمر {moonName(moonPhase(new Date(dayStart + DAY / 2)))}</P>
      {per.map((p) => (
        <View key={+p.center} style={st.row}>
          <Text style={[st.kind, { color: p.major ? C.accent : C.mute }]}>{p.major ? "فترة كبرى" : "فترة صغرى"}</Text>
          <Text style={st.time}>{fmtTime(p.start)} إلى {fmtTime(p.end)}</Text>
          <Text style={st.h}>{SOLUNAR_NAME[p.type]}</Text>
        </View>
      ))}
      <P mute>الفترات الشمسية القمرية: أوقات يكثر فيها نشاط السمك، والكبرى أقوى. تزيد قوتها إن وافقت حركة المد أو الفجر والغروب.</P>
    </Card>
  );
}

function Coming({ model, dayStart, off }: { model: TideModel; dayStart: number; off: number }) {
  const days = useMemo(
    () =>
      Array.from({ length: 14 }, (_, i) => {
        const d = dayStart + i * DAY;
        const highs = model.extremes(d, d + DAY, off).filter((e) => e.type === "high");
        return { d, c: coefficient(model, d), highs };
      }),
    [model, dayStart, off],
  );
  return (
    <Card>
      <H2>المد في الأيام القادمة</H2>
      {days.map(({ d, c, highs }, i) => (
        <View key={d} style={st.dayRow}>
          <Text style={st.dayN}>{i === 0 ? "اليوم" : i === 1 ? "غدا" : WEEKDAY.format(d)}</Text>
          <Text style={st.dayH}>{highs.map((h) => fmtTime(h.t)).join("، ")}</Text>
          <View style={[st.coef, { opacity: 0.35 + (c / 120) * 0.65 }]}>
            <Text style={st.coefT}>{c}</Text>
          </View>
        </View>
      ))}
      <P mute>الأوقات أوقات المد العالي. الرقم معامل المد من 20 إلى 120: كلما كبر كانت حركة الماء والتيار أقوى ({coefLabel(90)} من 90 فما فوق).</P>
    </Card>
  );
}

function TideBody({ now, off, model }: { now: number; off: number; model: TideModel }) {
  const dayStart = useMemo(() => {
    const d = new Date(now);
    d.setHours(0, 0, 0, 0);
    return +d;
  }, [now]);
  const ex = useMemo(() => model.extremes(dayStart - DAY / 4, dayStart + DAY * 1.25, off), [model, dayStart, off]);
  const today = ex.filter((e) => +e.t >= dayStart && +e.t < dayStart + DAY);
  const next = ex.find((e) => +e.t > now);
  const level = model.level(now, off);
  const rising = next?.type === "high";
  const mins = next ? Math.round((+next.t - now) / 6e4) : 0;

  return (
    <Screen>
      <PlacePicker />
      <Card style={{ alignItems: "center" }}>
        <P mute>الماء الآن</P>
        <Text style={st.big}>{rising ? "يرتفع ▲" : "ينخفض ▼"}</Text>
        <P>
          المستوى {level >= 0 ? "+" : ""}
          {level.toFixed(2)} م عن المتوسط
        </P>
        {next && (
          <P>
            {next.type === "high" ? "أعلى مد" : "أدنى جزر"} بعد {Math.floor(mins / 60)} س {mins % 60} د، الساعة {fmtTime(next.t)}
          </P>
        )}
      </Card>

      <View style={st.coefBox}>
        <Text style={st.kind}>معامل المد اليوم</Text>
        <Text style={st.coefBig}>{coefficient(model, dayStart)}</Text>
        <Text style={st.h}>{coefLabel(coefficient(model, dayStart))}</Text>
      </View>

      <Card>
        <H2>منحنى اليوم</H2>
        <Curve dayStart={dayStart} now={now} off={off} model={model} />
      </Card>

      <Card>
        <H2>أوقات اليوم</H2>
        {today.map((e) => (
          <View key={+e.t} style={st.row}>
            <Text style={[st.kind, { color: e.type === "high" ? C.accent : C.mid }]}>{e.type === "high" ? "مد عال" : "جزر"}</Text>
            <Text style={st.time}>{fmtTime(e.t)}</Text>
            <Text style={st.h}>
              {e.h >= 0 ? "+" : ""}
              {e.h.toFixed(2)} م
            </Text>
          </View>
        ))}
        <P mute>
          {model.kind === "gauge"
            ? `المصدر: محطة ${model.name} (TICON-4)، على بعد ${(model.km ?? 0).toFixed(0)} كم.`
            : "المصدر: نموذج FES2022 لكامل الخليج. الأوقات تقريبية بفارق قد يصل إلى نصف ساعة قرب السواحل الضحلة."}
          {off ? ` تصحيح نقطتك: ${off > 0 ? "+" : ""}${off} دقيقة.` : ""}
        </P>
      </Card>
      <Calibrate model={model} />
      <SunMoon dayStart={dayStart} />
      <Coming model={model} dayStart={dayStart} off={off} />
    </Screen>
  );
}

function Curve({ dayStart, now, off, model }: { dayStart: number; now: number; off: number; model: TideModel }) {
  const { width } = useWindowDimensions();
  const W = Math.min(width - 64, 640), H = 150, pad = 8;
  const pts = useMemo(() => Array.from({ length: 97 }, (_, i) => {
    const t = dayStart + (i * DAY) / 96;
    return { t, v: model.level(t, off) };
  }), [model, dayStart, off]);
  const min = Math.min(...pts.map((p) => p.v)), max = Math.max(...pts.map((p) => p.v));
  const x = (t: number) => pad + ((t - dayStart) / DAY) * (W - 2 * pad);
  const y = (v: number) => pad + (1 - (v - min) / Math.max(0.01, max - min)) * (H - 2 * pad - 14);
  const d = pts.map((p, i) => `${i ? "L" : "M"}${x(p.t).toFixed(1)},${y(p.v).toFixed(1)}`).join(" ");
  const nx = x(now), ny = y(model.level(now, off));
  return (
    // Time runs left to right on charts, also in Arabic.
    <View style={{ direction: "ltr", alignItems: "center" }}>
      <Svg width={W} height={H}>
        <Defs>
          <LinearGradient id="tideFill" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={C.teal} stopOpacity={0.45} />
            <Stop offset="1" stopColor={C.teal} stopOpacity={0} />
          </LinearGradient>
        </Defs>
        <Path d={`${d} L${x(dayStart + DAY)},${H} L${x(dayStart)},${H} Z`} fill="url(#tideFill)" />
        <Path d={d} stroke={C.accent} strokeWidth={3} fill="none" strokeLinecap="round" />
        {now >= dayStart && now < dayStart + DAY && (
          <>
            <Line x1={nx} x2={nx} y1={0} y2={H} stroke="#fff" strokeOpacity={0.35} strokeDasharray="4 4" />
            <Circle cx={nx} cy={ny} r={11} fill={C.accentHi} opacity={0.25} />
            <Circle cx={nx} cy={ny} r={5.5} fill={C.accentHi} stroke={C.bg} strokeWidth={2} />
          </>
        )}
        {[0, 6, 12, 18, 24].map((h) => (
          <SvgText key={h} x={x(dayStart + h * 36e5)} y={H - 2} fill={C.mute} fontSize={10} textAnchor={h === 0 ? "start" : h === 24 ? "end" : "middle"}>
            {h === 24 ? "24" : `${h}:00`}
          </SvgText>
        ))}
      </Svg>
    </View>
  );
}

const st = StyleSheet.create({
  big: { color: C.text, fontFamily: F.bold, fontSize: 32 },
  row: { flexDirection: "row", justifyContent: "space-between", paddingVertical: 6, borderBottomWidth: 1, borderBottomColor: C.line },
  kind: { fontFamily: F.bold, width: 70, textAlign: "left", color: C.text },
  link: { color: C.accent, fontFamily: F.semi, fontSize: 13, textAlign: "left" },
  coefBox: { flexDirection: "row", alignItems: "center", gap: 12, backgroundColor: C.card, borderRadius: 18, borderWidth: 1, borderColor: C.line, padding: 14 },
  coefBig: { color: C.accent, fontFamily: F.display, fontSize: 30, lineHeight: 42 },
  dayRow: { flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 6, borderBottomWidth: 1, borderBottomColor: C.line },
  dayN: { width: 92, color: C.text, fontFamily: F.semi, fontSize: 13, textAlign: "left" },
  dayH: { flex: 1, color: C.mute, fontFamily: F.reg, fontSize: 13, textAlign: "left" },
  coef: { minWidth: 40, borderRadius: 10, backgroundColor: C.teal, alignItems: "center", paddingVertical: 2 },
  coefT: { color: "#06121a", fontFamily: F.bold, fontSize: 13 },
  time: { color: C.text, fontFamily: F.semi, fontSize: 16 },
  h: { color: C.mute, width: 80, textAlign: "right" },
});

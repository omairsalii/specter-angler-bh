import { useEffect, useMemo, useState } from "react";
import { StyleSheet, Text, View, useWindowDimensions } from "react-native";
import Svg, { Circle, Defs, Line, LinearGradient, Path, Stop, Text as SvgText } from "react-native-svg";
import { Card, H2, P, Screen, fmtTime } from "../../components/ui";
import { ensureFes, tideModelFor, type TideModel } from "../../core/tide";
import { Loading } from "../../components/ui";
import { C, F } from "../../theme";
import { usePlace } from "../place";
import { PlacePicker } from "../spots/PlacePicker";

const DAY = 864e5;

export function TideScreen() {
  const { place } = usePlace();
  const [fesReady, setFesReady] = useState(false);
  useEffect(() => {
    ensureFes().then(() => setFesReady(true));
  }, []);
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
            <P>لا تتوفر أوقات المد لهذا المكان. قد يكون على اليابسة أو خارج الخليج وبحر عمان.</P>
          </Card>
        )}
      </Screen>
    );
  }
  return <TideBody now={now} off={place.tideOffsetMin} model={model} />;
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
  kind: { fontFamily: F.bold, width: 70, textAlign: "left" },
  time: { color: C.text, fontFamily: F.semi, fontSize: 16 },
  h: { color: C.mute, width: 80, textAlign: "right" },
});

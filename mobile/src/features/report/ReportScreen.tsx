import { useCallback, useState } from "react";
import { BRAND } from "../../lib/config";
import { Alert, Platform, Pressable, Share, StyleSheet, Text, View } from "react-native";
import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import Svg, { Circle, Polyline } from "react-native-svg";
import { Button, Card, H2, Loading, P, Rise, Screen, fmtTime } from "../../components/ui";
import { fishName, label } from "../../core/catalog";
import { fmtDistance, fmtDuration } from "../../core/nav";
import { reportText, tripReport } from "../../core/report";
import { tracksStore, tripsStore, type Track, type Trip } from "../../lib/local";
import { C, F } from "../../theme";
import { LOCALE, tt } from "../../i18n";

const D = new Intl.DateTimeFormat(LOCALE, { weekday: "long", day: "numeric", month: "long" });

/** A finished trip's report (with ?id=), or the list of recorded trips. */
export function ReportScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  return id ? <Detail id={id} /> : <List />;
}

function List() {
  const [list, setList] = useState<Track[] | null>(null);
  useFocusEffect(
    useCallback(() => {
      tracksStore.all().then(setList);
    }, []),
  );
  if (!list) return <Screen underHeader><Loading /></Screen>;
  return (
    <Screen underHeader>
      {list.length === 0 && (
        <Card>
          <H2>{tt("لا توجد رحلات مسجلة بعد")}</H2>
          <P mute>{tt("حين تبدأ الملاحة من الخريطة يسجل التطبيق مسارك، وعند إنهاء الرحلة يظهر تقريرها هنا.")}</P>
        </Card>
      )}
      {list.map((t, i) => (
        <Rise key={t.id} delay={i * 40}>
          <Pressable style={st.row} onPress={() => router.push({ pathname: "/report", params: { id: t.id } })} accessibilityRole="link">
            <Shape points={t.points} w={64} h={44} />
            <View style={{ flex: 1 }}>
              <Text style={st.rowT} numberOfLines={1}>{t.name}</Text>
              <Text style={st.rowS}>{D.format(new Date(t.startedAt))} · {fmtTime(t.startedAt)}</Text>
            </View>
          </Pressable>
        </Rise>
      ))}
    </Screen>
  );
}

function Detail({ id }: { id: string }) {
  const [t, setT] = useState<Track | null | undefined>(undefined);
  const [log, setLog] = useState<Trip[]>([]);
  useFocusEffect(
    useCallback(() => {
      tracksStore.get(id).then(setT);
      tripsStore.all().then(setLog);
    }, [id]),
  );
  if (t === undefined) return <Screen underHeader><Loading /></Screen>;
  if (!t) return <Screen underHeader><P mute>{tt("لم أجد هذه الرحلة.")}</P></Screen>;

  const r = tripReport(t, log);
  const share = () => Share.share({ message: reportText(t, r, fishName) + tt("\n\nمن تطبيق {0}", BRAND) });
  const remove = () => {
    const go = async () => {
      await tracksStore.remove(t.id);
      router.back();
    };
    if (Platform.OS === "web") return void go();
    Alert.alert(tt("حذف الرحلة"), tt("يحذف المسار والتقرير، ويبقى صيدك في السجل."), [
      { text: tt("إلغاء"), style: "cancel" },
      { text: tt("احذف"), style: "destructive", onPress: go },
    ]);
  };

  return (
    <Screen underHeader>
      <Rise>
        <Text style={st.h1}>{t.name}</Text>
        <Text style={st.sub}>
          {D.format(new Date(t.startedAt))} · {fmtTime(t.startedAt)}
          {t.endedAt ? tt(" إلى {0}", fmtTime(t.endedAt)) : ""}
        </Text>
      </Rise>
      <Rise delay={60}>
        <View style={st.map}>
          <Shape points={t.points} w={320} h={180} big />
        </View>
      </Rise>
      <Rise delay={120} style={st.tiles}>
        <Tile k={tt("المدة")} v={t.endedAt ? fmtDuration(r.mins) : "—"} />
        <Tile k={tt("المسافة")} v={fmtDistance(r.km)} s={tt("{0} ميل بحري", r.nm.toFixed(1))} />
        <Tile k={tt("أبعد نقطة")} v={fmtDistance(r.farKm)} s={tt("عن البداية")} />
        <Tile k={tt("السرعة")} v={r.avgKn != null ? `${r.avgKn}` : "—"} s={r.maxKn != null ? tt("عقدة، وأعلاها {0}", r.maxKn) : tt("عقدة في المتوسط")} />
      </Rise>
      <Card>
        <H2>{tt("الصيد في هذه الرحلة")}</H2>
        {r.catches.length === 0 ? (
          <P mute>{tt("لم تسجل صيدا خلال الرحلة. سجله الآن ليظهر هنا ويحسب في قراءة سجلك.")}</P>
        ) : (
          r.catches.map((c, i) => (
            <Text key={i} style={st.p}>
              {fmtTime(c.at)} · {c.fish ? `${fishName(c.fish)} × ${c.count}` : tt("لم أصطد شيئا")} · {label(c.lure)}
            </Text>
          ))
        )}
        <Button title={tt("سجل صيدك")} kind="ghost" onPress={() => router.navigate("/log")} />
      </Card>
      <Button title={tt("شارك التقرير")} onPress={share} />
      <Button title={tt("احذف الرحلة")} kind="danger" onPress={remove} />
    </Screen>
  );
}

const Tile = ({ k, v, s }: { k: string; v: string; s?: string }) => (
  <View style={st.tile}>
    <Text style={st.tileK}>{k}</Text>
    <Text style={st.tileV}>{v}</Text>
    {!!s && <Text style={st.tileS}>{s}</Text>}
  </View>
);

/** The track's shape, north up, fitted into the box. */
function Shape({ points, w, h, big }: { points: { lat: number; lng: number }[]; w: number; h: number; big?: boolean }) {
  if (points.length < 2) return <View style={{ width: w, height: h }} />;
  const k = Math.cos((points[0].lat * Math.PI) / 180);
  const xs = points.map((p) => p.lng * k), ys = points.map((p) => p.lat);
  const minX = Math.min(...xs), maxX = Math.max(...xs), minY = Math.min(...ys), maxY = Math.max(...ys);
  const pad = big ? 14 : 5;
  const sc = Math.min((w - 2 * pad) / (maxX - minX || 1e-6), (h - 2 * pad) / (maxY - minY || 1e-6));
  const ox = (w - (maxX - minX) * sc) / 2, oy = (h - (maxY - minY) * sc) / 2;
  const pt = (i: number) => [ox + (xs[i] - minX) * sc, h - (oy + (ys[i] - minY) * sc)];
  const line = points.map((_, i) => pt(i).map((n) => n.toFixed(1)).join(",")).join(" ");
  const [sx, sy] = pt(0), [ex, ey] = pt(points.length - 1);
  return (
    <Svg width={w} height={h} viewBox={`0 0 ${w} ${h}`}>
      <Polyline points={line} fill="none" stroke={C.accent as string} strokeWidth={big ? 3 : 2} strokeLinejoin="round" strokeLinecap="round" />
      <Circle cx={sx} cy={sy} r={big ? 6 : 3} fill={C.good as string} />
      <Circle cx={ex} cy={ey} r={big ? 6 : 3} fill={C.bad as string} />
    </Svg>
  );
}

const st = StyleSheet.create({
  h1: { color: C.text, fontFamily: F.display, fontSize: 26, lineHeight: 40, textAlign: "left" },
  sub: { color: C.mute, fontFamily: F.reg, fontSize: 13, textAlign: "left" },
  map: { backgroundColor: C.card, borderRadius: 20, borderWidth: 1, borderColor: C.line, alignItems: "center", paddingVertical: 8 },
  tiles: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  tile: { flexBasis: "47%", flexGrow: 1, backgroundColor: C.card, borderRadius: 16, borderWidth: 1, borderColor: C.line, padding: 12, gap: 2 },
  tileK: { color: C.mute, fontFamily: F.semi, fontSize: 12, textAlign: "left" },
  tileV: { color: C.text, fontFamily: F.display, fontSize: 22, lineHeight: 34, textAlign: "left" },
  tileS: { color: C.mute, fontFamily: F.reg, fontSize: 11, textAlign: "left" },
  p: { color: C.text, fontFamily: F.reg, fontSize: 14, lineHeight: 24, textAlign: "left" },
  row: { flexDirection: "row", alignItems: "center", gap: 12, backgroundColor: C.card, borderRadius: 16, borderWidth: 1, borderColor: C.line, padding: 10 },
  rowT: { color: C.text, fontFamily: F.semi, fontSize: 15, textAlign: "left" },
  rowS: { color: C.mute, fontFamily: F.reg, fontSize: 12, textAlign: "left" },
});

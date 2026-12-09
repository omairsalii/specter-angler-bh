import { useEffect, useState } from "react";
import { Pressable, StyleSheet, Switch, Text, View } from "react-native";
import { Card, H2, P, tap } from "../../components/ui";
import { pickAlerts, excellentWindows } from "../../core/alerts";
import type { Scored } from "../../core/score";
import type { Craft } from "../../core/safety";
import { ALERTS_SUPPORTED, DEFAULT_ALERTS, alertPrefs, scheduleWindowAlerts, setAlertPrefs, type AlertPrefs } from "../../lib/windowAlerts";
import { C, F } from "../../theme";
import { usePlace } from "../place";
import { LOCALE, tt } from "../../i18n";

/** Re-plan the notifications from a fresh forecast (called whenever conditions load). */
export async function refreshWindowAlerts(scored: Scored[], craft: Craft, place: string): Promise<number> {
  const p = await alertPrefs();
  if (!p.on) return 0;
  return scheduleWindowAlerts(pickAlerts(excellentWindows(scored, craft, p.min), p.lead), place);
}

const T = new Intl.DateTimeFormat(LOCALE, { weekday: "long", hour: "numeric", minute: "2-digit" });

export function AlertsCard({ scored }: { scored: Scored[] }) {
  const { craft, place } = usePlace();
  const [p, setP] = useState<AlertPrefs>(DEFAULT_ALERTS);
  const [msg, setMsg] = useState("");
  useEffect(() => {
    alertPrefs().then(setP);
  }, []);
  useEffect(() => {
    if (p.on) refreshWindowAlerts(scored, craft, place.name).catch(() => undefined);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [craft]);
  const plan = pickAlerts(excellentWindows(scored, craft, p.min), p.lead);

  const change = async (next: AlertPrefs) => {
    tap();
    setP(next);
    const ok = await setAlertPrefs(next);
    if (!ok && next.on) {
      setP({ ...next, on: false });
      setMsg(tt("لم يسمح الجوال بالتنبيهات. فعلها للتطبيق من إعدادات الجوال ثم حاول مرة أخرى."));
      return;
    }
    const n = next.on ? await refreshWindowAlerts(scored, craft, place.name) : 0;
    setMsg(next.on ? (n ? tt("جهزت {0} للأيام القادمة.", n === 1 ? tt("تنبيها واحدا") : n === 2 ? tt("تنبيهين") : tt("{0} تنبيهات", n)) : tt("لا توجد أوقات ممتازة في الأيام القادمة حاليا، وسأعيد الفحص كلما فتحت التطبيق.")) : "");
  };

  return (
    <Card>
      <View style={st.row}>
        <View style={{ flex: 1 }}>
          <H2>{tt("نبهني قبل الوقت الممتاز")}</H2>
        </View>
        <Switch value={p.on} onValueChange={(on) => change({ ...p, on })} disabled={!ALERTS_SUPPORTED} trackColor={{ true: C.accent, false: C.line }} thumbColor={C.text as string} accessibilityLabel={tt("تنبيهات الأوقات الممتازة")} />
      </View>
      <P mute>{tt("تنبيه على جوالك قبل أفضل فترة في كل يوم عند")} {place.name}{tt("، إذا كان البحر مناسبا لـ")}{craftWord(craft)}.</P>
      {!ALERTS_SUPPORTED && <P mute>{tt("التنبيهات تعمل في تطبيق الجوال فقط.")}</P>}
      {p.on && (
        <>
          <Opts label={tt("أنبهك قبلها بـ")} value={p.lead} list={[[1, tt("ساعة")], [2, tt("ساعتين")], [3, tt("3 ساعات")]]} onPick={(lead) => change({ ...p, lead })} />
          <Opts label={tt("أي وقت؟")} value={p.min} list={[[70, tt("ممتاز (70+)")], [80, tt("الأفضل فقط (80+)")]]} onPick={(min) => change({ ...p, min })} />
          {plan.slice(0, 3).map(({ w }) => (
            <Text key={+w.start} style={st.item}>• {T.format(w.start)}{tt("، تقييم")} {w.peak}</Text>
          ))}
          <P mute>{tt("تنبيهات بعد منتصف الليل تأتيك الساعة 9 مساء اليوم السابق. يعاد حسابها كلما فتحت التطبيق.")}</P>
        </>
      )}
      {!!msg && <Text style={st.msg}>{msg}</Text>}
    </Card>
  );
}

const craftWord = (c: Craft) => ({ shore: tt("الصيد من الشاطئ"), boat: tt("القارب"), yacht: tt("اليخت"), jetski: tt("الجتسكي"), kayak: tt("الكاياك") })[c];

function Opts<V extends number>({ label, value, list, onPick }: { label: string; value: V; list: [V, string][]; onPick: (v: V) => void }) {
  return (
    <View style={{ gap: 6 }}>
      <Text style={st.lbl}>{label}</Text>
      <View style={st.chips}>
        {list.map(([v, t]) => (
          <Pressable key={v} onPress={() => onPick(v)} style={[st.chip, v === value && st.chipOn]} accessibilityState={{ selected: v === value }}>
            <Text style={[st.chipT, v === value && { color: C.onAccent }]}>{t}</Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

const st = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: 10 },
  lbl: { color: C.mute, fontFamily: F.semi, fontSize: 12, textAlign: "left" },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  chip: { backgroundColor: C.cardHi, borderRadius: 999, paddingVertical: 7, paddingHorizontal: 12, borderWidth: 1, borderColor: C.line },
  chipOn: { backgroundColor: C.accent, borderColor: C.accent },
  chipT: { color: C.text, fontFamily: F.semi, fontSize: 13 },
  item: { color: C.text, fontFamily: F.reg, fontSize: 14, textAlign: "left" },
  msg: { color: C.accent, fontFamily: F.semi, fontSize: 13, lineHeight: 22, textAlign: "left" },
});

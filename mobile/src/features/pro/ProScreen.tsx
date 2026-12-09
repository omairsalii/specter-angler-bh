import { useEffect, useState } from "react";
import { BRAND } from "../../lib/config";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import { Button, Card, P, Rise, Screen } from "../../components/ui";
import { LogoMark } from "../../components/Logo";
import { PURCHASES_READY, buy, plans, restore, type Plan } from "../../lib/purchases";
import { C, F } from "../../theme";
import { usePro } from "./pro";
import { tt } from "../../i18n";

const PERKS = [
  [tt("أفضل الأيام والأوقات"), tt("أي يوم في الأسبوع القادم أفضل للصيد، وفي أي ساعة")],
  [tt("خرائط دون إنترنت"), tt("احفظ منطقتك لتعمل الخريطة في البحر بلا إرسال")],
  [tt("الأعماق وخطوطها"), tt("ألوان الأعماق والفشوت والعمق عند أي نقطة")],
  [tt("قراءة سجلك"), tt("أي طعم ولون ووقت ينجح معك أكثر")],
];

export function ProScreen() {
  const { isPro } = usePro();
  const [list, setList] = useState<Plan[]>([]);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  useEffect(() => {
    plans().then(setList).catch(() => setMsg(tt("تعذر جلب الأسعار.")));
  }, []);

  const go = async (p: Plan) => {
    setBusy(true);
    const ok = await buy(p);
    setBusy(false);
    if (ok) router.back();
  };

  return (
    <Screen underHeader>
      <Rise style={st.head}>
        <LogoMark size={64} />
        <Text style={st.h}>{BRAND} {tt("برو")}</Text>
        <Text style={st.sub}>{tt("المجاني يخبرك كيف البحر اليوم. برو يخبرك متى وأين.")}</Text>
      </Rise>
      <Card>
        {PERKS.map(([t, d]) => (
          <View key={t} style={st.perk}>
            <Text style={st.check}>✓</Text>
            <View style={{ flex: 1 }}>
              <Text style={st.pt}>{t}</Text>
              <Text style={st.pd}>{d}</Text>
            </View>
          </View>
        ))}
        <P mute>{tt("أدوات السلامة مجانية دائما: رجل في البحر، وأرقام الطوارئ، ومنبه المرساة، وخطة الرحلة.")}</P>
      </Card>

      {isPro && <P>{tt("اشتراكك فعال. شكرا لك.")}</P>}
      {!isPro && !PURCHASES_READY && <P mute>{tt("الاشتراك يتاح عند إطلاق التطبيق في المتاجر. كل المزايا مفتوحة الآن خلال التجربة.")}</P>}
      {!isPro &&
        list.map((p) => (
          <Pressable key={p.id} style={st.plan} onPress={() => go(p)} disabled={busy} accessibilityRole="button">
            <View style={{ flex: 1 }}>
              <Text style={st.pt}>{p.title}</Text>
              {!!p.trial && <Text style={st.trial}>{p.trial}{tt("، ثم")} {p.price} {p.period}</Text>}
            </View>
            <Text style={st.price}>{p.price}</Text>
          </Pressable>
        ))}
      {PURCHASES_READY && !isPro && (
        <Button title={tt("استعادة اشتراك سابق")} kind="ghost" onPress={async () => setMsg((await restore()) ? tt("استعدنا اشتراكك.") : tt("لم نجد اشتراكا سابقا."))} />
      )}
      {!!msg && <P mute>{msg}</P>}
      <P mute>{tt("يتجدد الاشتراك تلقائيا ويمكن إلغاؤه في أي وقت من إعدادات المتجر. الدفع عبر حسابك في App Store أو Google Play.")}</P>
    </Screen>
  );
}

const st = StyleSheet.create({
  head: { alignItems: "center", gap: 8, paddingVertical: 8 },
  h: { color: C.accent, fontFamily: F.display, fontSize: 28, lineHeight: 40 },
  sub: { color: C.mute, fontFamily: F.reg, fontSize: 14, textAlign: "center" },
  perk: { flexDirection: "row", gap: 10, alignItems: "flex-start", paddingVertical: 4 },
  check: { color: C.good, fontFamily: F.bold, fontSize: 16 },
  pt: { color: C.text, fontFamily: F.bold, fontSize: 15, textAlign: "left" },
  pd: { color: C.mute, fontFamily: F.reg, fontSize: 13, textAlign: "left" },
  plan: { flexDirection: "row", alignItems: "center", gap: 10, backgroundColor: C.card, borderRadius: 18, borderWidth: 1.5, borderColor: C.accent, padding: 16 },
  trial: { color: C.good, fontFamily: F.semi, fontSize: 13, textAlign: "left" },
  price: { color: C.accent, fontFamily: F.display, fontSize: 20 },
});

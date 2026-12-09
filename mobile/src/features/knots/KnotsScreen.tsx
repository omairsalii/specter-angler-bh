import { Linking, StyleSheet, Text, View } from "react-native";
import { Button, Card, H2, P, Screen } from "../../components/ui";
import { KNOTS, youtubeSearch } from "../../core/knots";
import { C, F } from "../../theme";
import { tt } from "../../i18n";

export function KnotsScreen() {
  return (
    <Screen underHeader>
      <P mute>{tt("لكل عقدة: متى تستعملها، ومقاطع تعليمية مصورة على يوتيوب تفتح خارج التطبيق. اختر مقطعا تظهر فيه اليدان والخيط بوضوح.")}</P>
      {KNOTS.map((k) => (
        <Card key={k.id}>
          <View style={st.head}>
            <H2>{k.name}</H2>
            <Text style={st.level}>{k.level}</Text>
          </View>
          <P>{k.use}</P>
          {k.videos.map(([label, q]) => (
            <Button key={label} title={`▶ ${label}`} kind="ghost" onPress={() => Linking.openURL(youtubeSearch(q))} />
          ))}
          <P mute>💡 {k.tip}</P>
        </Card>
      ))}
      <P mute>{tt("قاعدة لكل العقد: بلل العقدة قبل الشد النهائي، فالاحتكاك الجاف يحرق الخيط ويضعفه.")}</P>
    </Screen>
  );
}

const st = StyleSheet.create({
  head: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  level: { color: C.mute, borderWidth: 1, borderColor: C.line, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 3, fontFamily: F.reg, fontSize: 12 },
});

import { Linking, Text } from "react-native";
import { Card, H2, P, Screen } from "../../components/ui";
import { FES_ATTRIBUTION } from "../../core/tide";
import { C, F } from "../../theme";

const Link = ({ label, url }: { label: string; url: string }) => (
  <Text style={{ color: C.accent, fontFamily: F.semi, textAlign: "left" }} onPress={() => Linking.openURL(url)} accessibilityRole="link">
    {label}
  </Text>
);

export function AboutScreen() {
  return (
    <Screen underHeader>
      <Card>
        <H2>مصادر البيانات</H2>
        <P>المد في البحرين: محطة ميناء سلمان من قاعدة TICON-4 للثوابت التوافقية.</P>
        <P>{FES_ATTRIBUTION}</P>
        <Link label="ترخيص AVISO+" url="https://www.aviso.altimetry.fr/fileadmin/documents/data/License_Aviso.pdf" />
        <P>الطقس والموج وحرارة الماء: Open-Meteo.</P>
        <P>الخرائط: OpenStreetMap عبر OpenFreeMap، والعلامات البحرية من OpenSeaMap.</P>
        <P>طبقة الأعماق: صور مأخوذة من شبكة GEBCO (GEBCO Compilation Group، شبكة GEBCO_2026)، وهي بيانات عامة. لا تتبنى GEBCO هذا التطبيق، والطبقة ليست خريطة ملاحية.</P>
      </Card>
      <Card>
        <H2>تنبيه</H2>
        <P mute>المعلومات في التطبيق للإرشاد. التطبيق ليس أداة ملاحة معتمدة، والالتزام بأنظمة الصيد والمناطق المحظورة مسؤولية المستخدم.</P>
      </Card>
      <P mute>SPACE EXCEL FOR AI W.L.L. · مملكة البحرين</P>
    </Screen>
  );
}

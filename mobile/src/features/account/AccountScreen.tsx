import { Card, H1, H2, P, Screen } from "../../components/ui";

// Optional account. The app is fully usable without it; sign-in (Apple, Google, email code)
// is wired in the next step on top of the Supabase schema already in place.
export function AccountScreen() {
  return (
    <Screen>
      <H1>حسابي</H1>
      <Card>
        <H2>التطبيق يعمل كاملا دون حساب</H2>
        <P>نقاطك وسجلك محفوظة على جهازك. الحساب اختياري، وفائدته:</P>
        <P>• نسخة احتياطية تلقائية، فلا تضيع نقاطك إن ضاع جوالك.</P>
        <P>• مزامنة بين جوالك وجهازك اللوحي.</P>
        <P>• نقل اشتراكك بين آيفون وأندرويد.</P>
        <P mute>نقاطك تبقى خاصة بك، ولا يراها أحد.</P>
      </Card>
      <Card>
        <P mute>تسجيل الدخول بحساب أبل أو قوقل أو رمز إلى بريدك سيتاح قريبا.</P>
      </Card>
    </Screen>
  );
}

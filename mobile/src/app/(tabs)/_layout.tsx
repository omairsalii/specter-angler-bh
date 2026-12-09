import { Redirect } from "expo-router";
import { Tabs } from "expo-router/js-tabs";
import type { ColorValue } from "react-native";
import { IconLog, IconMap, IconMore, IconNow, IconTide } from "../../components/icons";
import { usePlace } from "../../features/place";
import { C, F } from "../../theme";
import { tt } from "../../i18n";

type IconProps = { color: ColorValue };

export default function TabsLayout() {
  const { onboarded } = usePlace();
  if (onboarded === false) return <Redirect href="/welcome" />;
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: C.accent,
        tabBarInactiveTintColor: C.tabIdle,
        tabBarStyle: { backgroundColor: C.tabBg, borderTopColor: C.tabLine, height: 72, paddingTop: 6, paddingBottom: 8 },
        tabBarLabelStyle: { fontFamily: F.semi, fontSize: 11 },
        tabBarItemStyle: { height: 58 },
      }}
    >
      <Tabs.Screen name="index" options={{ title: tt("الآن"), tabBarIcon: (p: IconProps) => <IconNow color={p.color} /> }} />
      <Tabs.Screen name="map" options={{ title: tt("الخريطة"), tabBarIcon: (p: IconProps) => <IconMap color={p.color} /> }} />
      <Tabs.Screen name="tide" options={{ title: tt("المد"), tabBarIcon: (p: IconProps) => <IconTide color={p.color} /> }} />
      <Tabs.Screen name="log" options={{ title: tt("سجلي"), tabBarIcon: (p: IconProps) => <IconLog color={p.color} /> }} />
      <Tabs.Screen name="more" options={{ title: tt("المزيد"), tabBarIcon: (p: IconProps) => <IconMore color={p.color} /> }} />
    </Tabs>
  );
}

import { Redirect } from "expo-router";
import { Tabs } from "expo-router/js-tabs";
import type { ColorValue } from "react-native";
import { IconLog, IconMap, IconMore, IconNow, IconTide } from "../../components/icons";
import { usePlace } from "../../features/place";
import { C, F } from "../../theme";

type IconProps = { color: ColorValue };

export default function TabsLayout() {
  const { onboarded } = usePlace();
  if (onboarded === false) return <Redirect href="/welcome" />;
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: C.accent,
        tabBarInactiveTintColor: "#6f8192",
        tabBarStyle: { backgroundColor: "#040c12", borderTopColor: "#12242e", height: 72, paddingTop: 6, paddingBottom: 8 },
        tabBarLabelStyle: { fontFamily: F.semi, fontSize: 11 },
        tabBarItemStyle: { height: 58 },
      }}
    >
      <Tabs.Screen name="index" options={{ title: "الآن", tabBarIcon: (p: IconProps) => <IconNow color={p.color} /> }} />
      <Tabs.Screen name="map" options={{ title: "الخريطة", tabBarIcon: (p: IconProps) => <IconMap color={p.color} /> }} />
      <Tabs.Screen name="tide" options={{ title: "المد", tabBarIcon: (p: IconProps) => <IconTide color={p.color} /> }} />
      <Tabs.Screen name="log" options={{ title: "سجلي", tabBarIcon: (p: IconProps) => <IconLog color={p.color} /> }} />
      <Tabs.Screen name="more" options={{ title: "المزيد", tabBarIcon: (p: IconProps) => <IconMore color={p.color} /> }} />
    </Tabs>
  );
}

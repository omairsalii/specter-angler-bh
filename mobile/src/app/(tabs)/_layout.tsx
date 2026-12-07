import { Tabs } from "expo-router/js-tabs";
import { Text, type ColorValue } from "react-native";
import { C } from "../../theme";

const icon = (glyph: string) => ({ color }: { color: ColorValue }) => <Text style={{ color, fontSize: 18 }}>{glyph}</Text>;

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: C.accent,
        tabBarInactiveTintColor: C.mute,
        tabBarStyle: { backgroundColor: C.card, borderTopColor: C.line, height: 70, paddingTop: 4, paddingBottom: 8 },
        tabBarLabelStyle: { fontSize: 12, fontWeight: "600" },
        tabBarItemStyle: { height: 58 },
      }}
    >
      <Tabs.Screen name="index" options={{ title: "الآن", tabBarIcon: icon("◉") }} />
      <Tabs.Screen name="map" options={{ title: "الخريطة", tabBarIcon: icon("⌖") }} />
      <Tabs.Screen name="tide" options={{ title: "المد", tabBarIcon: icon("〰") }} />
      <Tabs.Screen name="log" options={{ title: "سجلي", tabBarIcon: icon("✎") }} />
      <Tabs.Screen name="spots" options={{ href: null, title: "نقاطي" }} />
      <Tabs.Screen name="account" options={{ title: "حسابي", tabBarIcon: icon("☺") }} />
    </Tabs>
  );
}

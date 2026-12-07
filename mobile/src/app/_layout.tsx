import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { I18nManager, Platform } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { PlaceProvider } from "../features/place";
import { C } from "../theme";

// Arabic first: right-to-left layout everywhere (native builds also force it via expo-localization).
I18nManager.allowRTL(true);
if (Platform.OS !== "web") I18nManager.forceRTL(true);
if (Platform.OS === "web" && typeof document !== "undefined") {
  document.documentElement.dir = "rtl";
  document.documentElement.lang = "ar";
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <PlaceProvider>
        <StatusBar style="light" />
        <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: C.bg } }}>
          <Stack.Screen name="(tabs)" />
          {/* Secondary pages open over the tabs with a back button. */}
          {[["rig", "ماذا أربط؟"], ["trip", "خطة الرحلة"], ["country", "الدولة"], ["knots", "العقد"], ["spots", "نقاطي"], ["account", "حسابي"], ["about", "عن التطبيق"]].map(([name, title]) => (
            <Stack.Screen
              key={name}
              name={name}
              options={{ headerShown: true, title, headerStyle: { backgroundColor: C.card }, headerTintColor: C.text, headerTitleStyle: { fontWeight: "700" } }}
            />
          ))}
        </Stack>
      </PlaceProvider>
    </SafeAreaProvider>
  );
}

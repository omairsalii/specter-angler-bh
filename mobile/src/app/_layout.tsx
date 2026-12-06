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
        <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: C.bg } }} />
      </PlaceProvider>
    </SafeAreaProvider>
  );
}

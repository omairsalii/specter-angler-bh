import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { I18nManager, Platform } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { useFonts } from "expo-font";
import { ElMessiri_500Medium, ElMessiri_700Bold } from "@expo-google-fonts/el-messiri";
import {
  NotoKufiArabic_400Regular, NotoKufiArabic_500Medium, NotoKufiArabic_600SemiBold, NotoKufiArabic_700Bold,
} from "@expo-google-fonts/noto-kufi-arabic";
import { View } from "react-native";
import { PlaceProvider } from "../features/place";
import { ProProvider } from "../features/pro/pro";
import { C, F, IS_DAY } from "../theme";

// Arabic first: right-to-left layout everywhere (native builds also force it via expo-localization).
I18nManager.allowRTL(true);
if (Platform.OS !== "web") I18nManager.forceRTL(true);
if (Platform.OS === "web" && typeof document !== "undefined") {
  document.documentElement.dir = "rtl";
  document.documentElement.lang = "ar";
}

export default function RootLayout() {
  const [fontsReady, fontError] = useFonts({
    ElMessiri_500Medium, ElMessiri_700Bold,
    NotoKufiArabic_400Regular, NotoKufiArabic_500Medium, NotoKufiArabic_600SemiBold, NotoKufiArabic_700Bold,
  });
  // A moment of plain night sea while the fonts load (they are bundled, so this is short).
  if (!fontsReady && !fontError) return <View style={{ flex: 1, backgroundColor: C.bg }} />;
  return (
    <SafeAreaProvider>
      <PlaceProvider>
        <ProProvider>
        <StatusBar style={IS_DAY ? "dark" : "light"} />
        <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: C.bg } }}>
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="welcome" options={{ animation: "fade" }} />
          <Stack.Screen name="tour" options={{ animation: "fade" }} />
          {/* Secondary pages open over the tabs with a back button. */}
          {[["rig", "ماذا أربط؟"], ["trip", "خطة الرحلة"], ["country", "الدولة"], ["offline", "خرائط دون إنترنت"], ["pro", "الاشتراك"], ["guide", "الدليل"], ["knots", "العقد"], ["spots", "نقاطي"], ["account", "حسابي"], ["report", "تقارير الرحلات"], ["about", "عن التطبيق"]].map(([name, title]) => (
            <Stack.Screen
              key={name}
              name={name}
              options={{ headerShown: true, title, headerStyle: { backgroundColor: C.card }, headerTintColor: C.text, headerTitleStyle: { fontFamily: F.display, fontSize: 19 } }}
            />
          ))}
        </Stack>
        </ProProvider>
      </PlaceProvider>
    </SafeAreaProvider>
  );
}

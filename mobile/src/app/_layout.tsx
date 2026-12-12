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
import { IS_RTL, LANG, tt } from "../i18n";

// Arabic: right-to-left; English: left-to-right. A change of direction shows after the app restarts.
I18nManager.allowRTL(IS_RTL);
if (Platform.OS !== "web") I18nManager.forceRTL(IS_RTL);
if (Platform.OS === "web" && typeof document !== "undefined") {
  document.documentElement.dir = IS_RTL ? "rtl" : "ltr";
  document.documentElement.lang = LANG;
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
          {[["rig", tt("ماذا أربط؟")], ["trip", tt("خطة الرحلة")], ["country", tt("الدولة")], ["offline", tt("خرائط دون إنترنت")], ["pro", tt("الاشتراك")], ["guide", tt("الدليل")], ["knots", tt("العقد")], ["spots", tt("نقاطي")], ["account", tt("حسابي")], ["report", tt("تقارير الرحلات")], ["notes", tt("ملاحظات الصيادين")], ["language", "Language · اللغة"], ["about", tt("عن التطبيق")]].map(([name, title]) => (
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

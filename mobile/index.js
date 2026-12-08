// App entry: Expo Router, plus the Android home-screen widget's background drawer.
import "expo-router/entry";
import { Platform } from "react-native";

if (Platform.OS === "android") {
  const { registerWidgetTaskHandler } = require("react-native-android-widget");
  const { widgetTaskHandler } = require("./src/widget/handler");
  registerWidgetTaskHandler(widgetTaskHandler);
}

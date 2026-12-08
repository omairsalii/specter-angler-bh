import AsyncStorage from "@react-native-async-storage/async-storage";
import { createElement } from "react";
import { Platform } from "react-native";
import type { Row } from "../core/conditions";
import type { Scored } from "../core/score";
import type { Craft } from "../core/safety";
import { buildSnap } from "../core/widgetSnap";
import { FishingWidget } from "./FishingWidget";
import { SNAP_KEY } from "./handler";

/** Save what the widget shows and redraw it, if one is on the home screen. */
export async function updateWidget(place: string, rows: Row[], scored: Scored[], craft: Craft): Promise<void> {
  const snap = buildSnap(place, rows, scored, craft);
  await AsyncStorage.setItem(SNAP_KEY, JSON.stringify(snap));
  if (Platform.OS !== "android") return;
  try {
    const { requestWidgetUpdate } = await import("react-native-android-widget");
    await requestWidgetUpdate({ widgetName: "Fishing", renderWidget: () => createElement(FishingWidget, { snap }) });
  } catch {
    /* an older build without the widget */
  }
}

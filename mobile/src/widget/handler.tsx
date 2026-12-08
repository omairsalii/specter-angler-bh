"use no memo";
// Runs in the background when Android asks the widget to draw (added, every 30 minutes, resized).
import AsyncStorage from "@react-native-async-storage/async-storage";
import type { WidgetTaskHandlerProps } from "react-native-android-widget";
import type { Snap } from "../core/widgetSnap";
import { FishingWidget } from "./FishingWidget";

export const SNAP_KEY = "sa.widget";

export async function readStoredSnap(): Promise<Snap | null> {
  try {
    const s = await AsyncStorage.getItem(SNAP_KEY);
    return s ? (JSON.parse(s) as Snap) : null;
  } catch {
    return null;
  }
}

export async function widgetTaskHandler(props: WidgetTaskHandlerProps) {
  if (props.widgetAction === "WIDGET_DELETED" || props.widgetAction === "WIDGET_CLICK") return;
  props.renderWidget(<FishingWidget snap={await readStoredSnap()} />);
}

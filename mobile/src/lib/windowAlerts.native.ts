// Local notifications before excellent fishing windows. Scheduled on the phone each time the
// forecast loads; nothing leaves the device.
import * as Notifications from "expo-notifications";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Platform } from "react-native";
import type { Window } from "../core/alerts";

export type AlertPrefs = { on: boolean; min: 70 | 80; lead: 1 | 2 | 3 };
export const DEFAULT_ALERTS: AlertPrefs = { on: false, min: 70, lead: 2 };
export const ALERTS_SUPPORTED = true;
const PREFS = "sa.alerts", IDS = "sa.alerts.ids";

export async function alertPrefs(): Promise<AlertPrefs> {
  try {
    return { ...DEFAULT_ALERTS, ...JSON.parse((await AsyncStorage.getItem(PREFS)) ?? "{}") };
  } catch {
    return DEFAULT_ALERTS;
  }
}

/** Saves the choice; turning on asks for permission (false if refused). */
export async function setAlertPrefs(p: AlertPrefs): Promise<boolean> {
  if (p.on) {
    let perm = await Notifications.getPermissionsAsync();
    if (!perm.granted) perm = await Notifications.requestPermissionsAsync();
    if (!perm.granted) {
      await AsyncStorage.setItem(PREFS, JSON.stringify({ ...p, on: false }));
      return false;
    }
  } else await cancelWindowAlerts();
  await AsyncStorage.setItem(PREFS, JSON.stringify(p));
  return true;
}

export async function cancelWindowAlerts(): Promise<void> {
  try {
    const ids: string[] = JSON.parse((await AsyncStorage.getItem(IDS)) ?? "[]");
    await Promise.all(ids.map((id) => Notifications.cancelScheduledNotificationAsync(id).catch(() => undefined)));
  } catch {
    /* nothing scheduled */
  }
  await AsyncStorage.removeItem(IDS);
}

const T = new Intl.DateTimeFormat("ar-BH-u-nu-latn", { hour: "numeric", minute: "2-digit" });
const D = new Intl.DateTimeFormat("ar-BH-u-nu-latn", { weekday: "long" });

export async function scheduleWindowAlerts(list: { w: Window; at: Date }[], place: string): Promise<number> {
  await cancelWindowAlerts();
  const perm = await Notifications.getPermissionsAsync();
  if (!perm.granted || !list.length) return 0;
  if (Platform.OS === "android") {
    await Notifications.setNotificationChannelAsync("windows", { name: "أوقات الصيد الممتازة", importance: Notifications.AndroidImportance.DEFAULT });
  }
  const ids: string[] = [];
  for (const { w, at } of list) {
    const sameDay = at.toDateString() === w.start.toDateString();
    const when = `${sameDay ? "اليوم" : D.format(w.start)} من ${T.format(w.start)} إلى ${T.format(w.end)}`;
    try {
      ids.push(
        await Notifications.scheduleNotificationAsync({
          content: { title: `وقت صيد ممتاز في ${place}`, body: `${when}. التقييم ${w.peak} من 100، ${w.tide}. راجع حالة البحر قبل الخروج.` },
          trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: at, channelId: "windows" },
        }),
      );
    } catch {
      /* skip this one */
    }
  }
  await AsyncStorage.setItem(IDS, JSON.stringify(ids));
  return ids.length;
}

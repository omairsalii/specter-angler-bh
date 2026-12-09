// Local notifications before excellent fishing windows. Scheduled on the phone each time the
// forecast loads; nothing leaves the device.
import * as Notifications from "expo-notifications";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Platform } from "react-native";
import type { Window } from "../core/alerts";
import { LOCALE, tt } from "../i18n";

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

const TITLE = tt("وقت صيد ممتاز");
const isOurs = (r: Notifications.NotificationRequest) =>
  r.identifier.startsWith("window-") || (r.content.data as { kind?: string } | null)?.kind === "window" || (r.content.title ?? "").startsWith(TITLE);

/** Removes every window alert still waiting, including any left behind by older versions. */
export async function cancelWindowAlerts(): Promise<void> {
  try {
    const all = await Notifications.getAllScheduledNotificationsAsync();
    await Promise.all(all.filter(isOurs).map((r) => Notifications.cancelScheduledNotificationAsync(r.identifier).catch(() => undefined)));
  } catch {
    /* nothing scheduled */
  }
  await AsyncStorage.multiRemove([IDS, SIG]);
}

/** Clears window alerts already sitting in the notification shade (the app is open anyway). */
async function clearShown() {
  try {
    const shown = await Notifications.getPresentedNotificationsAsync();
    await Promise.all(shown.filter((n) => isOurs(n.request)).map((n) => Notifications.dismissNotificationAsync(n.request.identifier)));
  } catch {
    /* not supported here */
  }
}

const T = new Intl.DateTimeFormat(LOCALE, { hour: "numeric", minute: "2-digit" });
const D = new Intl.DateTimeFormat(LOCALE, { weekday: "long" });
const SIG = "sa.alerts.sig";
const dayKey = (d: Date) => `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;

// Several screens load the forecast at once; run one plan at a time so alerts never double up.
let chain: Promise<number> = Promise.resolve(0);

export function scheduleWindowAlerts(list: { w: Window; at: Date }[], place: string): Promise<number> {
  chain = chain.catch(() => 0).then(() => plan(list, place));
  return chain;
}

async function plan(list: { w: Window; at: Date }[], place: string): Promise<number> {
  await clearShown();
  const perm = await Notifications.getPermissionsAsync();
  if (!perm.granted) return 0;
  // Same alerts as last time: leave them alone.
  const sig = JSON.stringify([place, list.map(({ w, at }) => [+w.start, +w.end, w.peak, +at])]);
  const all = await Notifications.getAllScheduledNotificationsAsync().catch(() => []);
  if ((await AsyncStorage.getItem(SIG)) === sig && all.filter(isOurs).length === list.length) return list.length;
  await cancelWindowAlerts();
  if (!list.length) return 0;
  if (Platform.OS === "android") {
    await Notifications.setNotificationChannelAsync("windows", { name: tt("أوقات الصيد الممتازة"), importance: Notifications.AndroidImportance.DEFAULT });
  }
  let n = 0;
  for (const { w, at } of list) {
    const sameDay = at.toDateString() === w.start.toDateString();
    const when = tt("{0} من {1} إلى {2}", sameDay ? tt("اليوم") : D.format(w.start), T.format(w.start), T.format(w.end));
    try {
      await Notifications.scheduleNotificationAsync({
        // One fixed id per day: scheduling again replaces it instead of adding a copy.
        identifier: `window-${dayKey(w.start)}`,
        content: { title: tt("{0} في {1}", TITLE, place), body: tt("{0}. التقييم {1} من 100، {2}. راجع حالة البحر قبل الخروج.", when, w.peak, w.tide), data: { kind: "window", start: +w.start } },
        trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: at, channelId: "windows" },
      });
      n++;
    } catch {
      /* skip this one */
    }
  }
  await AsyncStorage.setItem(SIG, sig);
  return n;
}

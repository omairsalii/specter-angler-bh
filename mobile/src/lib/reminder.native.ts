// Local reminder on the phone when the angler is due back. Nothing leaves the device.
import * as Notifications from "expo-notifications";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Platform } from "react-native";
import { tt } from "../i18n";

const KEY = "sa.tripReminder";

Notifications.setNotificationHandler({
  handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false }),
});

export async function scheduleReturnReminder(at: Date, place: string): Promise<boolean> {
  let perm = await Notifications.getPermissionsAsync();
  if (!perm.granted) perm = await Notifications.requestPermissionsAsync();
  if (!perm.granted) return false;
  if (Platform.OS === "android") {
    await Notifications.setNotificationChannelAsync("trip", { name: tt("موعد العودة"), importance: Notifications.AndroidImportance.HIGH });
  }
  await cancelReturnReminder();
  const id = await Notifications.scheduleNotificationAsync({
    content: { title: tt("حان موعد عودتك"), body: tt("خطتك من {0}: طمئن أهلك، أو حدث الخطة إن تأخرت.", place) },
    trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: at, channelId: "trip" },
  });
  await AsyncStorage.setItem(KEY, JSON.stringify({ id, at: +at }));
  return true;
}

export async function cancelReturnReminder(): Promise<void> {
  const raw = await AsyncStorage.getItem(KEY);
  if (!raw) return;
  try {
    await Notifications.cancelScheduledNotificationAsync(JSON.parse(raw).id);
  } catch {
    /* already fired */
  }
  await AsyncStorage.removeItem(KEY);
}

export async function activeReminder(): Promise<Date | null> {
  const raw = await AsyncStorage.getItem(KEY);
  if (!raw) return null;
  const at = new Date(JSON.parse(raw).at);
  return +at > Date.now() ? at : null;
}

/** An alert right now (anchor dragging), loud even if the screen is dimmed. */
export async function alertNow(title: string, body: string): Promise<void> {
  try {
    let perm = await Notifications.getPermissionsAsync();
    if (!perm.granted) perm = await Notifications.requestPermissionsAsync();
    if (!perm.granted) return;
    if (Platform.OS === "android") {
      await Notifications.setNotificationChannelAsync("alarm", { name: tt("منبه المرساة"), importance: Notifications.AndroidImportance.MAX, vibrationPattern: [0, 800, 400, 800] });
    }
    await Notifications.scheduleNotificationAsync({ content: { title, body, sound: true }, trigger: Platform.OS === "android" ? { channelId: "alarm" } : null });
  } catch {
    /* the on-screen alarm still runs */
  }
}

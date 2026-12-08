// The web preview has no scheduled notifications.
import type { Window } from "../core/alerts";
export type AlertPrefs = { on: boolean; min: 70 | 80; lead: 1 | 2 | 3 };
export const DEFAULT_ALERTS: AlertPrefs = { on: false, min: 70, lead: 2 };
export const ALERTS_SUPPORTED = false;
export const alertPrefs = async (): Promise<AlertPrefs> => DEFAULT_ALERTS;
export const setAlertPrefs = async (_p: AlertPrefs): Promise<boolean> => false;
export const scheduleWindowAlerts = async (_l: { w: Window; at: Date }[], _p: string): Promise<number> => 0;
export const cancelWindowAlerts = async (): Promise<void> => {};

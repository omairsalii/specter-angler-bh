import type { Window } from "../core/alerts";
export type AlertPrefs = { on: boolean; min: 70 | 80; lead: 1 | 2 | 3 };
export const DEFAULT_ALERTS: AlertPrefs;
export function alertPrefs(): Promise<AlertPrefs>;
export function setAlertPrefs(p: AlertPrefs): Promise<boolean>;
export function scheduleWindowAlerts(list: { w: Window; at: Date }[], place: string): Promise<number>;
export function cancelWindowAlerts(): Promise<void>;
export const ALERTS_SUPPORTED: boolean;

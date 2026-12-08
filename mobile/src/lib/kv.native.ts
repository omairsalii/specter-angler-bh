// Synchronous key-value store (for settings needed before the first screen draws).
import { Storage } from "expo-sqlite/kv-store";

export function getSync(k: string): string | null {
  try {
    return Storage.getItemSync(k);
  } catch {
    return null;
  }
}
export function setSync(k: string, v: string): void {
  try {
    Storage.setItemSync(k, v);
  } catch {
    /* not saved */
  }
}

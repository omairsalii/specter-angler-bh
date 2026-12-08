const ls = () => (globalThis as { localStorage?: Storage }).localStorage;
export const getSync = (k: string): string | null => ls()?.getItem(k) ?? null;
export const setSync = (k: string, v: string): void => ls()?.setItem(k, v);

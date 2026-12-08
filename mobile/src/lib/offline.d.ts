export type Area = { id: string; name: string; percent: number; done: boolean; sizeMb: number };
export const OFFLINE_SUPPORTED: boolean;
export function listAreas(): Promise<Area[]>;
export function saveArea(name: string, b: [number, number, number, number], onProgress: (pct: number) => void): Promise<void>;
export function deleteArea(id: string): Promise<void>;
export function tileEstimate(b: [number, number, number, number]): number;

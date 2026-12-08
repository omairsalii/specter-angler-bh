export type Area = { id: string; name: string; percent: number; done: boolean; sizeMb: number };
export const OFFLINE_SUPPORTED = false;
export const listAreas = async (): Promise<Area[]> => [];
export const saveArea = async (_n: string, _b: [number, number, number, number], _p: (pct: number) => void) => {};
export const deleteArea = async (_id: string) => {};
export const tileEstimate = (_b: [number, number, number, number]) => 0;

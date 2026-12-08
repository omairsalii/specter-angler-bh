export type Plan = { id: string; title: string; price: string; period: string; trial?: string; pkg: unknown };
export const PURCHASES_READY: boolean;
export function proStatus(): Promise<boolean>;
export function onProChange(cb: (pro: boolean) => void): () => void;
export function plans(): Promise<Plan[]>;
export function buy(p: Plan): Promise<boolean>;
export function restore(): Promise<boolean>;
export function identify(userId: string | null): Promise<void>;

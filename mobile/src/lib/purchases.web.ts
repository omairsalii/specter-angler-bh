export type Plan = { id: string; title: string; price: string; period: string; trial?: string; pkg: unknown };
export const PURCHASES_READY = false;
export const proStatus = async () => false;
export const onProChange = (_cb: (pro: boolean) => void) => () => {};
export const plans = async (): Promise<Plan[]> => [];
export const buy = async (_p: Plan) => false;
export const restore = async () => false;
export const identify = async (_id: string | null) => {};

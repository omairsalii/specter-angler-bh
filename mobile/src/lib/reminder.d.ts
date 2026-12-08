export function scheduleReturnReminder(at: Date, place: string): Promise<boolean>;
export function cancelReturnReminder(): Promise<void>;
export function activeReminder(): Promise<Date | null>;
export function alertNow(title: string, body: string): Promise<void>;

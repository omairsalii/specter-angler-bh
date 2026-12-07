export function scheduleReturnReminder(at: Date, place: string): Promise<boolean>;
export function cancelReturnReminder(): Promise<void>;
export function activeReminder(): Promise<Date | null>;

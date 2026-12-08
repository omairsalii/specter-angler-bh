// The web preview has no scheduled notifications; the plan can still be shared.
export async function scheduleReturnReminder(_at: Date, _place: string): Promise<boolean> {
  return false;
}
export async function cancelReturnReminder(): Promise<void> {}
export async function activeReminder(): Promise<Date | null> {
  return null;
}

export async function alertNow(_t: string, _b: string): Promise<void> {}

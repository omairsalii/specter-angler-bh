// Web preview only: picked images arrive as short-lived blob URLs, so we keep a small data URL instead.
export async function keepPhoto(pickedUri: string): Promise<string> {
  return pickedUri;
}

export function dropPhoto(_uri: string) {
  /* nothing stored outside the trip record on web */
}

export const PICKER_BASE64 = true;

// Trip photos are copied into the app's own documents folder, so they survive the gallery being cleaned
// and are removed with the trip. Optional cloud backup (account) uploads them to the private bucket later.
import { Directory, File, Paths } from "expo-file-system";

const dir = () => {
  const d = new Directory(Paths.document, "trip-photos");
  if (!d.exists) d.create({ idempotent: true, intermediates: true });
  return d;
};

export async function keepPhoto(pickedUri: string): Promise<string> {
  const src = new File(pickedUri);
  const ext = (src.extension || ".jpg").toLowerCase();
  const dest = new File(dir(), `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}${ext}`);
  src.copySync(dest);
  return dest.uri;
}

export function dropPhoto(uri: string) {
  try {
    const f = new File(uri);
    if (f.exists) f.delete();
  } catch {
    /* already gone */
  }
}

/** Ask the picker for a base64 copy? Not needed on native: files are copied. */
export const PICKER_BASE64 = false;

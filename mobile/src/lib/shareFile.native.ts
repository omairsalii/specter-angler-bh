import { File, Paths } from "expo-file-system";
import * as Sharing from "expo-sharing";

/** Write text to a temporary file and open the share sheet (WhatsApp, Files, Drive, email...). */
export async function shareTextFile(name: string, text: string, mime: string): Promise<void> {
  const f = new File(Paths.cache, name);
  if (f.exists) f.delete();
  f.create();
  f.write(text);
  await Sharing.shareAsync(f.uri, { mimeType: mime, dialogTitle: name });
}

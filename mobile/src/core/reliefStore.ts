// Web preview and tests: keep the image in memory as a data URL.
const cache = new Map<string, string>();
const b64 = (u8: Uint8Array) => {
  let s = "";
  for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode(...u8.subarray(i, i + 0x8000));
  return btoa(s);
};
export async function reliefUrl(id: string, make: () => Uint8Array): Promise<string | null> {
  let u = cache.get(id);
  if (!u) {
    await new Promise((r) => setTimeout(r, 0)); // let the map draw first
    u = `data:image/png;base64,${b64(make())}`;
    cache.set(id, u);
  }
  return u;
}

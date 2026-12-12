// The web preview and tests cannot read GitHub release files (no CORS): no data packs there.
export function packLoader(_base: string, _dir: string) {
  return { load: async (_key: string): Promise<Uint8Array | null> => null, drop: (_key: string) => undefined };
}

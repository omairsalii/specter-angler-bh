// The web preview and tests cannot read GitHub release files (no CORS): no harbour pins there.
export const loadHarbourTile = async (_key: string): Promise<Uint8Array | null> => null;
export const dropHarbourTile = (_key: string) => undefined;

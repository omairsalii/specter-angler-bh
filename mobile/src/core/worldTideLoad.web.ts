// The web preview cannot read GitHub release files (no CORS): bundled seas only.
export const loadTile = async (_key: string): Promise<Uint8Array | null> => null;
export const savedTiles = (): string[] => [];

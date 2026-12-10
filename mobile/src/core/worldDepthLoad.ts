// The web preview and tests cannot read GitHub release files (no CORS): the bundled Gulf only.
export const loadDepthTile = async (_key: string): Promise<Uint8Array | null> => null;
export const dropDepthTile = (_key: string) => undefined;

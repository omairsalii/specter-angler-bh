/** The tile file's bytes (from the phone, else downloaded and kept), or null if there is none. */
export function loadTile(key: string): Promise<Uint8Array | null>;
export function savedTiles(): string[];

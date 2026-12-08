// Optional account: copies the angler's own spots to the cloud and back. The device stays the
// main copy; the cloud is a backup that follows the angler to a new phone.
import { spotsStore, type Spot } from "./local";
import { supabase } from "./supabase";

type Row = { id: string; name: string; kind: Spot["kind"]; lat: number; lng: number; notes: string | null; created_at: string; updated_at: string };

export async function syncSpots(): Promise<{ up: number; down: number }> {
  const { data: u } = await supabase.auth.getUser();
  if (!u.user) return { up: 0, down: 0 };

  // Removals made on this phone.
  const del = await spotsStore.deletedQueue();
  if (del.length) {
    await supabase.from("spots").update({ deleted_at: new Date().toISOString() }).in("id", del);
    await spotsStore.clearDeleted();
  }

  let local = await spotsStore.all();
  let up = 0;
  for (const s of local.filter((x) => !x.remoteId)) {
    const { data, error } = await supabase
      .from("spots")
      .insert({ name: s.name, kind: s.kind, notes: s.notes ?? null, geom: `SRID=4326;POINT(${s.lng} ${s.lat})` })
      .select("id")
      .single();
    if (!error && data) {
      s.remoteId = data.id as string;
      up++;
    }
  }

  const { data: rows } = await supabase.from("spots").select("id,name,kind,lat,lng,notes,created_at,updated_at").is("deleted_at", null);
  const known = new Set(local.map((s) => s.remoteId).filter(Boolean));
  let down = 0;
  for (const r of (rows ?? []) as Row[]) {
    if (known.has(r.id)) continue;
    local = [
      ...local,
      {
        id: r.id, remoteId: r.id, name: r.name, kind: r.kind, lat: r.lat, lng: r.lng, notes: r.notes ?? undefined,
        createdAt: Date.parse(r.created_at), updatedAt: Date.parse(r.updated_at),
      },
    ];
    down++;
  }
  await spotsStore.replaceAll(local);
  return { up, down };
}

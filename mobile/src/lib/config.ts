// Public project values. The publishable key is meant to ship inside the app:
// what a user can read or write is enforced by row level security on the server.
// Never put a secret / service_role key here.
export const SUPABASE_URL = "https://mnphskjkudefjinosewk.supabase.co";
export const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_o8XkXrlWgz5T7Ewn5yEEeA_iMkndWL0";

/** Weather/sea proxy (Supabase Edge Function "conditions"). Until it is deployed the app calls Open-Meteo directly. */
export const CONDITIONS_PROXY = `${SUPABASE_URL}/functions/v1/conditions`;

/** Default map centre until the angler saves a spot or shares a location. */
export const DEFAULT_POINT = { lat: 26.1, lng: 50.55, name: "البحرين" };

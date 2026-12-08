// Public project values. The publishable key is meant to ship inside the app:
// what a user can read or write is enforced by row level security on the server.
// Never put a secret / service_role key here.
export const SUPABASE_URL = "https://mnphskjkudefjinosewk.supabase.co";
export const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_o8XkXrlWgz5T7Ewn5yEEeA_iMkndWL0";

/** Weather/sea proxy (Supabase Edge Function "conditions"). Until it is deployed the app calls Open-Meteo directly. */
export const CONDITIONS_PROXY = `${SUPABASE_URL}/functions/v1/conditions`;


/** Sign-in methods switched on once their provider is set up in Supabase (needs the store developer accounts). */
export const AUTH = { email: true, apple: false, google: false };

/**
 * Store subscriptions through RevenueCat. The public SDK keys (appl_... / goog_...) go here once
 * the App Store and Google Play developer accounts exist. Empty keys = subscriptions off.
 * PRO_ENFORCED stays false until launch, so every feature stays open while we test.
 */
export const REVENUECAT = { ios: "", android: "", entitlement: "pro" };
export const PRO_ENFORCED = false;

/**
 * Satellite imagery for the map ("قمر صناعي"). The provider can change without touching the
 * screens. The Google key is not kept in the repository: the live-update workflow fills it from
 * the GitHub secret GOOGLE_MAPS_KEY. Restrict that key to the Map Tiles API, with a daily cap.
 */
export const SATELLITE = {
  provider: (process.env.EXPO_PUBLIC_GOOGLE_MAPS_KEY ? "google" : "none") as "google" | "none",
  googleKey: process.env.EXPO_PUBLIC_GOOGLE_MAPS_KEY ?? "",
};

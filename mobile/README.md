# Specter Angler — mobile (phase 1 foundation)

The Gulf-wide rebuild in React Native / Expo (SDK 58, Expo Router). It lives beside the current
web app and does not touch it: the web app and its APK keep working as before.

## What is here

| Path | What |
|---|---|
| `src/core/` | Pure logic ported 1:1 from the web app: tide (Mina Salman harmonics), solunar, sun/moon, fishing score, Open-Meteo conditions |
| `src/features/` | Screens: Now (score), Map, Tide, My spots, Account |
| `src/features/map/` | MapLibre map: `SpotMap.native.tsx` (MapLibre Native, needs a dev build) and `SpotMap.web.tsx` (maplibre-gl). OpenFreeMap base, OpenSeaMap sea marks, tap to add a private spot |
| `../supabase/functions/conditions/` | Weather proxy: keeps the Open-Meteo key on the server, caches each ~5 km cell for an hour, serves stale data if upstream is down |
| `src/lib/local.ts` | Local-first storage: spots and tide calibrations stay on the device |
| `src/lib/supabase.ts` | Supabase client for the optional account (session kept in SecureStore) |
| `tests/parity.test.ts` | Proves the new tide and solunar give exactly the web app's numbers |
| `../supabase/migrations/0001_init.sql` | Database: spots, catches, tide calibrations, partner waitlist, private photo bucket, account deletion; owner-only RLS |

## Commands

```bash
npm install
npm test            # parity tests (TZ=Asia/Bahrain)
npm run typecheck
npx expo start      # dev server (Expo Go / dev build / web)
npx expo export --platform web
```

## Decisions (6 Dec 2026)

- The app works fully without an account. The account is optional: backup, sync, moving a subscription between iOS and Android.
- Version 1 is for anglers only: no partners, ads or selling. A partner waitlist table exists for v2.
- Subscriptions go through the App Store / Google Play; paid data is served only after the server verifies the receipt.
- Database region: Europe (Frankfurt).

## Weather proxy

The app asks `functions/v1/conditions`; if that is not deployed it falls back to Open-Meteo directly
(fine while building; the free tier is non-commercial only). At launch: buy an Open-Meteo commercial
plan and set the secret `OPEN_METEO_KEY` on the function. Check the customer hostnames in the
Open-Meteo dashboard at that point (the function assumes `customer-api` / `customer-marine-api`).

Deploy from the dashboard: Edge Functions → Deploy a new function → editor → name `conditions`,
paste `supabase/functions/conditions/index.ts`, and turn off "Verify JWT" (publishable keys are not JWTs).
Then run `0002_weather_cache.sql`.

## Map notes

- Native map needs a development build (`eas build --profile development`); it does not run in Expo Go.
- Web needs the map worker in `public/` (copied by `postinstall`).
- Keep the attribution visible. Before launch, confirm OpenSeaMap tile usage terms for an app of our size.

## Next

1. Run `0001_init.sql` and `0002_weather_cache.sql` in the Supabase SQL editor; deploy `conditions`.
2. Catch log with photos.
3. Port the lure teacher, 3D knots and the full tide card (gauge, coefficient, 30-day bars).
4. Optional sign-in (Apple, Google, email code) and sync.
5. Gulf-wide tides from FES2022 once AVISO+ access is granted.

# Specter Angler — mobile (phase 1 foundation)

The Gulf-wide rebuild in React Native / Expo (SDK 58, Expo Router). It lives beside the current
web app and does not touch it: the web app and its APK keep working as before.

## What is here

| Path | What |
|---|---|
| `src/core/` | Pure logic ported 1:1 from the web app: tide (Mina Salman harmonics), solunar, sun/moon, fishing score, Open-Meteo conditions |
| `src/features/` | Screens: Now (score), Tide, My spots, Account |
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

## Next

1. Run `0001_init.sql` in the Supabase SQL editor.
2. Map (MapLibre) with tap-to-add spot, then the catch log with photos.
3. Port the lure teacher, 3D knots and the full tide card (gauge, coefficient, 30-day bars).
4. Optional sign-in (Apple, Google, email code) and sync.
5. Gulf-wide tides from FES2022 once AVISO+ access is granted.

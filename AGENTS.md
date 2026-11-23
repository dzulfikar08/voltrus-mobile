This is the Voltrus ERP mobile app: Expo / React Native. The server and the web console live in the separate voltrus-erp repo; paths below that start with `voltrus-erp/` refer to it. Prioritize mobile-first patterns, performance, and cross-platform compatibility.

## Expo has changed: do not trust your training data

Expo ships breaking changes every SDK release. APIs you remember are likely renamed, moved, or removed. Before writing any code that touches an Expo, EAS, or React Native API:

1. Read the major version of the `expo` package in `package.json` (58).
2. Fetch the matching versioned docs: `https://docs.expo.dev/versions/v58.0.0/`
3. For anything else, fetch https://docs.expo.dev/llms.txt and follow its links; never answer from memory.

In SDK 58, React Navigation types come from `expo-router` (for example `NativeStackNavigationOptions`), not `@react-navigation/*`.

## Commands

```bash
bunx expo install <package>  # ALWAYS use instead of bun add: resolves SDK-compatible versions
bunx expo start              # dev server (Expo Go or a development build)
bunx expo lint               # lint
bun run typecheck            # tsc --noEmit
bun test ./src/              # unit tests for the pure modules in src/lib and src/i18n
bun run labels [voltrus-erp] # copy record, field and status labels from voltrus-erp/console/src/i18n.ts
bunx expo-doctor             # diagnose dependency and config issues
```

Run lint, typecheck and tests before declaring any task done. CI runs them on every push and pull request.

## Structure

- Routes live in `src/app/` (Expo Router). `(tabs)/` holds one folder per tab, each its own stack, so a new console area becomes a new tab folder or a screen inside one. Keep non-route code in `src/lib` (pure logic, tested), `src/components`, `src/i18n`, `src/theme`.
- `src/lib/api.ts` is the only HTTP client: the signed-in company's origin plus `Authorization: Bearer <session token>`. A 401 signs the person out.
- Strings: every user-visible string is in `src/i18n/strings.ts` in English and Indonesian with identical keys (a test checks this). Record, field and status labels come from the console via `bun run labels`; do not edit `console-labels.json` by hand.
- Proposal display follows `voltrus-erp/console/src/components/proposals/proposal-card.tsx`; `src/lib/diff.ts` is a copy of `voltrus-erp/console/src/lib/diff.ts`. Keep them in step.

## Server contract

- Sign-in: Better Auth with the `bearer` plugin (`voltrus-erp/src/auth/better-auth.ts`). The app posts to `/api/auth/sign-in/username|email`, reads `set-auth-token`, and sends it as a bearer. `resolveAuth` (`voltrus-erp/src/auth.ts`) turns a signed bearer into a session context: the person's own role, never an agent token.
- Company host: `<company>.app.erp.voltrus.id`, checked with `GET /healthz` before sign-in.
- Push: `POST /api/me/push-devices` after sign-in, `DELETE /api/me/push-devices?token=` on sign-out; the server pushes `proposal_pending` notices (`voltrus-erp/src/push.ts`) with `data: { type: 'proposal', proposalId }`.
- Assistant: the VoltrusChat Durable Object at `/agents/voltrus-chat/<agent_name>` (WebSocket, protocol in `src/lib/chat.ts`), history at `.../get-messages`. Its writes are proposals.
- REST routes are in the live spec at `/api/spec`; new server routes need an entry in `voltrus-erp/src/api-registry`.

## Building with EAS

Store builds run on GitHub Actions (`.github/workflows/release.yml`) with `eas build --local`, so they use no EAS build credits; `eas submit` uploads them. Over-the-air updates: `bunx eas-cli update`. Docs: https://docs.expo.dev/eas/index.md

## Rules

- `ios/` and `android/` are generated (Continuous Native Generation) and gitignored. Never create or edit them by hand; configure native behavior in `app.json` and config plugins.
- Expo Go only includes its bundled native modules, and has no remote push on Android. Push needs a development build: `bunx expo run:android`, or `bunx eas-cli build --profile development`.
- Prefer Expo modules over third-party libraries. Never call the system `Alert` for app dialogs.
- Plain copy, no em dashes, no buzzwords. Never publish to the stores, push an EAS update to production, or deploy the server without the owner's go-ahead.

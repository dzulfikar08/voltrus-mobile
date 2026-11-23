# Voltrus ERP for Android and iPhone

The phone app for [Voltrus ERP](https://voltrus.id/voltrus-erp/). People sign in
to their company's Voltrus and can:

- **Approve changes.** Proposals waiting for them (from colleagues or from the
  Assistant) arrive as push notifications. They open one, check what changes,
  and approve or reject it.
- **Read reports:** income, finance (receivables and payables) and stock.
- **Ask the Assistant** about their company's data. Anything it wants to change
  becomes a proposal for someone to approve.

The app is in Indonesian and English. It is an Expo / React Native app; the
server and the web console are in the separate voltrus-erp repo.

Licensed under the [GNU AGPL v3](LICENSE) or later.

## Run it

```bash
bun install
bunx expo start
```

Sign in with a company name (for example `joyodigitama`, which becomes
`joyodigitama.app.erp.voltrus.id`) or a full host. Against a local voltrus-erp
server on port 8791, run `adb reverse tcp:8791 tcp:8791` for the Android
emulator and sign in to `localhost:8791`.

Expo Go is enough for everything except push notifications, which need a
development build (`bunx expo run:android`).

Before sending a change: `bun run typecheck`, `bun run lint` and `bun run test`.
`AGENTS.md` describes the structure and the rules.

## Releases

Store builds run on GitHub Actions (`.github/workflows/release.yml`) with
`eas build --local`: iOS on the `xcode-27` runner, Android on Ubuntu. Pushing a
`v*` tag builds both and uploads them to TestFlight and the Play internal track.
Sending a version to App Review or to production is done by hand in the stores.

Each store build needs a higher `ios.buildNumber` and `android.versionCode` in
`app.json`. `runtimeVersion` follows the app version, so a native change (SDK
upgrade, new native module, config plugin) also needs a new `version`;
otherwise an over-the-air update for the new binary would reach the old one too.

The workflow needs two repository secrets:

- `EXPO_TOKEN`: an Expo access token for the account that owns the EAS project.
- `SIGNING_BUNDLE`: the signing files, made from a local checkout that has them:
  `tar -cz credentials.json secrets | base64 -w0 | gh secret set SIGNING_BUNDLE`.
  `credentials.json` points at `secrets/`: the iOS distribution certificate
  and App Store profile, the Android upload keystore, the App Store Connect API
  key and the Play service account. None of them are in git.

Store texts are in `store/listing.md` (`node store/check-lengths.mjs` checks
the limits); screenshots and graphics are in `store/`.

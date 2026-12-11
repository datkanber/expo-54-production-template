# Contributing to Expo 54 Production Template

Thank you for considering a contribution to this template. The goal of this repository is to stay lean, strictly typed, accessible, and honest about what is verified versus what depends on real release accounts and devices.

## Principles

- Keep the project on **Expo SDK 54** with the **New Architecture** enabled and Continuous Native Generation (do not commit `ios/` or `android/`).
- Keep dependencies minimal. Do not add Redux, NativeWind, Axios, analytics, crash reporting, social auth, or in-app purchases to the base template.
- Install Expo or React Native native packages exclusively with `npx expo install <package>`.
- Keep route files under `src/app/` thin; place feature logic, hooks, services, and UI under `src/features/<feature>/`.
- Update English (`src/i18n/locales/en.json`) and Turkish (`src/i18n/locales/tr.json`) strings together whenever user-visible copy changes.
- Preserve accessibility semantics (`accessibilityRole`, `accessibilityLabel`, font scaling, non-color-only error states, and ~44pt touch targets).

## Getting started

1. Fork the repository and clone your fork locally.
2. Select Node.js `24.17.0` LTS (see `.nvmrc`) and install dependencies:

   ```sh
   npm ci
   ```

3. Create a focused branch from `main`:

   ```sh
   git checkout -b feat/your-short-topic
   ```

4. Make your changes and add or update tests under `tests/`.

## Quality gate

Run these checks locally before opening a pull request:

```sh
npm run validate
npx expo install --check
npx expo-doctor
```

`npm run validate` runs Prettier format checks, ESLint (`--max-warnings=0`), strict TypeScript checking, and the Jest test suite.

## Pull request guidelines

- Keep each pull request focused on a single improvement, fix, or documentation update.
- Use clear, descriptive titles and explain _why_ the change is useful.
- Do not include secrets, `.env` files, store credentials, or generated native directories.
- Update relevant documentation under `docs/` when changing architecture, environment variables, privacy behavior, or release guidance.
- Never claim physical-device, TestFlight, or store-submission verification unless it was genuinely executed and evidenced.

## Code of conduct

Please follow the [Code of Conduct](CODE_OF_CONDUCT.md) in all interactions.

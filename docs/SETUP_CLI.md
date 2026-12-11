# Project Setup CLI

Use the built-in, zero-dependency setup script to replace the template's identity placeholders in one validated step instead of editing multiple files by hand.

## Interactive usage

```sh
npm run setup
```

The CLI prompts for your application name, Expo slug, owner, URL scheme, iOS bundle identifier, Android package name, and initial version, suggesting safe defaults as you go.

## Non-interactive usage (CI / automation)

```sh
npm run setup -- \
  --name "Acme Mobile" \
  --slug acme-mobile \
  --owner acme-org \
  --scheme acmemobile \
  --ios-bundle com.acme.mobile \
  --android-package com.acme.mobile \
  --version 1.0.0
```

Add `--dry-run` to validate your values and preview the resolved identity without writing any files:

```sh
npm run setup -- \
  --name "Acme Mobile" \
  --slug acme-mobile \
  --owner acme-org \
  --scheme acmemobile \
  --ios-bundle com.acme.mobile \
  --android-package com.acme.mobile \
  --dry-run
```

## What it updates

- `app.identity.json` (single source of truth consumed by `app.config.ts` and `src/config/app.ts`)
- `package.json` (`name` and `version`)
- `.maestro/smoke-test.yaml` (`appId`)

## What remains manual

Code cannot complete account-backed or legal release steps. After running `npm run setup`:

1. Verify configuration with `npx expo config --type public` and `npm run validate`.
2. Replace template artwork in `assets/` with final licensed assets.
3. Link your Expo account with `eas init` when ready for cloud builds.
4. Review `docs/PROJECT_SETUP.md`, `docs/PRIVACY_DATA_INVENTORY.md`, and `docs/RELEASE_CHECKLIST.md`.

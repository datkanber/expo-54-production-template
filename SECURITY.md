# Security Policy

## Supported Versions

Security fixes are maintained on the `main` branch for the current Expo SDK 54 baseline.

| Version | Supported |
| ------- | --------- |
| `main`  | Yes       |

## Mobile Security Baseline

This repository ships with explicit client-side boundaries:

- Every `EXPO_PUBLIC_*` environment variable is bundled into the mobile app and is publicly readable; never place secrets, tokens, or private keys in `EXPO_PUBLIC_*`.
- Non-sensitive user preferences use `AsyncStorage`; sensitive local tokens must use `expo-secure-store` via `src/lib/storage/secure-storage.ts`.
- Production API base URLs must use `https://` (`src/config/env.ts` and `src/lib/api/api-client.ts`).
- Logs are suppressed outside `__DEV__` and redact common sensitive fields and bearer tokens (`src/utils/logger.ts`).
- Authorization must always be enforced on a trusted backend rather than in client UI or routes.

## Reporting a Vulnerability

Please **do not** open a public GitHub issue for security vulnerabilities.

Instead, use GitHub's private security advisory feature (**Security → Advisories → Report a vulnerability**) or email `burak2kanber@gmail.com` with:

- A clear description of the vulnerability and potential impact
- Steps to reproduce or a minimal proof of concept
- Any suggested mitigation or patch

You can expect an acknowledgement within 5 business days and coordinated disclosure once a fix is ready.

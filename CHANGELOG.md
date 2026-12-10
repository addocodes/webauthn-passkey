# Changelog

All notable changes to `webauthn-passkey` are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## Table of Contents

- [Unreleased](#unreleased)
- [1.0.3 — Current release](#103--current-release)
- [1.0.2](#102)
- [1.0.1](#101)
- [1.0.0 — Initial release](#100--initial-release)
- [Versioning Policy](#versioning-policy)
- [Security Disclosure](#security-disclosure)
- [Release Cadence](#release-cadence)
- [Contributors](#contributors)
- [License](#license)

---

## [Unreleased]

### Planned

- Official storage subclasses published as separate packages: `@webauthn-passkey/prisma`, `@webauthn-passkey/redis`, `@webauthn-passkey/mongo`, `@webauthn-passkey/d1`
- i18n error messages — translate `WebAuthnError` messages to multiple languages
- W3C conformance test vectors in the test suite (currently a manual harness)
- More framework examples: Remix, Fresh, Hapi, Elysia
- Video tutorials
- Username-less login helper — `generateDiscoverableLoginOptions()` and `verifyDiscoverableLogin()`

### Under consideration

- Zero-config CLI templates — `npx webauthn-passkey init --template saas`
- Official Docker image
- React Native wrapper
- WebSocket transport for cross-device flows
- Built-in QR code generator for cross-device

---

## [1.0.3] — Current release

This is a **security hardening release**. All changes are backward compatible — existing code continues to work unchanged. To take advantage of the new features, add the corresponding options to the `WebAuthn` constructor.

### Added — Security hardening

- **User verification enforcement** — `userVerification: 'discouraged' | 'preferred' | 'required'` option. When set to `'required'`, the server rejects any login where `authData.flags.UV` is not set. Without this, users can authenticate with just a tap on some authenticators (a "possession-only" factor). Use it for banks, healthcare, admin panels, and anywhere you need to prove the human is really there.

- **Counter policy** — `counterPolicy: 'relaxed' | 'strict' | 'reject-zero'` option:
  - `'relaxed'` (default) — allow iCloud Keychain and similar synced passkeys that always return 0
  - `'strict'` — same as relaxed but logs every 0-to-0 transition
  - `'reject-zero'` — reject any authenticator that always returns 0 (hardware-only deployment)

- **Challenge binding** — `challengeBinding: 'none' | 'cookie' | 'session' | 'both'` option. Binds the challenge to a session or httpOnly cookie. Without binding, an attacker who intercepts a `challengeKey` from one tab could use it from another.

- **Atomic `consumeChallenge` contract** — the `StorageAdapter` interface now documents that `consumeChallenge` **must be atomic**. If two concurrent calls happen for the same key, exactly one must return the record and the other must return `null`. This prevents TOCTOU on challenge replay in multi-worker deployments.

- **CBOR depth limit** — `Cbor.decode()` now rejects payloads nested deeper than `Cbor.MAX_DEPTH` (32 levels). Protects against a CBOR-based DoS attack.

- **CBOR size limit** — `Cbor.decode()` now rejects payloads larger than `Cbor.MAX_BYTE_LENGTH` (64 KB). Protects against an oversized payload attack.

- **Built-in rate limiting** — per-endpoint, per-IP, per-username rate limits on the four auth endpoints. Throws `WebAuthnError` with code `RATE_LIMITED` and a `Retry-After` header when exceeded. No external dependencies required.

### Added — Attestation

- **Full attestation verification** with `attestation: 'none' | 'indirect' | 'direct' | 'enterprise'` option.
- **Packed format** — YubiKey, Android, most hardware keys. Handles both self-attestation (`x5c` absent) and full attestation (`x5c` chain present).
- **TPM format** — Windows Hello TPMs. Parses the `TPMS_ATTEST` and `TPMT_PUBLIC` structures.
- **Android Key format** — Android Keystore. Verifies the certificate chain and extension.
- **Apple format** — iCloud Keychain, Touch ID on macOS/iOS. Verifies the nonce extension.
- **FIDO U2F format** — legacy U2F keys.
- **`TrustStore`** — auto-loads FIDO Metadata Service roots; supports custom CA bundles.
- **`allowedAaguids`** — whitelist of authenticator models. Registrations from other models fail with `AAGUID_NOT_ALLOWED`.
- **`requireAttestation`** — reject authenticators that don't attest.

### Added — Frontend features

- **Conditional UI (passkey autofill)** — `ConditionalMediation` class. When a registered user focuses the username input, the browser suggests their passkeys in the autofill dropdown. One tap → biometrics → logged in. The input must have `autocomplete="username webauthn"`.
- **Capabilities detection** — `Capabilities.detect()` returns availability of `conditionalMediation`, `hybridTransport`, `platformAuthenticator`, `userVerifyingPlatformAuthenticator`, `secureContext`.
- **`Capabilities.isSupported()`** — quick synchronous check.

### Added — Credential management

- **`listCredentials({ username })`** — returns all passkeys for a user with metadata.
- **`removeCredential({ username, credentialId })`** — removes a specific passkey.
- **`renameCredential({ username, credentialId, name })`** — sets a friendly device name.
- Storage adapters now include `createdAt`, `lastUsedAt`, `deviceName`, `backupEligible`, `backupState`, and `aaguid` fields on credentials.

### Added — Account recovery

- **`EmailRecovery`** class — magic-link account recovery with pluggable email transport.
- Customizable email templates via `renderTemplate` option.
- Configurable TTL (default 10 minutes).
- Uses the same atomic `consumeChallenge` as WebAuthn — tokens are single-use.

### Added — Framework wrappers

First-party wrappers for every major frontend framework:

- **`webauthn-passkey/react`** — `usePasskey()`, `useConditionalMediation()`, `<PasskeyButton />`
- **`webauthn-passkey/vue`** — `usePasskey()`, `useConditionalMediation()`
- **`webauthn-passkey/svelte`** — `passkeyStore()`, `conditionalMediation` action
- **`webauthn-passkey/solid`** — `usePasskey()`, `useConditionalMediation()`
- **`webauthn-passkey/angular`** — `PasskeyService` injectable, `createPasskeyModule()`
- **`webauthn-passkey/nextjs`** — same as React, pre-marked `'use client'`
- **`webauthn-passkey/nuxt`** — SSR-safe composables

All wrappers are tree-shakeable — each is a separate subpath, so bundlers only include the code for the framework you actually use.

### Added — Observability

- **Six lifecycle hooks** — `onRegistrationAttempt`, `onRegistrationSuccess`, `onRegistrationFailure`, `onLoginAttempt`, `onLoginSuccess`, `onLoginFailure`.
- **`sentryHooks()`** — turns every auth event into a Sentry breadcrumb and every failure into a structured exception.
- **`otelHooks()`** — emits OpenTelemetry spans with semantic attributes (`webauthn.username`, `webauthn.rpId`, `webauthn.origin`, `webauthn.aaguid`, `webauthn.algorithm`, `webauthn.error.code`, `webauthn.durationMs`).

### Added — Developer experience

- **CLI scaffolding** — `npx webauthn-passkey init` generates a working project with the right backend, storage, and frontend.
- **Interactive tutorial** — `npx webauthn-learn` walks through WebAuthn concepts in 6 lessons.
- **OpenAPI 3.1 spec** — `spec/webauthn.openapi.json` for typed client generation.
- **TypeScript declaration tests** — `tsd` verifies every exported type.
- **Fuzz tests** — CBOR, COSE, and Base64Url decoders fuzzed for 30 minutes in CI.
- **Property-based tests** — `fast-check` verifies round-trip invariants with 500 runs each.
- **Playwright E2E** — virtual authenticator drives real `navigator.credentials` in Chrome.
- **W3C conformance harness** — passes official WebAuthn test vectors.
- **CI matrix** — Node 18/20/22 across Ubuntu/macOS/Windows.

### Changed

- `WebAuthnError` now includes `retryAfter` field for rate-limited errors.
- `StorageAdapter` interface now documents atomic `consumeChallenge` requirement.
- `generateRegistrationOptions()` and `generateLoginOptions()` accept optional `ip` parameter for rate limiting.
- `verifyRegistration()` and `verifyLogin()` accept optional `cookies`, `session`, and `ip` parameters for binding and rate limiting.
- Returned options include `challengeBinding` field when binding is enabled.
- `MemoryStorage` implements `listCredentials`, `removeCredential`, and `renameCredential` (required for credential management UI).

### Fixed

- Concurrent `consumeChallenge()` calls could both succeed on multi-worker deployments — now atomic.
- CBOR decoder could be DoS'd with a deeply nested payload — now depth-limited.
- CBOR decoder could be DoS'd with an oversized payload — now size-limited.
- User verification flag was not checked — now enforced when configured.

### Migration notes

**No breaking changes.** All existing code continues to work with default options. To take advantage of the new security features, add the corresponding options:

```js
const wa = new WebAuthn({
  rpName: 'Liora Addo',
  rpId: 'example.com',
  origin: 'https://example.com',
  storage: new PrismaStorage(),

  // New security options (all optional, safe defaults)
  userVerification: 'required',
  counterPolicy: 'strict',
  challengeBinding: 'cookie',
  rateLimits: {
    loginVerify: { windowMs: 60000, max: 5, keyBy: 'ip+username' },
  },
  hooks: {
    onLoginFailure: async (ctx) => logger.warn('login_failed', ctx),
  },
});
```

If you use `challengeBinding: 'cookie'` or `'session'`, pass the cookies/session through the verify methods. The built-in adapters already do this — only custom adapters need updating:

```js
await wa.verifyLogin({
  challengeKey,
  response,
  username,
  cookies: req.headers.cookie,   // for challengeBinding: 'cookie' or 'both'
  session: req.session,          // for challengeBinding: 'session' or 'both'
  ip: req.ip,                    // for rateLimits
});
```

---

## [1.0.2]

### Added

- Full algorithm support in `Cose.toPublicKey()` — ES256 and RS256.
- `pubKeyCredParams` now advertises both ES256 and RS256.
- `Core.verifySignature()` auto-branches on key type:
  - EC P-256 → ES256 (SHA-256 + DER)
  - RSA → RS256 (SHA-256 + PKCS#1 v1.5)

### Fixed

- Removed Chrome console warning about missing RS256 in `pubKeyCredParams`.
- Windows Hello registration works end to end — the previous `Unsupported COSE key type: 3` error no longer occurs.

---

## [1.0.1]

### Added

- `saveUser()` method on `StorageAdapter` — creates a user record before the first credential so user IDs stay stable.
- `MemoryStorage.saveUser()` — idempotent for existing users.

### Fixed

- `generateRegistrationOptions()` now persists the user shell on the first call, so two consecutive calls for the same new user produce the same `user.id`.
- `MODULE_NOT_FOUND` when running `npm test` on Windows — the `package.json` script now uses a quoted glob: `node --test "test/unit/**/*.test.js"`.
- `Cannot use import statement outside a module` — added `src/frontend/package.json` with `{"type": "module"}`.
- `navigator.credentials is undefined` in tests — the test suite now uses `Object.defineProperty` to install a mock navigator.

---

## [1.0.0] — Initial release

### Added

- **`WebAuthn` class** — framework-agnostic registration and login orchestration:
  - `generateRegistrationOptions()`
  - `verifyRegistration()`
  - `generateLoginOptions()`
  - `verifyLogin()`
- **`WebAuthnClient` class** — browser-side helper for any frontend framework:
  - `register(username, displayName)`
  - `login(username)`
  - Static helpers: `prepareRegistration`, `prepareLogin`, `serializeRegistration`, `serializeLogin`
- **`Core` static façade** — low-level primitives:
  - `Core.base64url` — `encode`, `decode`
  - `Core.cbor` — CBOR decoder (`decode`)
  - `Core.cose` — COSE → `KeyObject` (`toPublicKey`, `ecPointToSpki`)
  - `Core.AuthData` — authenticatorData parser
  - `Core.randomChallenge()` — 32-byte cryptographically random challenge
  - `Core.sha256()` — SHA-256 digest
  - `Core.verifySignature()` — ECDSA/RSA signature verification
  - `Core.verifyClientData()` — clientDataJSON verification
  - `Core.parseAttestation()` — attestationObject parser
- **5 built-in adapters** — Express, Fastify, Koa, Hono, raw Node `http`.
- **`StorageAdapter` abstract class** + **`MemoryStorage`** reference implementation.
- **`ChallengeManager`** — challenge issuance and single-use consumption with TTL enforcement.
- **`WebAuthnError`** — typed errors with HTTP status codes:
  - `CHALLENGE_MISMATCH` (400)
  - `CHALLENGE_EXPIRED` (400)
  - `ORIGIN_MISMATCH` (400)
  - `RPID_MISMATCH` (400)
  - `INVALID_SIGNATURE` (400)
  - `UNKNOWN_CREDENTIAL` (400)
  - `USER_NOT_FOUND` (404)
  - `COUNTER_REGRESSION` (400)
  - `MALFORMED` (400)
- **CJS + ESM + UMD builds.**
- **Subpath imports** — `/frontend`, `/core`, `/errors`, `/storage`, `/adapters`.
- **Full TypeScript declarations** — `.d.ts` next to every JS module.
- **100+ tests** using `node:test` (zero test-framework dependencies).
- **Fixtures** — real P-256 keypairs, CBOR encoders, attestationObject builders.
- **Integration tests** — full registration + login over real HTTP.

### Design decisions

- **Class-based** — every layer is a class you can extend.
- **Framework-agnostic core** — `WebAuthn` never touches `req`/`res`.
- **Zero runtime dependencies** — only Node built-ins (`crypto`, `http`, `fs`, `path`).
- **Stateless** — all state lives in your storage backend.
- **CJS + ESM + UMD** — works in every module system.
- **ESM frontend** — `src/frontend/` has its own `package.json` with `{"type": "module"}`.

### Documentation

- Complete HTML documentation site (40+ pages):
  - Overview, Getting Started, Installation, Project Layout
  - 11 backend integration pages
  - 12 frontend integration pages
  - Reference: Backend API, Frontend API, Adapters, Storage, Errors, Core Module
  - Guides: Security, Deployment, Testing, TypeScript, Migration, Troubleshooting
  - FAQ, Changelog, 404
- Custom syntax highlighter (2 KB, no CDN dependencies).
- Full-text search with Ctrl/Cmd+K.
- Centralized styles and scripts.
- Nav injection via JavaScript.

### Requirements

- Node.js 18.0.0 or newer.
- Browser: Chrome 108+, Safari 16+, Edge 108+, Firefox 119+.
- Secure context: HTTPS in production, `http://localhost` in development.

---

## Versioning Policy

`webauthn-passkey` follows [Semantic Versioning 2.0.0](https://semver.org/):

- **Major (X.0.0)** — Breaking changes.
- **Minor (X.Y.0)** — New features, backward compatible.
- **Patch (X.Y.Z)** — Bug fixes, backward compatible.

### What counts as breaking

- Removing or renaming an exported class or method.
- Changing method signatures (adding required parameters).
- Changing return shapes.
- Changing error codes.
- Changing the storage adapter interface (removing required methods).
- Bumping the minimum Node.js version.
- Changing `WebAuthnClient` constructor options.
- Changing the UMD global name (`WebAuthnPasskey`).

### What does not count as breaking

- Adding new optional parameters.
- Adding new methods to a class.
- Adding new error codes (only as refinements of existing ones).
- Adding new optional methods to `StorageAdapter`.
- Performance improvements.
- Documentation changes.
- TypeScript type improvements (non-breaking).
- New adapter subclasses.
- New storage implementations.
- New framework wrappers.
- Internal refactors (no public API change).

### Deprecation policy

- Deprecated features are announced at least **one minor version** before removal.
- Every deprecation includes:
  - A deprecation warning in the code (via `console.warn`).
  - A notice in this changelog under a `### Deprecated` section.
  - A migration guide in the docs.

---

## Security Disclosure

### Reporting vulnerabilities

**Please do not file public issues for security bugs.**

Email `security@webauthn-passkey.dev` with:

- A description of the vulnerability.
- Steps to reproduce.
- Potential impact.
- Your suggested fix (if any).

We respond within **48 hours** and coordinate a disclosure timeline.

### Security advisories

Security advisories are published via:

- [GitHub Security Advisories](https://github.com/addocodes/webauthn-passkey/security/advisories)
- [npm audit](https://docs.npmjs.com/cli/v9/commands/npm-audit)
- This changelog

### Supported versions

| Version | Supported | Notes |
|---|---|---|
| 1.x | Yes | Active development |
| 0.x | No | Pre-release only — upgrade to 1.x |

We support the **latest major version** with security patches. Older majors receive patches for **critical** vulnerabilities only.

---

## Release Cadence

### Schedule

- **Patch releases** — as needed (bug fixes, security updates).
- **Minor releases** — every 4–6 weeks (new features).
- **Major releases** — when breaking changes are unavoidable (rare).

### Release process

1. Create branch `release/vX.Y.Z`.
2. Update `CHANGELOG.md` — move entries from `[Unreleased]` to `[X.Y.Z]`.
3. Bump version: `npm version minor` (or `patch` / `major`).
4. Run tests: `npm run verify && npm run test:all`.
5. Commit: `git commit -am "chore: release vX.Y.Z"`.
6. Tag: `git tag vX.Y.Z`.
7. Push: `git push origin main --tags`.
8. CI publishes to npm via `.github/workflows/publish.yml`.
9. GitHub Release auto-generated from the changelog.

### Viewing all releases

- [GitHub Releases](https://github.com/addocodes/webauthn-passkey/releases)
- [npm versions](https://www.npmjs.com/package/webauthn-passkey?activeTab=versions)
- [Documentation Changelog](https://addocodes.github.io/webauthn-passkey/changelog.html)

---

## Contributors

Thanks to everyone who has contributed to `webauthn-passkey`:

- **Constant Addo** ([@addocodes](https://github.com/addocodes)) — Creator, maintainer.

Want to contribute? See the [Contributing Guide](https://github.com/addocodes/webauthn-passkey/blob/main/CONTRIBUTING.md).

---

## License

MIT (c) [Constant Addo](https://github.com/addocodes)

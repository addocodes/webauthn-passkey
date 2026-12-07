# Changelog

All notable changes to `webauthn-passkey` are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Planned

- **Attestation verification** — support `attestation: 'direct'`, `'indirect'`, and `'enterprise'` modes
- **Official storage subclasses** — `PrismaStorage`, `RedisStorage`, `MongoStorage`, `D1Storage` published as separate subpath imports
- **i18n error messages** — translate `WebAuthnError` messages to multiple languages
- **W3C conformance test vectors** — pass the official WebAuthn Level 2 test suite
- **More framework examples** — Remix, Fresh, Hapi, Elysia
- **Username-less login helper** — `generateDiscoverableLoginOptions()` and `verifyDiscoverableLogin()`
- **Optional telemetry hooks** — `onVerification`, `onError` callbacks
- **Backup Eligibility / Backup State flags** — expose `authData.backupEligible` and `backupState`

---

## [1.0.2] — 2026-12-07

### Added

#### Full algorithm support

- **ES384 (P-384 ECDSA) support** — `Cose.toPublicKey()` handles `kty=2, crv=2`
- **EdDSA (Ed25519) support** — `Cose.toPublicKey()` handles `kty=1, crv=6`
- **`Core.verifySignature()` now auto-detects algorithm** from the public key:
  - EC P-256 → ES256 (SHA-256 + DER)
  - EC P-384 → ES384 (SHA-384 + DER)
  - RSA → RS256 (SHA-256 + PKCS#1 v1.5)
  - Ed25519 → EdDSA (no hash function)
- **`pubKeyCredParams` now advertises all four algorithms**:
  ```js
  pubKeyCredParams: [
    { type: 'public-key', alg: -7 },    // ES256
    { type: 'public-key', alg: -257 },  // RS256
    { type: 'public-key', alg: -35 },   // ES384
    { type: 'public-key', alg: -8 },    // EdDSA
  ]

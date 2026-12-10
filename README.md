# webauthn-passkey

Class-based, framework-agnostic WebAuthn/Passkey library for Node.js backends and browser frontends. Zero runtime dependencies. Full TypeScript support. CJS + ESM + UMD builds.

[![npm version](https://img.shields.io/npm/v/webauthn-passkey.svg)](https://www.npmjs.com/package/webauthn-passkey)
[![npm downloads](https://img.shields.io/npm/dm/webauthn-passkey.svg)](https://www.npmjs.com/package/webauthn-passkey)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![Node.js](https://img.shields.io/badge/node-%3E%3D18-brightgreen.svg)](https://nodejs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-ready-blue.svg)](https://www.typescriptlang.org/)
[![Zero dependencies](https://img.shields.io/badge/dependencies-0-brightgreen.svg)](package.json)
[![Attestation](https://img.shields.io/badge/attestation-5%20formats-blue.svg)](#attestation)
[![Conditional UI](https://img.shields.io/badge/conditional%20UI-yes-success.svg)](#conditional-ui-passkey-autofill)
[![Frameworks](https://img.shields.io/badge/frameworks-7-success.svg)](#framework-wrappers)

Full documentation: [https://addocodes.github.io/webauthn-passkey/](https://addocodes.github.io/webauthn-passkey/)

---

## Table of Contents

- [What is this?](#what-is-this)
- [Why webauthn-passkey?](#why-webauthn-passkey)
- [Features](#features)
- [Installation](#installation)
- [Quick start](#quick-start)
- [Backend integrations](#backend-integrations)
- [Frontend integrations](#frontend-integrations)
- [Framework wrappers](#framework-wrappers)
- [Algorithm support](#algorithm-support)
- [Security options](#security-options)
- [Attestation](#attestation)
- [Conditional UI (passkey autofill)](#conditional-ui-passkey-autofill)
- [Credential management](#credential-management)
- [Account recovery](#account-recovery)
- [Rate limiting](#rate-limiting)
- [Observability](#observability)
- [CLI](#cli)
- [Architecture](#architecture)
- [API reference](#api-reference)
- [Storage backends](#storage-backends)
- [Project layout](#project-layout)
- [Testing](#testing)
- [TypeScript](#typescript)
- [Builds](#builds)
- [Comparison](#comparison)
- [FAQ](#faq)
- [Troubleshooting](#troubleshooting)
- [Contributing](#contributing)
- [Links](#links)
- [License](#license)

---

## What is this?

`webauthn-passkey` is a class-based, framework-agnostic WebAuthn / Passkey library for:

- Any Node.js backend — Express, Fastify, Koa, Hono, raw `http`, Next.js, Nuxt, Cloudflare Workers, AWS Lambda, Deno, Bun
- Any browser frontend — React, Vue, Svelte, Angular, Solid, Preact, Qwik, Astro, vanilla JS
- Any module system — CommonJS, ESM, UMD

It uses only native browser APIs (`navigator.credentials`) and Node's built-in `crypto` module. No third-party runtime dependencies. No lock-in. No magic.

You get passwordless authentication via:

- Passkeys (biometrics, device PIN)
- Security keys (YubiKey, Titan, and others)
- Cross-device authentication (scan a QR code with your phone)

Plus production-grade features:

- User verification enforcement (reject tap-only authentication)
- Counter regression detection with configurable policy
- Challenge binding to session/cookie (prevents cross-tab replay)
- Atomic challenge consumption (multi-worker safe)
- Built-in rate limiting
- Full attestation verification (5 formats)
- Conditional UI (passkey autofill)
- Credential management (list, rename, remove)
- Email magic-link recovery
- 7 first-party framework wrappers
- Sentry and OpenTelemetry integrations
- CLI scaffolding and interactive tutorial
- Full test suite: unit, integration, property-based, fuzz, Playwright E2E, W3C conformance

---

## Why webauthn-passkey?

Passwords are phishable, reusable, and transmitted to servers on every login. Passkeys are bound to the origin, never leave the device, and cannot be replayed.

| Property | Password | Passkey |
|---|---|---|
| Phishable | Yes | No |
| Reusable across sites | Yes (bad UX) | No (per-origin) |
| Transmitted to server | Yes | No (only public key) |
| Server can be breached | Password dump | Only public keys leak |
| User effort | Memorize | Biometrics (Touch ID, Face ID) |
| Cross-device | Manual sync | Cloud-synced (iCloud, Google) |
| Replay attack | Possible | Impossible (single-use challenge) |

How `webauthn-passkey` compares to other libraries:

| Feature | `webauthn-passkey` | `@simplewebauthn` | `fido2-lib` |
|---|---|---|---|
| Zero runtime deps | Yes | No | No |
| Class-based | Yes | No (functions) | Yes |
| Framework-agnostic backend | Yes | Partial (helpers only) | No |
| Framework-agnostic frontend | Yes | Yes | No |
| Built-in HTTP adapters | Yes — 5 | No | No |
| First-party framework wrappers | Yes — 7 | No | No |
| Conditional UI (passkey autofill) | Yes | Yes | No |
| Attestation verification | Yes — 5 formats | Yes | Yes |
| AAGUID allowlist | Yes | Partial | Yes |
| User verification enforcement | Yes | Partial | Yes |
| Counter policy | Yes — 3 modes | Yes | Yes |
| Challenge session binding | Yes | No | No |
| Built-in rate limiting | Yes | No | No |
| Observability hooks | Yes — 6 hooks + Sentry + OTel | No | No |
| Credential management | Yes — 3 methods | No | No |
| Email recovery | Yes | No | No |
| CLI scaffolding | Yes | No | No |
| OpenAPI spec | Yes | No | No |
| Fuzz + property-based tests | Yes | No | No |
| Playwright E2E | Yes | Partial | No |

---

## Features

- Full WebAuthn Level 2/3 verification — challenges, origin, rpId, clientDataJSON, authenticatorData, signatures, counters
- Class-based design — every layer is a class you can extend
- Framework-agnostic core — `WebAuthn` never touches `req`/`res`
- 5 built-in backend adapters — Express, Fastify, Koa, Hono, raw Node
- 7 first-party frontend wrappers — React, Vue, Svelte, Solid, Angular, Next.js, Nuxt
- Conditional UI (passkey autofill) — the biggest UX improvement in modern WebAuthn
- Full attestation verification — packed, TPM, Android Key, Apple, FIDO U2F
- User verification enforcement — reject tap-only authentication
- Counter policy — relaxed / strict / reject-zero
- Challenge binding — cookie / session / both
- Atomic `consumeChallenge` — required for multi-worker deployments
- Built-in rate limiting — per-endpoint, per-IP, per-username
- Credential management — list, rename, remove passkeys
- Email magic-link recovery — `EmailRecovery` class
- Observability hooks — 6 lifecycle callbacks
- Sentry and OpenTelemetry integrations
- CLI scaffolding — `npx webauthn-passkey init`
- Interactive tutorial — `npx webauthn-learn`
- CJS + ESM + UMD builds
- First-class TypeScript — `.d.ts` next to every JS module
- Pluggable storage — in-memory, Postgres, Redis, Mongo, D1, SQLite
- ES256 + RS256 + ES384 + EdDSA — full Windows Hello compatibility
- Zero runtime dependencies — only `crypto`, `http`, `fs`, `path`
- Full test suite — unit, integration, property-based, fuzz, Playwright E2E, W3C conformance

---

## Installation

```bash
npm install webauthn-passkey
# or
pnpm add webauthn-passkey
# or
yarn add webauthn-passkey
# or
bun add webauthn-passkey
```

Requires Node.js 18 or newer on the backend and a modern browser (Chrome 108+, Safari 16+, Edge 108+, Firefox 119+).

No postinstall scripts, no native compilation, no binary downloads.

### Subpath imports

```js
// Backend entry — WebAuthn, adapters, security, attestation, recovery
const {
  WebAuthn,
  ExpressAdapter,
  FastifyAdapter,
  KoaAdapter,
  HonoAdapter,
  NodeAdapter,
  MemoryStorage,
  StorageAdapter,
  WebAuthnError,
  TrustStore,
  AttestationVerifier,
  EmailRecovery,
  UserVerifier,
  CounterPolicy,
  ChallengeBinder,
  RateLimiter,
} = require('webauthn-passkey');

// Frontend client (ESM)
import {
  WebAuthnClient,
  ConditionalMediation,
  Capabilities,
} from 'webauthn-passkey/frontend';

// Low-level primitives
const { Core } = require('webauthn-passkey/core');

// Errors only
const { WebAuthnError } = require('webauthn-passkey/errors');

// Storage abstract class
const { StorageAdapter } = require('webauthn-passkey/storage');

// Adapter base class
const { Adapter } = require('webauthn-passkey/adapters');

// Attestation
const { AttestationVerifier, TrustStore } = require('webauthn-passkey/attestation');

// Recovery
const { EmailRecovery } = require('webauthn-passkey/recovery');

// Framework wrappers
import { usePasskey, useConditionalMediation, PasskeyButton } from 'webauthn-passkey/react';
import { usePasskey, useConditionalMediation } from 'webauthn-passkey/vue';
import { passkeyStore, conditionalMediation } from 'webauthn-passkey/svelte';
import { usePasskey, useConditionalMediation } from 'webauthn-passkey/solid';
import { PasskeyService, createPasskeyModule } from 'webauthn-passkey/angular';
import { usePasskey, useConditionalMediation, PasskeyButton } from 'webauthn-passkey/nextjs';
import { usePasskey, useConditionalMediation } from 'webauthn-passkey/nuxt';
```

See the full [Installation guide](https://addocodes.github.io/webauthn-passkey/installation.html) for all variants.

---

## Quick start

### Backend — any framework

**Express:**

```js
const express = require('express');
const {
  WebAuthn,
  MemoryStorage,
  ExpressAdapter,
  TrustStore,
} = require('webauthn-passkey');

const app = express();
app.use(express.json());

const wa = new WebAuthn({
  rpName: 'Liora Addo',
  rpId: 'localhost',
  origin: 'http://localhost:3000',
  storage: new MemoryStorage(),

  // Production security options (all optional)
  userVerification: 'required',
  counterPolicy: 'strict',
  challengeBinding: 'cookie',
  rateLimits: {
    registerOptions: { windowMs: 60000, max: 10, keyBy: 'ip' },
    registerVerify: { windowMs: 60000, max: 5, keyBy: 'ip' },
    loginOptions: { windowMs: 60000, max: 20, keyBy: 'ip+username' },
    loginVerify: { windowMs: 60000, max: 5, keyBy: 'ip+username' },
  },

  // Attestation (optional)
  attestation: 'direct',
  trustStore: new TrustStore({ mode: 'auto' }),

  // Observability
  hooks: {
    onLoginSuccess: async (ctx) => console.info('login_ok', ctx),
    onLoginFailure: async (ctx) => console.warn('login_fail', ctx.error.code),
  },
});

app.use('/api', new ExpressAdapter(wa).router(express));
app.listen(3000);
```

**Fastify:**

```js
const fastify = require('fastify')();
const { WebAuthn, MemoryStorage, FastifyAdapter } = require('webauthn-passkey');

const wa = new WebAuthn({
  rpName: 'Liora Addo',
  rpId: 'localhost',
  origin: 'http://localhost:3000',
  storage: new MemoryStorage(),
  userVerification: 'required',
  counterPolicy: 'strict',
  challengeBinding: 'cookie',
});

fastify.register((f) => new FastifyAdapter(wa).register(f), { prefix: '/api' });
fastify.listen({ port: 3000 });
```

**Hono:**

```js
const { Hono } = require('hono');
const { serve } = require('@hono/node-server');
const { WebAuthn, MemoryStorage, HonoAdapter } = require('webauthn-passkey');

const app = new Hono();
const wa = new WebAuthn({
  rpName: 'Liora Addo',
  rpId: 'localhost',
  origin: 'http://localhost:3000',
  storage: new MemoryStorage(),
});

new HonoAdapter(wa).mount(app, '/api');
serve({ fetch: app.fetch, port: 3000 });
```

### Frontend — any framework

**React:**

```jsx
import { usePasskey, useConditionalMediation, PasskeyButton } from 'webauthn-passkey/react';

function Login() {
  const { client } = usePasskey({
    endpoints: {
      registerOptions: (u) => `/api/register/options?username=${u}`,
      registerVerify: () => '/api/register/verify',
      loginOptions: (u) => `/api/login/options?username=${u}`,
      loginVerify: () => '/api/login/verify',
    },
  });

  const { ref, supported, listening } = useConditionalMediation({
    client,
    onCredential: (result) => console.log('Welcome back,', result.username),
  });

  return (
    <form>
      <input ref={ref} autoComplete="username webauthn" placeholder="liora" />
      <PasskeyButton client={client} username="liora" />
    </form>
  );
}
```

**Vue 3:**

```vue
<script setup>
import { usePasskey, useConditionalMediation } from 'webauthn-passkey/vue';

const { client, login, loading } = usePasskey({
  endpoints: { /* ... */ },
});

const { inputRef } = useConditionalMediation({
  client,
  onCredential: (result) => console.log('Welcome,', result.username),
});
</script>

<template>
  <input ref="inputRef" autocomplete="username webauthn" placeholder="liora" />
</template>
```

**Vanilla (UMD):**

```html
<script src="https://unpkg.com/webauthn-passkey/dist/frontend.umd.js"></script>
<script>
  const { WebAuthnClient, ConditionalMediation, Capabilities } = WebAuthnPasskey;

  const auth = new WebAuthnClient({
    endpoints: {
      registerOptions: (u) => `/api/register/options?username=${u}`,
      registerVerify: () => '/api/register/verify',
      loginOptions: (u) => `/api/login/options?username=${u}`,
      loginVerify: () => '/api/login/verify',
    },
  });

  await auth.register('liora', 'Liora Addo');
  await auth.login('liora');
</script>
```

---

## Backend integrations

Each framework has its own guide on the documentation site.

### Express

```js
app.use('/api', new ExpressAdapter(wa).router(express));
```

Full guide: [https://addocodes.github.io/webauthn-passkey/backend/express.html](https://addocodes.github.io/webauthn-passkey/backend/express.html)

### Fastify

```js
fastify.register((f) => new FastifyAdapter(wa).register(f), { prefix: '/api' });
```

Full guide: [https://addocodes.github.io/webauthn-passkey/backend/fastify.html](https://addocodes.github.io/webauthn-passkey/backend/fastify.html)

### Koa

```js
const router = new Router();
new KoaAdapter(wa).mount(router, '/api');
app.use(router.routes()).use(router.allowedMethods());
```

Full guide: [https://addocodes.github.io/webauthn-passkey/backend/koa.html](https://addocodes.github.io/webauthn-passkey/backend/koa.html)

### Hono

```js
const app = new Hono();
new HonoAdapter(wa).mount(app, '/api');
serve({ fetch: app.fetch, port: 3000 });
```

Full guide: [https://addocodes.github.io/webauthn-passkey/backend/hono.html](https://addocodes.github.io/webauthn-passkey/backend/hono.html)

### Raw Node http

```js
const handler = new NodeAdapter(wa, { basePath: '/api' }).handler();

http.createServer(async (req, res) => {
  const handled = await handler(req, res);
  if (handled === false) {
    res.writeHead(404);
    res.end('Not found');
  }
}).listen(3000);
```

Full guide: [https://addocodes.github.io/webauthn-passkey/backend/node-http.html](https://addocodes.github.io/webauthn-passkey/backend/node-http.html)

### Next.js (App Router)

```js
// app/api/webauthn/[...slug]/route.js
import { Hono } from 'hono';
import { handle } from 'hono/vercel';
import { WebAuthn, HonoAdapter, TrustStore } from 'webauthn-passkey';

const app = new Hono();
const wa = new WebAuthn({
  rpName: 'Liora Addo',
  rpId: process.env.RP_ID,
  origin: process.env.ORIGIN,
  storage: new PrismaStorage(),
  userVerification: 'required',
  counterPolicy: 'strict',
  challengeBinding: 'cookie',
  attestation: 'direct',
  trustStore: new TrustStore({ mode: 'auto' }),
});

new HonoAdapter(wa).mount(app, '/api/webauthn');

export const GET = handle(app);
export const POST = handle(app);
```

Full guide: [https://addocodes.github.io/webauthn-passkey/backend/nextjs.html](https://addocodes.github.io/webauthn-passkey/backend/nextjs.html)

### Nuxt 3

```js
// server/api/webauthn/[...].js
import { WebAuthn, NodeAdapter } from 'webauthn-passkey';

const wa = new WebAuthn({
  rpName: 'Liora Addo',
  rpId: 'localhost',
  origin: 'http://localhost:3000',
  storage: new PrismaStorage(),
  userVerification: 'required',
  counterPolicy: 'strict',
  challengeBinding: 'cookie',
});

const handler = new NodeAdapter(wa, { basePath: '/api/webauthn' }).handler();

export default defineEventHandler((event) =>
  handler(event.node.req, event.node.res)
);
```

Full guide: [https://addocodes.github.io/webauthn-passkey/backend/nuxt.html](https://addocodes.github.io/webauthn-passkey/backend/nuxt.html)

### Cloudflare Workers

See the [Cloudflare Workers page](https://addocodes.github.io/webauthn-passkey/backend/cloudflare-workers.html) for full setup with atomic D1 consume.

### AWS Lambda

See the [AWS Lambda page](https://addocodes.github.io/webauthn-passkey/backend/aws-lambda.html) for full setup with DynamoDB.

### Deno

```ts
import { Hono } from 'npm:hono';
import { WebAuthn, MemoryStorage, HonoAdapter } from 'npm:webauthn-passkey';

const app = new Hono();
const wa = new WebAuthn({
  rpName: 'Liora Addo',
  rpId: 'localhost',
  origin: 'http://localhost:8000',
  storage: new MemoryStorage(),
});

new HonoAdapter(wa).mount(app, '/api');
Deno.serve({ port: 8000 }, app.fetch);
```

Full guide: [https://addocodes.github.io/webauthn-passkey/backend/deno.html](https://addocodes.github.io/webauthn-passkey/backend/deno.html)

### Bun

```js
import { Hono } from 'hono';
import { WebAuthn, MemoryStorage, HonoAdapter } from 'webauthn-passkey';

const app = new Hono();
const wa = new WebAuthn({
  rpName: 'Liora Addo',
  rpId: 'localhost',
  origin: 'http://localhost:3000',
  storage: new MemoryStorage(),
});

new HonoAdapter(wa).mount(app, '/api');
export default { port: 3000, fetch: app.fetch };
```

Full guide: [https://addocodes.github.io/webauthn-passkey/backend/bun.html](https://addocodes.github.io/webauthn-passkey/backend/bun.html)

---

## Frontend integrations

`WebAuthnClient` has zero framework imports. It uses only `fetch`, `atob`/`btoa`, and `navigator.credentials`.

See the [Framework wrappers](#framework-wrappers) section below for the idiomatic approach for each framework.

### Vanilla JS (no bundler)

Load the UMD build from your own server (served from `node_modules`):

```html
<script src="/vendor/webauthn-passkey/frontend.umd.js"></script>
<script src="app.js"></script>
```

```js
const { WebAuthnClient, ConditionalMediation, Capabilities } = WebAuthnPasskey;

const auth = new WebAuthnClient({
  endpoints: {
    registerOptions: (u) => `/api/register/options?username=${u}`,
    registerVerify: () => '/api/register/verify',
    loginOptions: (u) => `/api/login/options?username=${u}`,
    loginVerify: () => '/api/login/verify',
  },
});

await auth.register('liora', 'Liora Addo');
await auth.login('liora');
```

Serve the UMD bundle from Express:

```js
app.use(
  '/vendor/webauthn-passkey',
  express.static(path.join(__dirname, 'node_modules/webauthn-passkey/dist'))
);
```

Full guide: [https://addocodes.github.io/webauthn-passkey/frontend/vanilla.html](https://addocodes.github.io/webauthn-passkey/frontend/vanilla.html)

### Vanilla JS with a bundler

```js
import { WebAuthnClient, ConditionalMediation, Capabilities } from 'webauthn-passkey/frontend';

const auth = new WebAuthnClient({ endpoints: { /* ... */ } });
await auth.register('liora', 'Liora Addo');
```

Vite config to proxy `/api` during dev:

```js
import { defineConfig } from 'vite';
export default defineConfig({
  server: { proxy: { '/api': 'http://localhost:5000' } },
});
```

Full guide: [https://addocodes.github.io/webauthn-passkey/frontend/bundler.html](https://addocodes.github.io/webauthn-passkey/frontend/bundler.html)

---

## Framework wrappers

First-party wrappers make the base `WebAuthnClient` idiomatic for every major frontend framework. All wrappers share the same underlying client — only the syntax differs.

| Framework | Import | Pattern |
|---|---|---|
| React | `webauthn-passkey/react` | Hooks |
| Vue 3 | `webauthn-passkey/vue` | Composables |
| Svelte | `webauthn-passkey/svelte` | Stores + actions |
| SolidJS | `webauthn-passkey/solid` | Signals |
| Angular | `webauthn-passkey/angular` | Injectable |
| Next.js | `webauthn-passkey/nextjs` | Hooks (SSR-safe) |
| Nuxt 3 | `webauthn-passkey/nuxt` | Composables (SSR-safe) |

### Common API surface

| Framework | State | Conditional UI |
|---|---|---|
| React | `usePasskey({ endpoints })` | `useConditionalMediation({ client, onCredential })` |
| Vue 3 | `usePasskey({ endpoints })` | `useConditionalMediation({ client, onCredential })` |
| Svelte | `passkeyStore({ endpoints })` | `use:conditionalMediation={{ client, onCredential }}` |
| SolidJS | `usePasskey({ endpoints })` | `useConditionalMediation({ input, client, onCredential })` |
| Angular | `new PasskeyService({ endpoints })` | `service.createConditionalMediator()` |
| Next.js | `usePasskey({ endpoints })` | `useConditionalMediation({ client, onCredential })` |
| Nuxt 3 | `usePasskey({ endpoints })` | `useConditionalMediation({ client, onCredential })` |

### Return shape

| Property | Type | Description |
|---|---|---|
| `client` | `WebAuthnClient` | The underlying client instance |
| `register` | Function | `(username, displayName?) => Promise<{ verified, username }>` |
| `login` | Function | `(username) => Promise<{ verified, username }>` |
| `loading` | Reactive boolean | true while awaiting the biometric prompt |
| `error` | Reactive string \| null | Last error message |

### React example

```jsx
import { usePasskey, useConditionalMediation, PasskeyButton } from 'webauthn-passkey/react';

function Login() {
  const { client, register, login, loading, error } = usePasskey({
    endpoints: {
      registerOptions: (u) => `/api/register/options?username=${u}`,
      registerVerify: () => '/api/register/verify',
      loginOptions: (u) => `/api/login/options?username=${u}`,
      loginVerify: () => '/api/login/verify',
    },
  });

  const { ref, supported, listening } = useConditionalMediation({
    client,
    onCredential: (result) => console.log('Welcome,', result.username),
  });

  return (
    <form>
      <input ref={ref} autoComplete="username webauthn" placeholder="liora" />
      <button onClick={() => register('liora', 'Liora Addo')} disabled={loading}>
        Create Passkey
      </button>
      <PasskeyButton client={client} username="liora" />
      {supported && listening && <p>Passkey autofill is active</p>}
    </form>
  );
}
```

Full reference: [https://addocodes.github.io/webauthn-passkey/reference/framework-wrappers.html](https://addocodes.github.io/webauthn-passkey/reference/framework-wrappers.html)

---

## Algorithm support

All four WebAuthn algorithm families are supported end-to-end — advertisement in `pubKeyCredParams`, COSE key parsing, `KeyObject` conversion, and signature verification.

| Algorithm | COSE alg | Status | Used by |
|---|---|---|---|
| ES256 (P-256 ECDSA + SHA-256) | `-7` | Supported (default) | Nearly all authenticators (Touch ID, Windows Hello, security keys) |
| RS256 (RSA PKCS#1 v1.5 + SHA-256) | `-257` | Supported | Windows Hello fallback, some TPM 2.0 chips, legacy security keys |
| ES384 (P-384 ECDSA + SHA-384) | `-35` | Supported | Higher-security authenticators, some enterprise HSM-backed devices |
| EdDSA (Ed25519) | `-8` | Supported | Modern authenticators, fast verification, small signatures |

All four algorithms are advertised in `pubKeyCredParams` during registration:

```js
pubKeyCredParams: [
  { type: 'public-key', alg: -7 },    // ES256
  { type: 'public-key', alg: -257 },  // RS256
  { type: 'public-key', alg: -35 },   // ES384
  { type: 'public-key', alg: -8 },    // EdDSA
]
```

The browser and authenticator pick the first algorithm they both support. No configuration needed.

### How signature verification works

`Core.verifySignature()` auto-detects the algorithm from the stored public key:

| Key type | Hash | Signature encoding | WebAuthn algorithm |
|---|---|---|---|
| EC P-256 | SHA-256 | DER (ECDSA) | ES256 |
| EC P-384 | SHA-384 | DER (ECDSA) | ES384 |
| RSA | SHA-256 | PKCS#1 v1.5 | RS256 |
| Ed25519 | none | raw | EdDSA |

---

## Security options

Every security control is available through the `WebAuthn` constructor. Defaults are safe for consumer apps; production deployments should enable more.

### User verification

```js
new WebAuthn({
  userVerification: 'required',   // 'discouraged' | 'preferred' | 'required'
});
```

When set to `'required'`, the server rejects any login where `authData.flags.UV` is not set. Without this, users can authenticate with just a tap on some authenticators (a "possession-only" factor). Use it for banks, healthcare, admin panels.

### Counter policy

```js
new WebAuthn({
  counterPolicy: 'strict',   // 'relaxed' | 'strict' | 'reject-zero'
});
```

- `'relaxed'` (default) — allow iCloud Keychain and similar synced passkeys that always return 0
- `'strict'` — same as relaxed but logs every 0-to-0 transition
- `'reject-zero'` — reject any authenticator that always returns 0 (hardware-only deployment)

### Challenge binding

```js
new WebAuthn({
  challengeBinding: 'cookie',   // 'none' | 'cookie' | 'session' | 'both'
});
```

Binds the challenge to a session or httpOnly cookie. Without binding, an attacker who intercepts a `challengeKey` from one tab could use it from another. With binding, the same cookie/session must be present on both the options and verify requests.

### Atomic challenge consumption

Your storage adapter's `consumeChallenge` **must be atomic**. If two concurrent calls happen for the same key, exactly one must return the record and the other must return `null`. This prevents TOCTOU on challenge replay in multi-worker deployments.

```js
// Postgres — atomic delete-and-return
async consumeChallenge(key) {
  const record = await this.prisma.$transaction(async (tx) => {
    const ch = await tx.challenge.findUnique({ where: { key } });
    if (!ch) return null;
    await tx.challenge.delete({ where: { key } });
    return ch;
  });
  if (!record || Number(record.expiresAt) < Date.now()) return null;
  return record;
}

// Redis — atomic GETDEL
async consumeChallenge(key) {
  const raw = await this.redis.getDel(`challenge:${key}`);
  if (!raw) return null;
  return JSON.parse(raw);
}

// SQLite, D1 — atomic DELETE ... RETURNING
async consumeChallenge(key) {
  const row = await this.db
    .prepare('DELETE FROM challenges WHERE key = ? RETURNING *')
    .bind(key)
    .first();
  return row;
}
```

### Challenge binding at verify time

When `challengeBinding` is enabled, pass cookies/session to the verify methods:

```js
await wa.verifyLogin({
  challengeKey,
  response,
  username,
  cookies: req.headers.cookie,
  session: req.session,
  ip: req.ip,
});
```

The adapters do this automatically if you pass the raw `req` through (they already do).

---

## Attestation

Attestation proves which authenticator model created the credential. Useful for enterprise policies ("only YubiKey 5") or hardware-only deployments.

```js
const { WebAuthn, TrustStore } = require('webauthn-passkey');

const wa = new WebAuthn({
  rpName: 'Liora Addo',
  rpId: 'example.com',
  origin: 'https://example.com',
  storage: new PrismaStorage(),

  attestation: 'direct',                            // 'none' | 'indirect' | 'direct' | 'enterprise'
  trustStore: new TrustStore({ mode: 'auto' }),     // loads FIDO MDS roots
  allowedAaguids: [
    'cb69481e8ff7403993ec0a2729a154a8',             // YubiKey 5 NFC
    'fa2b99dc9e3942578f9229f12e9b52f8',             // Feitian ePass FIDO
  ],
  requireAttestation: false,                        // reject authenticators without attestation
});
```

### Supported formats

| Format | Used by |
|---|---|
| `packed` | YubiKey, Android, most hardware keys |
| `tpm` | Windows Hello TPMs |
| `android-key` | Android Keystore |
| `apple` | iCloud Keychain, Touch ID |
| `fido-u2f` | Legacy U2F keys |

### Full guide

[https://addocodes.github.io/webauthn-passkey/guides/attestation.html](https://addocodes.github.io/webauthn-passkey/guides/attestation.html)

---

## Conditional UI (passkey autofill)

The single biggest UX improvement in modern WebAuthn. When a registered user focuses the username input, the browser suggests their passkeys in the autofill dropdown. One tap → biometrics → logged in.

```js
import { WebAuthnClient, ConditionalMediation, Capabilities } from 'webauthn-passkey/frontend';

const auth = new WebAuthnClient({ endpoints: { /* ... */ } });

const input = document.getElementById('username');

(async () => {
  const caps = await Capabilities.detect();
  if (!caps.conditionalMediation) return;

  const mediator = new ConditionalMediation(auth);
  await mediator.listen({
    input,
    onCredential: (result) => {
      window.location.href = '/dashboard';
    },
    onError: (err) => {
      if (err.name !== 'AbortError') console.error(err);
    },
  });
})();
```

The input must have `autocomplete="username webauthn"`:

```html
<input id="username" autocomplete="username webauthn" placeholder="liora" />
```

### Framework wrappers

Every framework wrapper has a `useConditionalMediation` hook (or `conditionalMediation` action for Svelte) that handles the setup automatically:

```jsx
// React
const { ref, supported, listening } = useConditionalMediation({
  client,
  onCredential: (result) => console.log('Welcome,', result.username),
});
<input ref={ref} autoComplete="username webauthn" />
```

### Full guide

[https://addocodes.github.io/webauthn-passkey/guides/conditional-ui.html](https://addocodes.github.io/webauthn-passkey/guides/conditional-ui.html)

---

## Credential management

Users with multiple passkeys need a settings page to view, rename, and remove them.

```js
// List passkeys
const passkeys = await wa.listCredentials({ username: 'liora' });
// → [{ id, createdAt, lastUsedAt, deviceName, backupEligible, backupState, aaguid }]

// Rename a passkey
await wa.renameCredential({
  username: 'liora',
  credentialId: 'base64url...',
  name: 'MacBook Pro',
});

// Remove a passkey
await wa.removeCredential({
  username: 'liora',
  credentialId: 'base64url...',
});
```

Requires your storage adapter to implement `listCredentials`, `removeCredential`, and `renameCredential`. `MemoryStorage` implements all three. The Prisma, Redis, Mongo, D1, and SQLite reference implementations also implement them.

### Full guide

[https://addocodes.github.io/webauthn-passkey/guides/credential-management.html](https://addocodes.github.io/webauthn-passkey/guides/credential-management.html)

---

## Account recovery

If a user loses their device, `EmailRecovery` sends a magic link for account recovery.

```js
const { EmailRecovery } = require('webauthn-passkey');
const nodemailer = require('nodemailer');

const recovery = new EmailRecovery({
  storage: wa.storage,
  sendEmail: async ({ to, subject, text, html }) => {
    await nodemailer.createTransport({ /* ... */ }).sendMail({
      from: 'noreply@example.com',
      to, subject, text, html,
    });
  },
  baseUrl: 'https://example.com',
});

// Request a recovery link
app.post('/api/recovery/request', async (req, res) => {
  const user = await wa.storage.getUserByUsername(req.body.username);
  if (!user || !user.email) return res.json({ sent: true });
  await recovery.issue({ username: user.username, email: user.email });
  res.json({ sent: true });
});

// Consume the link
app.get('/api/recovery/verify', async (req, res) => {
  const { verified, username } = await recovery.verify({ token: req.query.token });
  if (verified) {
    req.session.user = { username };
    res.redirect('/dashboard');
  }
});
```

Uses the same atomic `consumeChallenge` as WebAuthn — tokens are single-use and time-limited (default 10 minutes).

### Full guide

[https://addocodes.github.io/webauthn-passkey/guides/recovery.html](https://addocodes.github.io/webauthn-passkey/guides/recovery.html)

---

## Rate limiting

Built-in per-endpoint rate limiting. No dependencies required.

```js
new WebAuthn({
  rateLimits: {
    registerOptions: { windowMs: 60000, max: 10, keyBy: 'ip' },
    registerVerify: { windowMs: 60000, max: 5, keyBy: 'ip' },
    loginOptions: { windowMs: 60000, max: 20, keyBy: 'ip+username' },
    loginVerify: { windowMs: 60000, max: 5, keyBy: 'ip+username' },
  },
});
```

### keyBy strategies

| Strategy | Key | Best for |
|---|---|---|
| `'ip'` | `endpoint:ip:1.2.3.4` | Register endpoints |
| `'username'` | `endpoint:user:liora` | Login when IP rotates |
| `'ip+username'` | `endpoint:ip+user:1.2.3.4:liora` | Login (recommended) |
| Function | Custom string | Custom logic |

### Handling rate limit errors

When exceeded, throws `WebAuthnError` with code `RATE_LIMITED` and a `retryAfter` field:

```js
app.use((err, req, res, next) => {
  if (err instanceof WebAuthnError && err.code === 'RATE_LIMITED') {
    res.set('Retry-After', String(err.retryAfter));
    return res.status(429).json({ error: err.message, code: err.code });
  }
  next(err);
});
```

### Redis store for multi-worker

```js
const wa = new WebAuthn({
  rateLimits: { /* ... */ },
  rateLimitStore: new RedisRateLimitStore(redis),   // required for serverless / multi-worker
});
```

### Full guide

[https://addocodes.github.io/webauthn-passkey/guides/rate-limiting.html](https://addocodes.github.io/webauthn-passkey/guides/rate-limiting.html)

---

## Observability

Six lifecycle hooks fire on every auth event.

```js
new WebAuthn({
  hooks: {
    onRegistrationAttempt: async (ctx) => { /* ... */ },
    onRegistrationSuccess: async (ctx) => { /* ... */ },
    onRegistrationFailure: async (ctx) => { /* ... */ },
    onLoginAttempt: async (ctx) => { /* ... */ },
    onLoginSuccess: async (ctx) => { /* ... */ },
    onLoginFailure: async (ctx) => { /* ... */ },
  },
});
```

Hook context includes:

```js
{
  username: 'liora',
  challengeKey: 'abc...',
  origin: 'https://example.com',
  rpId: 'example.com',
  aaguid: 'cb69481e...',          // on registration
  algorithm: 'ES256',             // on login
  durationMs: 42,
  error: Error,                   // on failure
}
```

### Sentry integration

```js
const Sentry = require('@sentry/node');
const { sentryHooks } = require('webauthn-passkey/integrations/sentry');

const wa = new WebAuthn({
  hooks: sentryHooks(Sentry, { tags: { service: 'auth' } }),
});
```

Turns every auth event into a Sentry breadcrumb and every failure into a structured exception.

### OpenTelemetry integration

```js
const { trace } = require('@opentelemetry/api');
const { otelHooks } = require('webauthn-passkey/integrations/openTelemetry');

const wa = new WebAuthn({
  hooks: otelHooks(trace, { tracerName: 'webauthn-passkey' }),
});
```

Emits spans with OpenTelemetry semantic attributes: `webauthn.username`, `webauthn.rpId`, `webauthn.origin`, `webauthn.aaguid`, `webauthn.algorithm`, `webauthn.error.code`, `webauthn.durationMs`.

### Full guide

[https://addocodes.github.io/webauthn-passkey/guides/observability.html](https://addocodes.github.io/webauthn-passkey/guides/observability.html)

---

## CLI

Two commands ship with the package:

### `npx webauthn-passkey init`

Scaffolds a complete working project.

```bash
npx webauthn-passkey init
```

Prompts for:

- Project name
- Backend framework (Express / Fastify / Koa / Hono / Next.js / Nuxt)
- Storage adapter (Memory / Prisma / Redis / MongoDB)
- Frontend framework (Vanilla / React / Vue / Svelte / Angular / Solid / Next.js / Nuxt)

Generates a project with:

- Backend with the chosen framework
- Storage adapter for the chosen database
- Frontend (scaffolded or vanilla HTML/JS)
- `.env.example`, `.gitignore`, `README.md`
- Security options already configured
- `npm install` already run

```bash
cd my-app
cp .env.example .env
npm start
# → http://localhost:3000
```

### `npx webauthn-learn`

Interactive tutorial — 6 lessons, 2-3 minutes each, covering:

1. What is WebAuthn?
2. The three actors
3. Registration in 4 steps
4. Login in 4 steps
5. Why this is safer
6. Try it yourself

```bash
npx webauthn-learn
```

### Full guide

[https://addocodes.github.io/webauthn-passkey/guides/cli.html](https://addocodes.github.io/webauthn-passkey/guides/cli.html)

---

## Architecture

```
+----------------------------------------------------------+
|  Frontend (browser)                                      |
|    WebAuthnClient (instance)                             |
|    ConditionalMediation (passkey autofill)               |
|    Capabilities (feature detection)                      |
+------------------+---------------------------------------+
                   | HTTP JSON  { challengeKey, response, username, cookies }
+------------------v---------------------------------------+
|  Adapter (abstract)                                      |
|    ExpressAdapter · FastifyAdapter · KoaAdapter          |
|    HonoAdapter · NodeAdapter                             |
|      · translate req/res <-> plain objects               |
+------------------v---------------------------------------+
                   |
+------------------v---------------------------------------+
|  WebAuthn (instance) — orchestrator                      |
|    ChallengeManager (instance)                           |
|    ChallengeBinder (session/cookie binding)              |
|    UserVerifier (UV enforcement)                         |
|    CounterPolicy (cloned authenticator detection)        |
|    RateLimiter (per-endpoint limits)                     |
|    HookRunner (observability)                            |
|    AttestationVerifier (5 formats) + TrustStore          |
|    StorageAdapter (abstract) -> MemoryStorage, etc.      |
|                                                          |
|    Uses:                                                 |
|      Core (static facade)                                |
|        · base64url · cbor · cose · AuthData              |
|        · randomChallenge · sha256 · sha384               |
|        · verifySignature (ES256/ES384/RS256/EdDSA)       |
|        · verifyClientData · parseAttestation             |
|      WebAuthnError (typed errors)                        |
+----------------------------------------------------------+
```

Design principle: the core (`WebAuthn`) never touches HTTP. Adapters translate. This is why every framework works and why your custom framework can too.

---

## API reference

### `WebAuthn` (backend)

```js
const { WebAuthn } = require('webauthn-passkey');

const wa = new WebAuthn({
  rpName: 'Liora Addo',
  rpId: 'example.com',
  origin: 'https://example.com',
  storage: new MemoryStorage(),

  // Security (all optional)
  userVerification: 'preferred',
  counterPolicy: 'relaxed',
  challengeBinding: 'none',
  rateLimits: null,
  rateLimitStore: null,
  hooks: {},
  logger: console,

  // Attestation (all optional)
  attestation: 'none',
  trustStore: null,
  allowedAaguids: [],
  requireAttestation: false,

  challengeTimeout: 60000,
});
```

#### Methods

| Method | Returns |
|---|---|
| `generateRegistrationOptions({ username, displayName?, userId?, ip? })` | `{ challengeKey, challengeBinding, publicKey }` |
| `verifyRegistration({ challengeKey, response, username?, cookies?, session?, ip? })` | `{ verified: true, username }` |
| `generateLoginOptions({ username, ip? })` | `{ challengeKey, challengeBinding, publicKey }` |
| `verifyLogin({ challengeKey, response, username?, cookies?, session?, ip? })` | `{ verified: true, username }` |
| `listCredentials({ username })` | `CredentialSummary[]` |
| `removeCredential({ username, credentialId })` | `{ removed: true }` |
| `renameCredential({ username, credentialId, name })` | `{ renamed: true }` |

Full backend API reference: [https://addocodes.github.io/webauthn-passkey/reference/backend-api.html](https://addocodes.github.io/webauthn-passkey/reference/backend-api.html)

### `WebAuthnClient` (frontend)

```js
import { WebAuthnClient, ConditionalMediation, Capabilities } from 'webauthn-passkey/frontend';

const auth = new WebAuthnClient({
  endpoints: {
    registerOptions: (u) => `/api/register/options?username=${u}`,
    registerVerify: () => '/api/register/verify',
    loginOptions: (u) => `/api/login/options?username=${u}`,
    loginVerify: () => '/api/login/verify',
  },
  transport: undefined,
});
```

#### Methods

| Method | Returns |
|---|---|
| `auth.register(username, displayName?)` | `Promise<{ verified: true, username }>` |
| `auth.login(username)` | `Promise<{ verified: true, username }>` |

#### Static helpers

- `WebAuthnClient.prepareRegistration(pk)` — base64url → ArrayBuffer
- `WebAuthnClient.prepareLogin(pk)`
- `WebAuthnClient.serializeRegistration(cred)` — ArrayBuffer → base64url
- `WebAuthnClient.serializeLogin(cred)`

Full frontend API reference: [https://addocodes.github.io/webauthn-passkey/reference/frontend-api.html](https://addocodes.github.io/webauthn-passkey/reference/frontend-api.html)

### `Core` (static facade)

```js
const { Core } = require('webauthn-passkey');

// Base64url
Core.base64url.encode(buf);          // -> string
Core.base64url.decode(str);          // -> Buffer

// CBOR — with depth + size limits
Core.cbor.decode(buf);
Core.cbor.MAX_DEPTH;         // 32
Core.cbor.MAX_BYTE_LENGTH;   // 65536

// COSE -> Node KeyObject (all four algorithms)
Core.cose.toPublicKey(coseKey);
Core.cose.algorithmFromKey(coseKey);
Core.cose.ecPointToSpki(point, 'P-256' | 'P-384');

// AuthData
const ad = new Core.AuthData(buf);
ad.verifyRpId('example.com');
ad.userPresent;
ad.userVerified;
ad.hasAttestedData;

// Helpers
Core.randomChallenge();              // -> base64url string
Core.sha256(data);                   // -> 32-byte Buffer
Core.sha384(data);                   // -> 48-byte Buffer
Core.verifySignature(pub, sig, data); // -> boolean (auto-detects algorithm)
Core.verifyClientData(b64, { challenge, type, origins });
Core.parseAttestation(b64);          // -> { attObj, authData }
```

Full Core module reference: [https://addocodes.github.io/webauthn-passkey/reference/core-module.html](https://addocodes.github.io/webauthn-passkey/reference/core-module.html)

### `StorageAdapter`

Abstract base class. Implement six required async methods plus three optional:

```js
class MyStorage extends StorageAdapter {
  // Required
  async getUserByUsername(username)      { /* -> user | null */ }
  async saveUser({ id, username })       { /* -> user */ }
  async saveCredential(payload)          { /* persist */ }
  async updateCredentialCounter(u, id, n) { /* update */ }
  async saveChallenge(key, data)         { /* persist */ }
  async consumeChallenge(key)            { /* -> data | null, MUST be atomic */ }

  // Optional (needed for credential management UI)
  async listCredentials(username)        { /* -> summary[] */ }
  async removeCredential(username, credId) { /* -> boolean */ }
  async renameCredential(username, credId, name) { /* -> boolean */ }
}
```

Full storage reference: [https://addocodes.github.io/webauthn-passkey/reference/storage.html](https://addocodes.github.io/webauthn-passkey/reference/storage.html)

### `WebAuthnError`

```js
const { WebAuthnError } = require('webauthn-passkey');

try {
  await wa.verifyLogin({ /* ... */ });
} catch (err) {
  if (err instanceof WebAuthnError) {
    console.log(err.code);        // 'INVALID_SIGNATURE', 'ORIGIN_MISMATCH', ...
    console.log(err.statusCode);  // 400, 404, 429
    console.log(err.retryAfter);  // seconds (only for RATE_LIMITED)
  }
}
```

#### All error codes

| Code | HTTP | Meaning |
|---|---|---|
| `CHALLENGE_MISMATCH` | 400 | clientDataJSON challenge doesn't match |
| `CHALLENGE_EXPIRED` | 400 | challenge missing or timed out |
| `CHALLENGE_BINDING_MISMATCH` | 400 | session/cookie binding mismatch |
| `CHALLENGE_ALREADY_CONSUMED` | 400 | challenge was already consumed (concurrent verify) |
| `ORIGIN_MISMATCH` | 400 | clientDataJSON origin not in allowed list |
| `RPID_MISMATCH` | 400 | authenticatorData rpIdHash doesn't match |
| `INVALID_SIGNATURE` | 400 | signature verification failed |
| `UNKNOWN_CREDENTIAL` | 400 | credential ID not found for user |
| `USER_NOT_FOUND` | 404 | user has no registered passkeys |
| `USER_VERIFICATION_REQUIRED` | 400 | UV required but not performed |
| `COUNTER_REGRESSION` | 400 | signCount decreased — likely cloned authenticator |
| `ATTESTATION_FAILED` | 400 | attestation verification failed |
| `ATTESTATION_NOT_SUPPORTED` | 400 | attestation format not implemented |
| `AAGUID_NOT_ALLOWED` | 400 | authenticator not in allowlist |
| `RATE_LIMITED` | 429 | rate limit exceeded (see Retry-After) |
| `UNSUPPORTED_ALGORITHM` | 400 | public key algorithm not supported |
| `MALFORMED` | 400 | generic parse error |
| `MALFORMED_REQUEST` | 400 | request body malformed |

Full error reference: [https://addocodes.github.io/webauthn-passkey/reference/errors.html](https://addocodes.github.io/webauthn-passkey/reference/errors.html)

---

## Storage backends

### In-memory (default)

```js
const { MemoryStorage } = require('webauthn-passkey');
const storage = new MemoryStorage();
```

Development only. Data is lost on restart. Not process-safe.

### PostgreSQL with Prisma

```prisma
model User {
  id          Bytes        @id
  username    String       @unique
  createdAt   DateTime     @default(now())
  credentials Credential[]
}

model Credential {
  id             Bytes     @id
  userId         Bytes
  publicKey      Bytes
  counter        Int       @default(0)
  createdAt      DateTime  @default(now())
  lastUsedAt     DateTime?
  deviceName     String?
  aaguid         String?
  backupEligible Boolean   @default(false)
  backupState    Boolean   @default(false)
  user           User      @relation(fields: [userId], references: [id], onDelete: Cascade)
}

model Challenge {
  key       String   @id
  challenge String
  username  String
  type      String
  expiresAt BigInt
}
```

```js
class PrismaStorage extends StorageAdapter {
  async consumeChallenge(key) {
    // ATOMIC — delete-and-return in a single transaction
    const record = await this.prisma.$transaction(async (tx) => {
      const ch = await tx.challenge.findUnique({ where: { key } });
      if (!ch) return null;
      await tx.challenge.delete({ where: { key } });
      return ch;
    });
    if (!record || Number(record.expiresAt) < Date.now()) return null;
    return { ...record, expiresAt: Number(record.expiresAt) };
  }
  // ... other methods — see the Storage guide
}
```

### Redis

Uses `GETDEL` for atomic consume. See the [Storage guide](https://addocodes.github.io/webauthn-passkey/reference/storage.html#redis) for the complete implementation.

### SQLite

Uses transaction wrapper for atomic consume. See the [Storage guide](https://addocodes.github.io/webauthn-passkey/reference/storage.html#sqlite) for the complete implementation.

### Cloudflare D1

Uses `DELETE ... RETURNING` for atomic consume. See the [Cloudflare Workers page](https://addocodes.github.io/webauthn-passkey/backend/cloudflare-workers.html) for the complete implementation.

### MongoDB

Uses `findOneAndDelete` for atomic consume. See the [Storage guide](https://addocodes.github.io/webauthn-passkey/reference/storage.html#mongo) for the complete implementation.

### Custom adapter

Any class extending `StorageAdapter` with the required methods works. See the [full storage guide](https://addocodes.github.io/webauthn-passkey/reference/storage.html) for a complete example.

---

## Project layout

### No bundler (vanilla)

```
passkey-demo/
├── node_modules/
├── public/
│   ├── app.js
│   ├── index.html
│   └── style.css
├── package.json
├── package-lock.json
└── server.js
```

### With a bundler (Vite/Webpack)

```
passkey-demo/
├── src/
│   ├── main.js
│   ├── index.html
│   └── style.css
├── dist/
├── node_modules/
├── package.json
├── package-lock.json
├── server.js
└── vite.config.js
```

### With framework wrappers (React / Vue / Svelte / etc.)

```
src/
├── App.jsx                 # imports from 'webauthn-passkey/react'
├── useAuth.js              # wraps usePasskey
└── components/
    └── Login.jsx           # uses usePasskey + useConditionalMediation
```

Full project layout guide: [https://addocodes.github.io/webauthn-passkey/project-layout.html](https://addocodes.github.io/webauthn-passkey/project-layout.html)

---

## Testing

### Running the library's tests

```bash
npm test                    # unit tests
npm run test:integration    # real HTTP E2E
npm run test:property       # property-based (fast-check)
npm run test:types          # TypeScript declaration tests (tsd)
npm run test:e2e            # Playwright virtual authenticator
npm run test:fuzz           # 30-minute fuzz run
npm run test:conformance    # W3C conformance
npm run test:all            # everything
npm run coverage            # coverage report
```

### Six testing layers

| Layer | Command | What it catches | Speed |
|---|---|---|---|
| Unit | `npm test` | Logic bugs in isolation | ~1 second |
| Integration | `npm run test:integration` | HTTP wiring, JSON shape, error propagation | ~2 seconds |
| Property-based | `npm run test:property` | Edge cases you didn't think of | ~5 seconds |
| TypeScript | `npm run test:types` | Type drift between JS and `.d.ts` | ~3 seconds |
| E2E (browser) | `npm run test:e2e` | Real `navigator.credentials` integration | ~15 seconds |
| Fuzz | `npm run test:fuzz` | Crashes, infinite loops, memory blowups | ~30 minutes |
| Conformance | `npm run test:conformance` | W3C spec compliance | ~2 seconds |

### Virtual authenticator (Playwright)

Chrome and Edge expose a virtual authenticator via the DevTools Protocol:

```js
const { chromium } = require('playwright');

const browser = await chromium.launch();
const page = await browser.newPage();
const client = await page.context().newCDPSession(page);

await client.send('WebAuthn.enable');
await client.send('WebAuthn.addVirtualAuthenticator', {
  options: {
    protocol: 'ctap2',
    transport: 'internal',
    hasResidentKey: true,
    hasUserVerification: true,
    isUserVerified: true,
  },
});

await page.goto('http://localhost:3000');
await page.fill('#username', 'liora');
await page.click('#register');
await page.click('#login');
```

Full testing guide: [https://addocodes.github.io/webauthn-passkey/guides/testing.html](https://addocodes.github.io/webauthn-passkey/guides/testing.html)

---

## TypeScript

Full `.d.ts` declarations ship with the package. No `@types/*` needed.

```ts
import {
  WebAuthn,
  MemoryStorage,
  WebAuthnError,
  TrustStore,
} from 'webauthn-passkey';

import type {
  RegistrationOptions,
  AuthenticationOptions,
  RegistrationResponse,
  AuthenticationResponse,
  StoredUser,
  StoredCredential,
  CredentialSummary,
  Hooks,
  UserVerificationRequirement,
  CounterPolicyMode,
  ChallengeBindingMode,
  RateLimitConfig,
  AttestationMode,
} from 'webauthn-passkey';

const wa = new WebAuthn({
  rpName: 'Liora Addo',
  rpId: 'example.com',
  origin: 'https://example.com',
  storage: new MemoryStorage(),

  userVerification: 'required',
  counterPolicy: 'strict',
  challengeBinding: 'cookie',
  attestation: 'direct',
  trustStore: new TrustStore({ mode: 'auto' }),
});

const opts: RegistrationOptions = await wa.generateRegistrationOptions({
  username: 'liora',
  displayName: 'Liora Addo',
});

try {
  const result = await wa.verifyRegistration({
    challengeKey: opts.challengeKey,
    response,
    username: 'liora',
  });
  if (result.verified) console.log(result.username);
} catch (err) {
  if (err instanceof WebAuthnError) console.log(err.code);
}
```

The package uses `tsd` to guarantee the declarations never drift from the JS.

Full TypeScript guide: [https://addocodes.github.io/webauthn-passkey/guides/typescript.html](https://addocodes.github.io/webauthn-passkey/guides/typescript.html)

---

## Builds

| File | Format | Size | Use case |
|---|---|---|---|
| `src/index.js` | CJS | — | `require()` on Node |
| `dist/webauthn-passkey.cjs` | CJS bundle | ~20 KB | Bundled Node build |
| `dist/webauthn-passkey.esm.js` | ESM bundle | ~20 KB | `import` on Node |
| `dist/webauthn-passkey.umd.js` | UMD | ~20 KB | `<script>` in Node contexts |
| `dist/frontend.esm.js` | ESM | ~4 KB | Bundlers (Webpack, Vite, Rollup) |
| `dist/frontend.umd.js` | UMD | ~4 KB minified | `<script src="...">` |

Unpacked size: ~60 KB. Gzipped: ~14 KB.

All builds include TypeScript declarations.

---

## Comparison

| Feature | `webauthn-passkey` | `@simplewebauthn` | `fido2-lib` | `@passwordless-id/webauthn` |
|---|---|---|---|---|
| Zero runtime deps | Yes | No | No | No |
| Class-based | Yes | No | Yes | No |
| Backend-agnostic | Yes | Partial | No | Partial |
| Frontend-agnostic | Yes | Yes | No | Partial |
| HTTP adapters built-in | Yes — 5 | No | No | No |
| Framework wrappers | Yes — 7 | No | No | No |
| Conditional UI (autofill) | Yes | Yes | No | No |
| Attestation verification | Yes — 5 formats | Yes | Yes | No |
| AAGUID allowlist | Yes | Partial | Yes | No |
| User verification enforcement | Yes | Partial | Yes | No |
| Counter policy | Yes — 3 modes | Yes | Yes | Partial |
| Challenge session binding | Yes | No | No | No |
| Rate limiting built-in | Yes | No | No | No |
| Observability hooks | Yes — 6 + Sentry + OTel | No | No | No |
| Credential management | Yes — 3 methods | No | No | No |
| Email recovery | Yes | No | No | No |
| CLI scaffolding | Yes | No | No | No |
| OpenAPI spec | Yes | No | No | No |
| Fuzz + property-based tests | Yes | No | No | No |
| Playwright E2E | Yes | Partial | No | No |

---

## FAQ

**Is this production-ready?**

Yes — verification follows the WebAuthn Level 2 spec. The library has unit, integration, property-based, fuzz, E2E, and W3C conformance tests. As with any auth library, test in your own environment and follow the [security checklist](https://addocodes.github.io/webauthn-passkey/guides/security.html).

**What Node.js versions are supported?**

Node 18, 20, 22, and 24.

**Does it work in Deno or Bun?**

Yes. Deno uses `npm:` imports. Bun is drop-in compatible.

**Does it work in browsers?**

Only the `WebAuthnClient`, `ConditionalMediation`, and `Capabilities` from `webauthn-passkey/frontend`. The verification logic is server-side only.

**Can I use this with React Native?**

No — React Native doesn't expose `navigator.credentials`.

**Where are private keys stored?**

Never on your server. The hardware chip generates a key pair. The private key stays in the secure enclave; only the public key is sent.

**What algorithms are supported?**

All four WebAuthn algorithm families: ES256 (default), RS256 (Windows Hello), ES384 (P-384), EdDSA (Ed25519). All are advertised in `pubKeyCredParams` during registration.

**What is user verification (UV)?**

UV proves the actual human is present at the authenticator — typically via biometrics or a device PIN. Set `userVerification: 'required'` to reject tap-only authentication.

**What is the counter policy?**

The sign counter should increment on every authentication. If it decreases, it may mean a cloned authenticator. `relaxed` allows synced passkeys that always return 0; `strict` logs 0-to-0 transitions; `reject-zero` requires hardware that increments.

**What is challenge binding?**

Binds the challenge to a session or cookie. Prevents an attacker from using a `challengeKey` leaked from another tab/session. Set `challengeBinding: 'cookie'` or `'both'`.

**What is rate limiting?**

Per-endpoint limits on the four auth endpoints. Prevents auth enumeration, flooding, and brute-force attacks. Throws `RATE_LIMITED` with a `Retry-After` header.

**What is attestation?**

Proves which authenticator model created the credential. Supports `packed`, `tpm`, `android-key`, `apple`, `fido-u2f`. Set `attestation: 'direct'` plus a `TrustStore`.

**What is conditional UI?**

Passkey autofill. When a registered user focuses the username input, the browser suggests their passkeys in the autofill dropdown. One tap → biometrics → logged in. The input must have `autocomplete="username webauthn"`.

**How do I manage a user's passkeys?**

Three methods: `listCredentials()`, `removeCredential()`, `renameCredential()`. Requires your storage adapter to implement them (MemoryStorage, Prisma, Redis, Mongo, D1, SQLite reference implementations all do).

**What if a user loses their device?**

Use `EmailRecovery` to send a magic link. Or provide a backup security key, printed recovery codes, or support-mediated recovery.

**How do I add observability?**

Use the `hooks` option (6 lifecycle callbacks). Or use the built-in Sentry or OpenTelemetry integrations.

**Do I need a framework wrapper?**

No — the base `WebAuthnClient` works with any framework. But the wrappers make the code idiomatic for that framework.

**Are framework wrappers tree-shakeable?**

Yes. Each wrapper is a separate subpath (`webauthn-passkey/react`, etc.), so bundlers only include the code for the framework you actually use.

**Can a user register multiple passkeys?**

Yes. `saveCredential()` appends. `generateLoginOptions()` lists all of them in `allowCredentials`.

**Can usernames have spaces?**

Yes. WebAuthn accepts any UTF-8 string. For production, use a stable unique ID (email/UUID) as `username` and pass the full name as `displayName`. Example: `username: 'liora'`, `displayName: 'Liora Addo'`.

**Does it work on mobile?**

Yes. iOS and Android show native biometric prompts. Cross-device authentication (scan QR with phone) works out of the box.

**How do I handle sessions?**

The library deliberately doesn't manage sessions. After `verifyLogin()` succeeds, create a session using your existing framework.

Full FAQ: [https://addocodes.github.io/webauthn-passkey/faq.html](https://addocodes.github.io/webauthn-passkey/faq.html)

---

## Troubleshooting

### Browser errors

| Error | Cause | Fix |
|---|---|---|
| `SecurityError` | Not on HTTPS/localhost | Use `https://` or `http://localhost` |
| `NotAllowedError` | User cancelled | Trigger from a click event, not on load |
| `InvalidStateError` | Already registered | Show "try login instead" |

### Server errors (new in 1.0.3)

| Error | Cause | Fix |
|---|---|---|
| `CHALLENGE_BINDING_MISMATCH` | Cookie/session doesn't match | Ensure `credentials: 'include'` in fetch; check Set-Cookie headers |
| `USER_VERIFICATION_REQUIRED` | User tapped instead of biometrics | Expected if `userVerification: 'required'`; show "use fingerprint" message |
| `RATE_LIMITED` | Too many requests | Honor `Retry-After` header; adjust limits if too strict |
| `ATTESTATION_FAILED` | Attestation verification failed | Check trust store has the right roots; check `fmt` value |
| `AAGUID_NOT_ALLOWED` | Authenticator not in allowlist | Add to `allowedAaguids` or remove restriction |

### Original errors

| Error | Cause | Fix |
|---|---|---|
| `ORIGIN_MISMATCH` | Config mismatch | Copy URL from browser bar into `origin` |
| `CHALLENGE_MISMATCH` | Multiple tabs / restart | Use persistent storage; disable parallel flows |
| `RPID_MISMATCH` | `rpId` not a suffix of origin | Ensure `rpId` is the registrable domain |
| `COUNTER_REGRESSION` | Cloned authenticator? | Log and investigate — never auto-dismiss |
| `INVALID_SIGNATURE` | Corrupt stored key | Ask user to re-register; log the event |

### Test errors

- `MODULE_NOT_FOUND` on `npm test` — use quoted glob: `"test/unit/**/*.test.js"`
- `Cannot use import statement outside a module` — add `src/frontend/package.json` with `{"type": "module"}`
- `navigator.credentials is undefined` in tests — use `Object.defineProperty(globalThis, 'navigator', { value, writable: true, configurable: true })`

Full troubleshooting guide: [https://addocodes.github.io/webauthn-passkey/guides/troubleshooting.html](https://addocodes.github.io/webauthn-passkey/guides/troubleshooting.html)

---

## Contributing

Contributions welcome. Please:

1. Fork the repo
2. Create a feature branch (`git checkout -b feat/my-feature`)
3. Write tests for your change
4. Ensure `npm run verify` passes
5. Open a pull request

Ideas for contributions:

- Official storage subclasses published as separate packages (`@webauthn-passkey/prisma`, etc.)
- i18n error messages
- More framework examples (Remix, Fresh, Hapi, Elysia)
- W3C conformance test vectors in the test suite
- Video tutorials

---

## Links

- Documentation: [https://addocodes.github.io/webauthn-passkey/](https://addocodes.github.io/webauthn-passkey/)
- GitHub: [https://github.com/addocodes/webauthn-passkey](https://github.com/addocodes/webauthn-passkey)
- Issues: [https://github.com/addocodes/webauthn-passkey/issues](https://github.com/addocodes/webauthn-passkey/issues)
- npm: [https://www.npmjs.com/package/webauthn-passkey](https://www.npmjs.com/package/webauthn-passkey)
- OpenAPI spec: [spec/webauthn.openapi.json](spec/webauthn.openapi.json)
- AI documentation: [llms.txt](llms.txt)

---

## License

MIT (c) [Constant Addo](https://github.com/addocodes)

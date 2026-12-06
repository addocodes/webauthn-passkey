# webauthn-passkey

> 🔐 **Class-based, framework-agnostic WebAuthn/Passkey library** for Node.js backends and browser frontends.  
> Zero runtime dependencies. Full TypeScript support. CJS + ESM + UMD builds.

[![npm version](https://img.shields.io/npm/v/webauthn-passkey.svg)](https://www.npmjs.com/package/webauthn-passkey)
[![npm downloads](https://img.shields.io/npm/dm/webauthn-passkey.svg)](https://www.npmjs.com/package/webauthn-passkey)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![Node.js](https://img.shields.io/badge/node-%3E%3D18-brightgreen.svg)](https://nodejs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-ready-blue.svg)](https://www.typescriptlang.org/)
[![Zero dependencies](https://img.shields.io/badge/dependencies-0-brightgreen.svg)](package.json)
[![Tests](https://github.com/yourusername/webauthn-passkey/actions/workflows/test.yml/badge.svg)](https://github.com/yourusername/webauthn-passkey/actions)

---

## Table of Contents

- [What is this?](#what-is-this)
- [Why `webauthn-passkey`?](#why-webauthn-passkey)
- [Features](#features)
- [Installation](#installation)
- [Quick Start](#quick-start)
  - [Backend — Express](#backend--express)
  - [Backend — Fastify](#backend--fastify)
  - [Backend — Koa](#backend--koa)
  - [Backend — Hono](#backend--hono)
  - [Backend — Raw Node `http`](#backend--raw-node-http)
  - [Frontend — Any Framework](#frontend--any-framework)
- [Architecture](#architecture)
- [API Reference](#api-reference)
  - [`WebAuthn` (backend orchestrator)](#webauthn-backend-orchestrator)
  - [`WebAuthnClient` (frontend)](#webauthnclient-frontend)
  - [`Core` (static façade)](#core-static-façade)
  - [`StorageAdapter`](#storageadapter)
  - [`ChallengeManager`](#challengemanager)
  - [`WebAuthnError`](#webauthnerror)
  - [Adapters](#adapters)
- [Storage Backends](#storage-backends)
  - [In-Memory (default)](#in-memory-default)
  - [PostgreSQL with Prisma](#postgresql-with-prisma)
  - [Redis](#redis)
  - [MongoDB](#mongodb)
  - [Cloudflare D1 / KV](#cloudflare-d1--kv)
- [Frontend Integration](#frontend-integration)
  - [Vanilla JavaScript](#vanilla-javascript)
  - [React](#react)
  - [Vue 3](#vue-3)
  - [Svelte / SvelteKit](#svelte--sveltekit)
  - [Angular](#angular)
  - [SolidJS](#solidjs)
  - [Next.js](#nextjs)
  - [Nuxt 3](#nuxt-3)
- [Advanced Usage](#advanced-usage)
  - [Multiple Origins (dev + prod)](#multiple-origins-dev--prod)
  - [Passkey-only mode (no username)](#passkey-only-mode-no-username)
  - [Session Management](#session-management)
  - [Custom Error Handling](#custom-error-handling)
  - [Low-level crypto access with `Core`](#low-level-crypto-access-with-core)
  - [Custom Storage Backend](#custom-storage-backend)
  - [Serverless / Edge Deployments](#serverless--edge-deployments)
- [Security Considerations](#security-considerations)
- [Testing](#testing)
- [TypeScript](#typescript)
- [Builds](#builds)
- [Comparison](#comparison)
- [FAQ](#faq)
- [Troubleshooting](#troubleshooting)
- [Contributing](#contributing)
- [License](#license)

---

## What is this?

**`webauthn-passkey`** is a **class-based**, **framework-agnostic** WebAuthn / Passkey library for:

- **Any Node.js backend** — Express, Fastify, Koa, Hono, raw `http`, Next.js, Nuxt, serverless functions
- **Any browser frontend** — React, Vue, Svelte, Angular, Solid, vanilla JS
- **Any module system** — CommonJS, ESM, UMD

It uses only **native browser APIs** (`navigator.credentials`) and **Node's built-in `crypto` module**. No third-party runtime dependencies. No lock-in. No "magic".

You get passwordless authentication via:

- 🔑 **Passkeys** (biometrics, device PIN)
- 🗝️ **Security keys** (YubiKey, Titan, etc.)
- 📱 **Cross-device authentication** (scan QR with your phone)

---

## Why `webauthn-passkey`?

| Feature | `webauthn-passkey` | `@simplewebauthn` | `fido2-lib` |
|---|---|---|---|
| **Zero runtime dependencies** | ✅ | ❌ | ❌ |
| **Class-based API** | ✅ | ❌ (functions) | ✅ |
| **Framework-agnostic backend** | ✅ | ⚠️ (helpers only) | ❌ |
| **Framework-agnostic frontend** | ✅ | ✅ | ❌ (backend only) |
| **CJS + ESM + UMD** | ✅ | ⚠️ partial | ❌ |
| **Full TypeScript declarations** | ✅ | ✅ | ✅ |
| **Built-in HTTP adapters** (Express/Fastify/Koa/Hono/Node) | ✅ | ❌ | ❌ |
| **Storage adapter pattern** | ✅ | ⚠️ | ❌ |
| **Static `Core` façade** (`cbor`, `base64url`, `cose`) | ✅ | ❌ | ⚠️ |
| **Works in serverless / edge** | ✅ | ✅ | ⚠️ |

---

## Features

- 🔐 **Full WebAuthn Level 2 / Level 3 verification** — challenges, origin, rpId, clientDataJSON, authenticatorData, signature
- **Class-based design** — every layer is a class you can extend
- **Framework-agnostic core** — `WebAuthn` never touches `req`/`res`
- **5 built-in backend adapters** — Express, Fastify, Koa, Hono, raw Node
- **Framework-agnostic frontend client** — works with any browser framework
- **Dual CJS + ESM + UMD builds** — works in Node, bundlers, and `<script>` tags
- **First-class TypeScript** — `.d.ts` next to every JS module
- **Pluggable storage** — in-memory, Postgres, Redis, Mongo, D1, anything
- **Anti-replay counter checks** with sensible defaults
- **Zero runtime dependencies** — only `crypto`, `http`, `fs`, `path`
- **100+ tests** using Node's built-in test runner
- **Cross-device & cross-platform** authentication supported
- **Multi-origin support** for dev + staging + prod
- **Structured error codes** via `WebAuthnError`
- **Low-level `Core`** for advanced use cases

---

## Installation

```bash
npm install webauthn-passkey
# or
pnpm add webauthn-passkey
# or
yarn add webauthn-passkey
```

Requires **Node.js ≥ 18** on the backend.

---

## Quick Start

### Backend — Express

```js
const express = require('express');
const {
  WebAuthn,
  MemoryStorage,
  ExpressAdapter,
} = require('webauthn-passkey');

const app = express();
app.use(express.json());

const wa = new WebAuthn({
  rpName: 'My App',
  rpId: 'localhost',
  origin: 'http://localhost:3000',
  storage: new MemoryStorage(),
});

app.use('/api', new ExpressAdapter(wa).router(express));

app.listen(3000, () => console.log('→ http://localhost:3000'));
```

### Backend — Fastify

```js
const fastify = require('fastify')();
const { WebAuthn, MemoryStorage, FastifyAdapter } = require('webauthn-passkey');

const wa = new WebAuthn({
  rpName: 'My App',
  rpId: 'localhost',
  origin: 'http://localhost:3000',
  storage: new MemoryStorage(),
});

fastify.register((f) => new FastifyAdapter(wa).register(f), { prefix: '/api' });

fastify.listen({ port: 3000 }, () => console.log('→ http://localhost:3000'));
```

### Backend — Koa

```js
const Koa = require('koa');
const Router = require('@koa/router');
const bodyParser = require('koa-bodyparser');
const { WebAuthn, MemoryStorage, KoaAdapter } = require('webauthn-passkey');

const app = new Koa();
app.use(bodyParser());

const wa = new WebAuthn({
  rpName: 'My App',
  rpId: 'localhost',
  origin: 'http://localhost:3000',
  storage: new MemoryStorage(),
});

const router = new Router();
new KoaAdapter(wa).mount(router);
app.use(router.routes());
app.use(router.allowedMethods());

app.listen(3000, () => console.log('→ http://localhost:3000'));
```

### Backend — Hono

```js
const { Hono } = require('hono');
const { serve } = require('@hono/node-server');
const { WebAuthn, MemoryStorage, HonoAdapter } = require('webauthn-passkey');

const app = new Hono();

const wa = new WebAuthn({
  rpName: 'My App',
  rpId: 'localhost',
  origin: 'http://localhost:3000',
  storage: new MemoryStorage(),
});

new HonoAdapter(wa).mount(app);
serve({ fetch: app.fetch, port: 3000 });
```

### Backend — Raw Node `http`

```js
const http = require('http');
const { WebAuthn, MemoryStorage, NodeAdapter } = require('webauthn-passkey');

const wa = new WebAuthn({
  rpName: 'My App',
  rpId: 'localhost',
  origin: 'http://localhost:3000',
  storage: new MemoryStorage(),
});

const handler = new NodeAdapter(wa).handler();

http.createServer(async (req, res) => {
  if (await handler(req, res)) return;
  res.writeHead(404);
  res.end('Not found');
}).listen(3000);
```

### Frontend — Any Framework

```js
import { WebAuthnClient } from 'webauthn-passkey/frontend';

const auth = new WebAuthnClient({
  endpoints: {
    registerOptions: (u) => `/api/register/options?username=${encodeURIComponent(u)}`,
    registerVerify:  ()  => '/api/register/verify',
    loginOptions:    (u) => `/api/login/options?username=${encodeURIComponent(u)}`,
    loginVerify:     ()  => '/api/login/verify',
  },
});

// Register a passkey
await auth.register('Liora Addo');

// Log in with the passkey
const result = await auth.login('Liora Addo');
console.log(result.username); // 'Liora Addo'
```

**That's it.** The browser will prompt for biometrics/security key. Everything else is handled.

---

## Architecture

```
┌────────────────────────────────────────────────────────┐
│  Frontend (browser)                                    │
│    WebAuthnClient (instance)                           │
│      · Base64Url (static)                              │
└──────────────┬─────────────────────────────────────────┘
               │ HTTP JSON  { challengeKey, response, username }
┌──────────────▼─────────────────────────────────────────┐
│  Adapter (abstract)                                    │
│    ExpressAdapter · FastifyAdapter · KoaAdapter        │
│    HonoAdapter · NodeAdapter                           │
│      · translate req/res ↔ plain objects               │
└──────────────┬─────────────────────────────────────────┘
               │
┌──────────────▼─────────────────────────────────────────┐
│  WebAuthn (instance) — orchestrator                    │
│    ChallengeManager (instance)                         │
│    StorageAdapter (abstract) → MemoryStorage, etc.     │
│                                                        │
│    Uses:                                               │
│      Core (static façade)                              │
│        · base64url · cbor · cose · AuthData            │
│        · randomChallenge · sha256 · verifySignature    │
│        · verifyClientData · parseAttestation           │
│      WebAuthnError (typed errors)                      │
└────────────────────────────────────────────────────────┘
```

**Design principle:** the core (`WebAuthn`) never touches HTTP. Adapters translate. This is why every framework works and why your custom framework can too.

---

## API Reference

### `WebAuthn` (backend orchestrator)

```js
const { WebAuthn } = require('webauthn-passkey');

const wa = new WebAuthn({
  rpName: 'My App',                    // Human-readable RP name
  rpId: 'example.com',                 // RP ID (domain, no protocol)
  origin: 'https://example.com',       // Full origin or array
  storage: new MemoryStorage(),        // Storage adapter
  challengeTimeout: 60000,             // Optional, default 60s
});
```

#### `wa.generateRegistrationOptions({ username, displayName, userId })`

Returns:

```js
{
  challengeKey: 'abc123...',           // echo this back to verify
  publicKey: {
    challenge: 'base64url...',
    rp: { name: 'My App', id: 'example.com' },
    user: { id: 'base64url...', name: 'Liora Addo', displayName: 'Liora Addo' },
    pubKeyCredParams: [{ type: 'public-key', alg: -7 }],
    timeout: 60000,
    attestation: 'none',
    excludeCredentials: [...],
    authenticatorSelection: {
      residentKey: 'preferred',
      userVerification: 'preferred',
    },
  },
}
```

#### `wa.verifyRegistration({ challengeKey, response, username })`

Returns `{ verified: true, username: 'Liora Addo' }` on success, or throws `WebAuthnError`.

#### `wa.generateLoginOptions({ username })`

Returns:

```js
{
  challengeKey: 'xyz789...',
  publicKey: {
    challenge: 'base64url...',
    rpId: 'example.com',
    timeout: 60000,
    userVerification: 'preferred',
    allowCredentials: [{ type: 'public-key', id: 'base64url...' }],
  },
}
```

#### `wa.verifyLogin({ challengeKey, response, username })`

Returns `{ verified: true, username: 'Liora Addo' }` or throws.

---

### `WebAuthnClient` (frontend)

```js
import { WebAuthnClient } from 'webauthn-passkey/frontend';

const auth = new WebAuthnClient({
  endpoints: { registerOptions, registerVerify, loginOptions, loginVerify },
  transport: customTransport,   // optional
});
```

#### `auth.register(username, displayName?)`

Returns `Promise<{ verified: true, username: string }>`.

#### `auth.login(username)`

Returns `Promise<{ verified: true, username: string }>`.

#### Static helpers

```js
WebAuthnClient.prepareRegistration(pk);          // base64url → ArrayBuffer
WebAuthnClient.prepareLogin(pk);
WebAuthnClient.serializeRegistration(cred);      // ArrayBuffer → base64url
WebAuthnClient.serializeLogin(cred);
```

#### Custom transport

```js
const auth = new WebAuthnClient({
  endpoints: { /* ... */ },
  transport: async (url, init) => {
    const res = await fetch(url, {
      ...init,
      credentials: 'include',          // send cookies
      headers: { ...init?.headers, 'X-CSRF': getCsrfToken() },
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error);
    return data;
  },
});
```

---

### `Core` (static façade)

Low-level access to every primitive:

```js
const { Core } = require('webauthn-passkey');

// Base64url
Core.base64url.encode(buf);          // → string
Core.base64url.decode(str);          // → Buffer

// CBOR
Core.cbor.decode(buf);               // → plain object

// COSE → Node KeyObject
Core.cose.toPublicKey(coseKey);

// AuthData parser
const ad = new Core.AuthData(buf);
ad.verifyRpId('example.com');        // → boolean

// Helpers
Core.randomChallenge();              // → base64url string
Core.sha256(data);                   // → Buffer
Core.verifySignature(pub, sig, data); // → boolean
Core.verifyClientData(b64, { challenge, type, origins });
Core.parseAttestation(b64);          // → { attObj, authData }
```

---

### `StorageAdapter`

Abstract base class. Implement 5 methods:

```js
class MyStorage extends StorageAdapter {
  async getUserByUsername(username)      { /* → user | null */ }
  async saveCredential(payload)          { /* persist */ }
  async updateCredentialCounter(u, id, n) { /* update */ }
  async saveChallenge(key, data)         { /* persist */ }
  async consumeChallenge(key)            { /* → data | null */ }
}
```

Data shapes:

```js
// user
{
  id: Buffer,                      // 16 random bytes
  username: 'Liora Addo',
  credentials: [
    { id: Buffer, publicKey: Buffer, counter: number }
  ]
}

// challenge
{
  challenge: 'base64url',
  username: 'Liora Addo',
  type: 'register' | 'login',
  expiresAt: 1234567890
}
```

---

### `ChallengeManager`

```js
const { ChallengeManager } = require('webauthn-passkey');

const cm = new ChallengeManager({ storage, timeout: 60000 });

const { key, challenge } = await cm.issue({ username: 'Liora Addo', type: 'register' });
const data = await cm.consume(key, 'register');
```

---

### `WebAuthnError`

```js
const { WebAuthnError } = require('webauthn-passkey');

try {
  await wa.verifyLogin({ /* ... */ });
} catch (err) {
  if (err instanceof WebAuthnError) {
    console.log(err.code);        // 'INVALID_SIGNATURE', 'ORIGIN_MISMATCH', ...
    console.log(err.statusCode);  // 400, 404
  }
}
```

**Available codes:**

| Code | Meaning |
|---|---|
| `CHALLENGE_MISMATCH` | clientDataJSON challenge doesn't match |
| `CHALLENGE_EXPIRED` | challenge missing or timed out |
| `ORIGIN_MISMATCH` | clientDataJSON origin not in allowed list |
| `RPID_MISMATCH` | authenticatorData rpIdHash doesn't match |
| `INVALID_SIGNATURE` | ECDSA signature verification failed |
| `UNKNOWN_CREDENTIAL` | credential ID not found for user |
| `USER_NOT_FOUND` | user has no registered passkeys |
| `COUNTER_REGRESSION` | signCount decreased — likely cloned authenticator |
| `MALFORMED` | generic parse error |

---

### Adapters

All adapters extend `Adapter` and share `this.webauthn`.

```js
const {
  Adapter,             // abstract base
  ExpressAdapter,
  FastifyAdapter,
  KoaAdapter,
  HonoAdapter,
  NodeAdapter,
} = require('webauthn-passkey');
```

#### `ExpressAdapter`

```js
app.use('/api', new ExpressAdapter(wa).router(express));
```

#### `FastifyAdapter`

```js
fastify.register((f) => new FastifyAdapter(wa).register(f), { prefix: '/api' });
```

#### `KoaAdapter`

```js
new KoaAdapter(wa).mount(router, '/api');
```

#### `HonoAdapter`

```js
new HonoAdapter(wa).mount(app, '/api');
```

#### `NodeAdapter`

```js
const handler = new NodeAdapter(wa, { basePath: '/api' }).handler();
```

#### Custom adapter

```js
const { Adapter } = require('webauthn-passkey');

class MyFrameworkAdapter extends Adapter {
  async registerOptions(req, res) {
    const out = await this.webauthn.generateRegistrationOptions({
      username: req.query.username,
    });
    res.send(out);
  }
  // ... 3 more
}
```

---

## Storage Backends

### In-Memory (default)

```js
const { MemoryStorage } = require('webauthn-passkey');
const storage = new MemoryStorage();
```

⚠️ **Development only.** Data is lost on restart. **Not** process-safe.

---

### PostgreSQL with Prisma

**`prisma/schema.prisma`:**

```prisma
model User {
  id          Bytes    @id
  username    String   @unique
  credentials Credential[]
}

model Credential {
  id         Bytes  @id
  userId     Bytes
  publicKey  Bytes
  counter    Int    @default(0)
  user       User   @relation(fields: [userId], references: [id], onDelete: Cascade)
}

model Challenge {
  key       String   @id
  challenge String
  username  String
  type      String
  expiresAt BigInt
}
```

**`Storage/PrismaStorage.js`:**

```js
const { StorageAdapter } = require('webauthn-passkey');
const { PrismaClient } = require('@prisma/client');
const crypto = require('crypto');

class PrismaStorage extends StorageAdapter {
  constructor() {
    super();
    this.prisma = new PrismaClient();
  }

  async getUserByUsername(username) {
    return this.prisma.user.findUnique({
      where: { username },
      include: { credentials: true },
    });
  }

  async saveCredential({ username, credentialId, publicKey, counter }) {
    let user = await this.prisma.user.findUnique({ where: { username } });
    if (!user) {
      user = await this.prisma.user.create({
        data: { id: crypto.randomBytes(16), username },
      });
    }
    await this.prisma.credential.create({
      data: {
        id: credentialId,
        userId: user.id,
        publicKey,
        counter,
      },
    });
  }

  async updateCredentialCounter(username, credentialId, counter) {
    await this.prisma.credential.update({
      where: { id: credentialId },
      data: { counter },
    });
  }

  async saveChallenge(key, data) {
    await this.prisma.challenge.upsert({
      where: { key },
      create: { key, ...data, expiresAt: BigInt(data.expiresAt) },
      update: { ...data, expiresAt: BigInt(data.expiresAt) },
    });
  }

  async consumeChallenge(key) {
    const ch = await this.prisma.challenge.findUnique({ where: { key } });
    if (!ch) return null;
    await this.prisma.challenge.delete({ where: { key } });
    if (Number(ch.expiresAt) < Date.now()) return null;
    return { ...ch, expiresAt: Number(ch.expiresAt) };
  }
}

module.exports = { PrismaStorage };
```

**Usage:**

```js
const wa = new WebAuthn({
  rpName: 'My App',
  rpId: 'example.com',
  origin: 'https://example.com',
  storage: new PrismaStorage(),
});
```

---

### Redis

```js
const { StorageAdapter } = require('webauthn-passkey');
const { createClient } = require('redis');
const crypto = require('crypto');

class RedisStorage extends StorageAdapter {
  constructor(client) {
    super();
    this.redis = client;
  }

  async getUserByUsername(username) {
    const raw = await this.redis.get(`user:${username}`);
    if (!raw) return null;
    const u = JSON.parse(raw);
    return {
      id: Buffer.from(u.id, 'hex'),
      username: u.username,
      credentials: u.credentials.map((c) => ({
        id: Buffer.from(c.id, 'hex'),
        publicKey: Buffer.from(c.publicKey, 'hex'),
        counter: c.counter,
      })),
    };
  }

  async saveCredential({ username, credentialId, publicKey, counter }) {
    let user = await this.getUserByUsername(username);
    if (!user) {
      user = { id: crypto.randomBytes(16), username, credentials: [] };
    }
    user.credentials.push({ id: credentialId, publicKey, counter });
    await this.redis.set(`user:${username}`, JSON.stringify({
      id: user.id.toString('hex'),
      username: user.username,
      credentials: user.credentials.map((c) => ({
        id: c.id.toString('hex'),
        publicKey: c.publicKey.toString('hex'),
        counter: c.counter,
      })),
    }));
  }

  async updateCredentialCounter(username, credentialId, counter) {
    const user = await this.getUserByUsername(username);
    if (!user) return;
    const cred = user.credentials.find((c) => c.id.equals(credentialId));
    if (!cred) return;
    cred.counter = counter;
    await this.redis.set(`user:${username}`, JSON.stringify({
      id: user.id.toString('hex'),
      username: user.username,
      credentials: user.credentials.map((c) => ({
        id: c.id.toString('hex'),
        publicKey: c.publicKey.toString('hex'),
        counter: c.counter,
      })),
    }));
  }

  async saveChallenge(key, data) {
    const ttlMs = data.expiresAt - Date.now();
    await this.redis.set(`challenge:${key}`, JSON.stringify(data), {
      PX: Math.max(ttlMs, 1000),
    });
  }

  async consumeChallenge(key) {
    const raw = await this.redis.get(`challenge:${key}`);
    if (!raw) return null;
    await this.redis.del(`challenge:${key}`);
    const data = JSON.parse(raw);
    if (data.expiresAt < Date.now()) return null;
    return data;
  }
}
```

---

### MongoDB

```js
const { StorageAdapter } = require('webauthn-passkey');
const crypto = require('crypto');

class MongoStorage extends StorageAdapter {
  constructor(db) {
    super();
    this.users = db.collection('users');
    this.challenges = db.collection('challenges');
    this.challenges.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 });
  }

  async getUserByUsername(username) {
    return this.users.findOne({ username });
  }

  async saveCredential({ username, credentialId, publicKey, counter }) {
    await this.users.updateOne(
      { username },
      {
        $setOnInsert: { id: crypto.randomBytes(16), username },
        $push: { credentials: { id: credentialId, publicKey, counter } },
      },
      { upsert: true }
    );
  }

  async updateCredentialCounter(username, credentialId, counter) {
    await this.users.updateOne(
      { username, 'credentials.id': credentialId },
      { $set: { 'credentials.$.counter': counter } }
    );
  }

  async saveChallenge(key, data) {
    await this.challenges.insertOne({
      _id: key,
      ...data,
      expiresAt: new Date(data.expiresAt),
    });
  }

  async consumeChallenge(key) {
    const doc = await this.challenges.findOneAndDelete({ _id: key });
    if (!doc || doc.expiresAt.getTime() < Date.now()) return null;
    return { ...doc, expiresAt: doc.expiresAt.getTime() };
  }
}
```

---

### Cloudflare D1 / KV

```js
const { StorageAdapter } = require('webauthn-passkey');
const crypto = require('crypto');

class D1Storage extends StorageAdapter {
  constructor(db) {
    super();
    this.db = db;
  }

  async getUserByUsername(username) {
    const user = await this.db
      .prepare('SELECT * FROM users WHERE username = ?')
      .bind(username)
      .first();
    if (!user) return null;
    const creds = await this.db
      .prepare('SELECT * FROM credentials WHERE userId = ?')
      .bind(user.id)
      .all();
    return {
      id: new Uint8Array(user.id),
      username: user.username,
      credentials: creds.results.map((c) => ({
        id: new Uint8Array(c.id),
        publicKey: new Uint8Array(c.publicKey),
        counter: c.counter,
      })),
    };
  }

  // ... implement remaining 4 methods
}
```

---

## Frontend Integration

### Vanilla JavaScript

```html
<script src="https://unpkg.com/webauthn-passkey/dist/frontend.umd.js"></script>
<script>
  const auth = new WebAuthnPasskey.WebAuthnClient({
    endpoints: {
      registerOptions: (u) => `/api/register/options?username=${u}`,
      registerVerify: () => '/api/register/verify',
      loginOptions: (u) => `/api/login/options?username=${u}`,
      loginVerify: () => '/api/login/verify',
    },
  });

  async function register() {
    await auth.register('Liora Addo');
    alert('Registered!');
  }
</script>
```

---

### React

**`hooks/usePasskey.js`:**

```jsx
import { useMemo, useState } from 'react';
import { WebAuthnClient } from 'webauthn-passkey/frontend';

export function usePasskey() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const client = useMemo(() => new WebAuthnClient({
    endpoints: {
      registerOptions: (u) => `/api/register/options?username=${u}`,
      registerVerify: () => '/api/register/verify',
      loginOptions: (u) => `/api/login/options?username=${u}`,
      loginVerify: () => '/api/login/verify',
    },
  }), []);

  const register = async (username) => {
    setLoading(true); setError(null);
    try {
      return await client.register(username);
    } catch (e) {
      setError(e.message);
      throw e;
    } finally { setLoading(false); }
  };

  const login = async (username) => {
    setLoading(true); setError(null);
    try {
      return await client.login(username);
    } catch (e) {
      setError(e.message);
      throw e;
    } finally { setLoading(false); }
  };

  return { register, login, loading, error };
}
```

**`components/Login.jsx`:**

```jsx
import { useState } from 'react';
import { usePasskey } from '../hooks/usePasskey';

export function Login() {
  const [username, setUsername] = useState('Liora Addo');
  const { login, register, loading, error } = usePasskey();

  return (
    <div>
      <input value={username} onChange={(e) => setUsername(e.target.value)} />
      <button onClick={() => register(username)} disabled={loading}>Register</button>
      <button onClick={() => login(username)} disabled={loading}>Login</button>
      {error && <p style={{ color: 'red' }}>{error}</p>}
    </div>
  );
}
```

---

### Vue 3

```vue
<script setup>
import { ref } from 'vue';
import { WebAuthnClient } from 'webauthn-passkey/frontend';

const username = ref('Liora Addo');
const status = ref('');
const auth = new WebAuthnClient({
  endpoints: {
    registerOptions: (u) => `/api/register/options?username=${u}`,
    registerVerify: () => '/api/register/verify',
    loginOptions: (u) => `/api/login/options?username=${u}`,
    loginVerify: () => '/api/login/verify',
  },
});

async function register() {
  try {
    await auth.register(username.value);
    status.value = '✅ Registered';
  } catch (e) {
    status.value = '❌ ' + e.message;
  }
}

async function login() {
  try {
    const r = await auth.login(username.value);
    status.value = '✅ Welcome, ' + r.username;
  } catch (e) {
    status.value = '❌ ' + e.message;
  }
}
</script>

<template>
  <input v-model="username" />
  <button @click="register">Register</button>
  <button @click="login">Login</button>
  <p>{{ status }}</p>
</template>
```

---

### Svelte / SvelteKit

**`src/lib/passkey.js`:**

```js
import { WebAuthnClient } from 'webauthn-passkey/frontend';

export const auth = new WebAuthnClient({
  endpoints: {
    registerOptions: (u) => `/api/register/options?username=${u}`,
    registerVerify: () => '/api/register/verify',
    loginOptions: (u) => `/api/login/options?username=${u}`,
    loginVerify: () => '/api/login/verify',
  },
});
```

**`src/routes/login/+page.svelte`:**

```svelte
<script>
  import { auth } from '$lib/passkey';
  let username = 'Liora Addo';
  let status = '';

  async function register() {
    try {
      await auth.register(username);
      status = '✅ Registered';
    } catch (e) {
      status = '❌ ' + e.message;
    }
  }

  async function login() {
    try {
      const r = await auth.login(username);
      status = '✅ Welcome, ' + r.username;
    } catch (e) {
      status = '❌ ' + e.message;
    }
  }
</script>

<input bind:value={username} />
<button on:click={register}>Register</button>
<button on:click={login}>Login</button>
<p>{status}</p>
```

---

### Angular

**`services/passkey.service.ts`:**

```typescript
import { Injectable } from '@angular/core';
import { WebAuthnClient } from 'webauthn-passkey/frontend';

@Injectable({ providedIn: 'root' })
export class PasskeyService {
  private auth = new WebAuthnClient({
    endpoints: {
      registerOptions: (u: string) => `/api/register/options?username=${u}`,
      registerVerify: () => '/api/register/verify',
      loginOptions: (u: string) => `/api/login/options?username=${u}`,
      loginVerify: () => '/api/login/verify',
    },
  });

  register(username: string) { return this.auth.register(username); }
  login(username: string) { return this.auth.login(username); }
}
```

**`components/login.component.ts`:**

```typescript
import { Component } from '@angular/core';
import { PasskeyService } from '../services/passkey.service';

@Component({
  selector: 'app-login',
  template: `
    <input [(ngModel)]="username" />
    <button (click)="register()">Register</button>
    <button (click)="login()">Login</button>
    <p>{{ status }}</p>
  `,
})
export class LoginComponent {
  username = 'Liora Addo';
  status = '';

  constructor(private passkey: PasskeyService) {}

  async register() {
    try {
      await this.passkey.register(this.username);
      this.status = '✅ Registered';
    } catch (e: any) { this.status = '❌ ' + e.message; }
  }

  async login() {
    try {
      const r = await this.passkey.login(this.username);
      this.status = '✅ Welcome, ' + r.username;
    } catch (e: any) { this.status = '❌ ' + e.message; }
  }
}
```

---

### SolidJS

```jsx
import { createSignal } from 'solid-js';
import { WebAuthnClient } from 'webauthn-passkey/frontend';

const auth = new WebAuthnClient({
  endpoints: {
    registerOptions: (u) => `/api/register/options?username=${u}`,
    registerVerify: () => '/api/register/verify',
    loginOptions: (u) => `/api/login/options?username=${u}`,
    loginVerify: () => '/api/login/verify',
  },
});

export function Login() {
  const [username, setUsername] = createSignal('Liora Addo');
  const [status, setStatus] = createSignal('');

  const register = async () => {
    try {
      await auth.register(username());
      setStatus('✅ Registered');
    } catch (e) { setStatus('❌ ' + e.message); }
  };

  const login = async () => {
    try {
      const r = await auth.login(username());
      setStatus('✅ Welcome, ' + r.username);
    } catch (e) { setStatus('❌ ' + e.message); }
  };

  return (
    <div>
      <input value={username()} onInput={(e) => setUsername(e.currentTarget.value)} />
      <button onClick={register}>Register</button>
      <button onClick={login}>Login</button>
      <p>{status()}</p>
    </div>
  );
}
```

---

### Next.js

**`app/api/[...webauthn]/route.js`** (App Router):

```js
import { WebAuthn, MemoryStorage, NodeAdapter } from 'webauthn-passkey';

const wa = new WebAuthn({
  rpName: 'My Next App',
  rpId: 'localhost',
  origin: 'http://localhost:3000',
  storage: new MemoryStorage(),          // use Prisma/Redis in production
});

const handler = new NodeAdapter(wa, { basePath: '/api' }).handler();

export async function GET(req) {
  const res = await runHandler(req);
  return res;
}

export async function POST(req) {
  return runHandler(req);
}

async function runHandler(req) {
  // Bridge Web Request → Node-like req/res
  // Simplest: use a helper lib, or use the HonoAdapter with `hono/vercel`
}
```

> **Recommendation:** for Next.js, use `HonoAdapter` with `hono/vercel` — cleaner than bridging the Node adapter.

---

### Nuxt 3

**`server/api/[...].js`:**

```js
import { WebAuthn, MemoryStorage, NodeAdapter } from 'webauthn-passkey';

const wa = new WebAuthn({
  rpName: 'My Nuxt App',
  rpId: 'localhost',
  origin: 'http://localhost:3000',
  storage: new MemoryStorage(),
});

const handler = new NodeAdapter(wa, { basePath: '/api' }).handler();

export default defineEventHandler(async (event) => {
  return handler(event.node.req, event.node.res);
});
```

**`composables/usePasskey.js`:**

```js
import { WebAuthnClient } from 'webauthn-passkey/frontend';

export function usePasskey() {
  return new WebAuthnClient({
    endpoints: {
      registerOptions: (u) => `/api/register/options?username=${u}`,
      registerVerify: () => '/api/register/verify',
      loginOptions: (u) => `/api/login/options?username=${u}`,
      loginVerify: () => '/api/login/verify',
    },
  });
}
```

---

## Advanced Usage

### Multiple Origins (dev + prod)

```js
const wa = new WebAuthn({
  rpName: 'My App',
  rpId: 'example.com',
  origin: [
    'http://localhost:3000',
    'https://staging.example.com',
    'https://example.com',
  ],
  storage,
});
```

---

### Passkey-only mode (no username)

Passkeys support discoverable credentials — users can log in without entering a username. To support this:

```js
// 1. Registration: force residentKey: 'required'
//    (modify `generateRegistrationOptions` or subclass `WebAuthn`)
class MyWebAuthn extends WebAuthn {
  async generateRegistrationOptions(opts) {
    const out = await super.generateRegistrationOptions(opts);
    out.publicKey.authenticatorSelection.residentKey = 'required';
    out.publicKey.authenticatorSelection.userVerification = 'required';
    return out;
  }

  async generateLoginOptions({ username }) {
    if (!username) {
      // Empty allowCredentials → browser shows account picker
      const { key, challenge } = await this.challenges.issue({ username: '', type: 'login' });
      return {
        challengeKey: key,
        publicKey: { challenge, rpId: this.rpId, userVerification: 'required', allowCredentials: [] },
      };
    }
    return super.generateLoginOptions({ username });
  }
}

// 2. Login: userHandle comes back — extract it
const authData = new Core.AuthData(Core.base64url.decode(response.response.authenticatorData));
// `response.response.userHandle` carries the user.id
```

---

### Session Management

`webauthn-passkey` **does not** manage sessions — by design. Hook it into your existing session system:

```js
// Express with express-session
app.use(session({ secret: 'xxx', resave: false, saveUninitialized: false }));

const adapter = new ExpressAdapter(wa);

// Wrap loginVerify to create a session
const originalLoginVerify = adapter.loginVerify.bind(adapter);
adapter.loginVerify = async (req, res, next) => {
  const originalJson = res.json.bind(res);
  res.json = (data) => {
    if (data.verified) {
      req.session.user = { username: data.username };
    }
    return originalJson(data);
  };
  return originalLoginVerify(req, res, next);
};

app.use('/api', adapter.router(express));
```

---

### Custom Error Handling

```js
const { WebAuthnError } = require('webauthn-passkey');

app.use((err, req, res, next) => {
  if (err instanceof WebAuthnError) {
    return res.status(err.statusCode).json({
      error: err.message,
      code: err.code,
    });
  }
  next(err);
});
```

**Frontend error handling:**

```js
try {
  await auth.login('Liora Addo');
} catch (e) {
  if (e.name === 'NotAllowedError') {
    // user cancelled or timed out
    showToast('Cancelled');
  } else if (e.message.includes('User not found')) {
    showToast('No passkey registered');
  } else {
    showToast('Login failed: ' + e.message);
  }
}
```

---

### Low-level crypto access with `Core`

```js
const { Core } = require('webauthn-passkey');

// Verify a signature manually
const pubKey = Core.cose.toPublicKey(decodedCoseKey);
const ok = Core.verifySignature(
  pubKey.export({ format: 'der', type: 'spki' }),
  signatureBuffer,
  signedDataBuffer
);

// Parse an attestationObject
const { authData } = Core.parseAttestation(b64AttestationObject);
console.log(authData.credentialId);

// Decode CBOR manually
const obj = Core.cbor.decode(cborBuffer);
```

---

### Custom Storage Backend

```js
const { StorageAdapter } = require('webauthn-passkey');

class SQLiteStorage extends StorageAdapter {
  constructor(db) {
    super();
    this.db = db;
  }

  async getUserByUsername(username) {
    const user = this.db.prepare('SELECT * FROM users WHERE username = ?').get(username);
    if (!user) return null;
    const creds = this.db.prepare('SELECT * FROM credentials WHERE user_id = ?').all(user.id);
    return {
      id: user.id,
      username: user.username,
      credentials: creds.map((c) => ({
        id: c.id,
        publicKey: c.public_key,
        counter: c.counter,
      })),
    };
  }

  async saveCredential({ username, credentialId, publicKey, counter }) {
    let user = this.db.prepare('SELECT * FROM users WHERE username = ?').get(username);
    if (!user) {
      const id = require('crypto').randomBytes(16);
      this.db.prepare('INSERT INTO users (id, username) VALUES (?, ?)').run(id, username);
      user = { id };
    }
    this.db.prepare(
      'INSERT INTO credentials (id, user_id, public_key, counter) VALUES (?, ?, ?, ?)'
    ).run(credentialId, user.id, publicKey, counter);
  }

  async updateCredentialCounter(username, credentialId, counter) {
    this.db.prepare('UPDATE credentials SET counter = ? WHERE id = ?').run(counter, credentialId);
  }

  async saveChallenge(key, data) {
    this.db.prepare(
      'INSERT OR REPLACE INTO challenges (key, challenge, username, type, expires_at) VALUES (?, ?, ?, ?, ?)'
    ).run(key, data.challenge, data.username, data.type, data.expiresAt);
  }

  async consumeChallenge(key) {
    const row = this.db.prepare('SELECT * FROM challenges WHERE key = ?').get(key);
    if (!row) return null;
    this.db.prepare('DELETE FROM challenges WHERE key = ?').run(key);
    if (row.expires_at < Date.now()) return null;
    return {
      challenge: row.challenge,
      username: row.username,
      type: row.type,
      expiresAt: row.expires_at,
    };
  }
}
```

---

### Serverless / Edge Deployments

**Cloudflare Workers:**

```js
import { WebAuthn, HonoAdapter } from 'webauthn-passkey';
import { Hono } from 'hono';
import { D1Storage } from './D1Storage';

export default {
  async fetch(req, env) {
    const app = new Hono();
    const wa = new WebAuthn({
      rpName: 'My App',
      rpId: 'example.com',
      origin: 'https://example.com',
      storage: new D1Storage(env.DB),
    });
    new HonoAdapter(wa).mount(app);
    return app.fetch(req);
  },
};
```

**Vercel (Node):**

```js
// api/[...webauthn].js
const { WebAuthn, HonoAdapter } = require('webauthn-passkey');
const { handle } = require('hono/vercel');
const { Hono } = require('hono');

const app = new Hono();
const wa = new WebAuthn({ /* ... */ storage: /* Redis or Postgres */ });
new HonoAdapter(wa).mount(app);

module.exports = handle(app);
```

**AWS Lambda:**

```js
const { WebAuthn, NodeAdapter } = require('webauthn-passkey');

const wa = new WebAuthn({ /* ... */ storage });
const handler = new NodeAdapter(wa, { basePath: '/api' }).handler();

exports.handler = async (event) => {
  // bridge API Gateway event → req/res
};
```

---

## Security Considerations

✅ **What this library protects against:**

- **Replay attacks** — challenges are single-use and time-limited
- **Origin spoofing** — `clientDataJSON.origin` is strictly checked
- **Phishing** — the browser ties credentials to the RP ID
- **MITM** — signatures are verified end-to-end
- **Cloned authenticators** — counter regression is detected

⚠️ **Your responsibilities:**

1. **Serve over HTTPS in production.** WebAuthn requires a secure context. `http://localhost` is the only allowed exception.
2. **Set `rpId` correctly** — must be a registrable domain suffix of the origin (e.g., `example.com` for `https://app.example.com`).
3. **Use persistent storage.** `MemoryStorage` is for development only.
4. **Set strong challenges** — the library already uses 32 random bytes (43 base64url chars).
5. **Rate-limit auth endpoints** — even passkeys can be DoS'd by flooding `/options` endpoints.
6. **Monitor counter regressions** — log `COUNTER_REGRESSION` errors.
7. **Set reasonable `challengeTimeout`** — default 60s is good.
8. **Rotate sessions after login** — use your framework's built-in mechanism.

---

## Testing

```bash
npm test                   # unit tests
npm run test:integration   # real HTTP server tests
npm run test:all           # everything
npm run coverage           # coverage report
```

The test suite includes:

- Real P-256 cryptographic fixtures
- Full registration + login flows over HTTP
- Every adapter tested with framework-like stubs
- Every `WebAuthnError` code exercised
- Frontend client with stubbed `navigator.credentials` + `fetch`
- ~100 tests, zero external test dependencies

---

## TypeScript

Full `.d.ts` declarations ship with the package.

```ts
import {
  WebAuthn,
  MemoryStorage,
  WebAuthnError,
} from 'webauthn-passkey';

import type {
  RegistrationOptions,
  AuthenticationOptions,
  RegistrationResponse,
  AuthenticationResponse,
  StoredUser,
  StoredCredential,
} from 'webauthn-passkey';

const wa = new WebAuthn({
  rpName: 'My App',
  rpId: 'example.com',
  origin: 'https://example.com',
  storage: new MemoryStorage(),
});

const opts: RegistrationOptions = await wa.generateRegistrationOptions({
  username: 'Liora Addo',
});

try {
  const result = await wa.verifyRegistration({
    challengeKey: opts.challengeKey,
    response,
    username: 'Liora Addo',
  });
  if (result.verified) {
    console.log(result.username);
  }
} catch (err) {
  if (err instanceof WebAuthnError) {
    console.log(err.code);
  }
}
```

**Frontend:**

```ts
import { WebAuthnClient } from 'webauthn-passkey/frontend';

const client = new WebAuthnClient({
  endpoints: {
    registerOptions: (u: string) => `/api/register/options?username=${u}`,
    registerVerify: () => '/api/register/verify',
    loginOptions: (u: string) => `/api/login/options?username=${u}`,
    loginVerify: () => '/api/login/verify',
  },
});

const result: { verified: true; username: string } = await client.login('Liora Addo');
```

---

## Builds

| File | Format | Size | Use case |
|---|---|---|---|
| `src/index.js` | CJS | — | `require()` on Node |
| `dist/webauthn-passkey.cjs` | CJS bundle | ~15 KB | Bundled Node build |
| `dist/webauthn-passkey.esm.js` | ESM bundle | ~15 KB | `import` on Node |
| `dist/webauthn-passkey.umd.js` | UMD | ~15 KB | `<script>` in Node contexts |
| `dist/frontend.esm.js` | ESM | ~3 KB | Bundlers (Webpack, Vite, Rollup) |
| `dist/frontend.umd.js` | UMD | ~3 KB minified | `<script src="...">` |

All builds include TypeScript declarations.

---

## Comparison

| Feature | `webauthn-passkey` | `@simplewebauthn` | `fido2-lib` | `@passwordless-id/webauthn` |
|---|---|---|---|---|
| **Zero runtime deps** | ✅ | ❌ | ❌ | ❌ |
| **Class-based** | ✅ | ❌ | ✅ | ❌ |
| **Backend-agnostic** | ✅ | ⚠️ | ❌ | ⚠️ |
| **Frontend-agnostic** | ✅ | ✅ | ❌ | ⚠️ |
| **HTTP adapters built-in** | ✅ | ❌ | ❌ | ❌ |
| **Storage adapter pattern** | ✅ | ⚠️ | ❌ | ❌ |
| **CJS + ESM + UMD** | ✅ | ⚠️ | ❌ | ❌ |
| **Serverless-ready** | ✅ | ✅ | ⚠️ | ⚠️ |
| **Counter regression check** | ✅ | ✅ | ✅ | ⚠️ |
| **Attestation verification** | 🔜 | ✅ | ✅ | ❌ |
| **Passkey-only login** | ✅ | ✅ | ✅ | ✅ |

---

## FAQ

**Q: Is this production-ready?**

Yes, the verification logic follows the WebAuthn Level 2 spec. However, the library is new — for very large-scale apps, consider testing the full suite in your environment first.

**Q: Does it support attestation?**

Not yet — `attestation: 'none'` is used by default. `Core` exposes the primitives if you need to add it.

**Q: Can I use this with a React Native app?**

No — React Native doesn't expose `navigator.credentials`. Use the platform's native APIs instead.

**Q: Does it store private keys?**

**No.** Private keys never leave the authenticator (hardware chip, secure enclave, etc.). Only the public key is stored on the server.

**Q: What happens if a user loses their device?**

You should offer a **second factor or recovery flow** (e.g., email magic link, backup security key). `webauthn-passkey` handles the WebAuthn part — recovery is up to your app.

**Q: Can I use it with HTTPS but a subdomain origin?**

Yes — set `rpId: 'example.com'` and `origin: 'https://app.example.com'`. The RP ID must be a registrable suffix of the origin.

**Q: How do I handle multiple passkeys per user?**

The library supports it out of the box — `saveCredential` appends, and `generateLoginOptions` includes all of them in `allowCredentials`.

**Q: What about counter=0 authenticators?**

Some platforms (looking at you, iCloud Keychain) always return `signCount: 0`. The library **only enforces counter regression if both values are > 0** — so these authenticators work fine.

**Q: Is the frontend client framework-agnostic?**

Yes — it has **zero framework imports**. It uses only `fetch`, `atob`/`btoa`, and `navigator.credentials`.

**Q: How do I test locally?**

Use `http://localhost` — WebAuthn allows it without HTTPS. All examples work locally.

---

## Troubleshooting

### "SecurityError" in the browser

You're likely using `http://192.168.x.x` or `http://0.0.0.0`. Use `http://localhost` instead. Only `localhost` bypasses HTTPS.

### "NotAllowedError" — operation cancelled

The user cancelled the biometric prompt, or the browser timed out. Show a friendly message.

### "InvalidStateError" — authenticator already registered

The user already has a passkey for this RP+user combination. Either:
- Skip registration if a credential already exists, or
- Let `excludeCredentials` trigger the error so the UI can offer to register on a **different** device.

### "Challenge mismatch"

Common causes:
- Multiple tabs open with stale challenges → new tab wins
- Server restarted (if using `MemoryStorage`) → challenges are lost
- Session cookie missing (if you're not using `challengeKey` in the body)

### "Origin mismatch"

The `origin` in your config doesn't match what the browser reports.
- Check trailing slashes: `http://localhost:3000` ≠ `http://localhost:3000/`
- Check protocol: `http://` ≠ `https://`
- Check port: `:3000` must match exactly

### "RP ID hash mismatch"

`rpId` in the config doesn't match the `rp.id` sent to the browser. Common cause: using `example.com` while serving from `app.example.com` — this is **fine** as long as `rpId: 'example.com'` is used consistently.

### Passkey prompt never appears

- Chrome/Edge require user gesture (click event) — don't call from `useEffect`
- Firefox may block on `http://` even for localhost in some versions
- Safari on iOS requires Safari (not Chrome for iOS) for the passkey UI

### `counter regression` error

**This is a security feature.** It means an authenticator returned a `signCount` **lower** than the last stored value, which can indicate the authenticator was cloned. Real-world causes:
- User restored from a backup
- Counter isn't supported (shouldn't happen — see FAQ)
- Multi-authenticator confusion

Investigate carefully before dismissing.

---

## Contributing

Contributions welcome! Please:

1. Fork the repo
2. Create a feature branch (`git checkout -b feat/my-feature`)
3. Write tests for your change
4. Ensure `npm run verify` passes
5. Open a pull request

**Ideas for contributions:**

- Attestation verification (`verifyAttestation: 'direct'`)
- RSA + ES384 key support
- Prisma / Redis / Mongo / D1 storage subclasses
- i18n error messages
- WebAuthn conformance test vectors
- More framework examples (Next.js, Nuxt, Remix, Astro)

---

## License

MIT © [Addo Constant](https://github.com/addocodes)

---

<p align="center">
  <strong>Built with ❤️ for the passwordless web.</strong>
</p>

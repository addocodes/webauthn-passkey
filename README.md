# webauthn-passkey

Class-based, framework-agnostic WebAuthn/Passkey library for Node.js backends and browser frontends. Zero runtime dependencies. Full TypeScript support. CJS + ESM + UMD builds.

[![npm version](https://img.shields.io/npm/v/webauthn-passkey.svg)](https://www.npmjs.com/package/webauthn-passkey)
[![npm downloads](https://img.shields.io/npm/dm/webauthn-passkey.svg)](https://www.npmjs.com/package/webauthn-passkey)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![Node.js](https://img.shields.io/badge/node-%3E%3D18-brightgreen.svg)](https://nodejs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-ready-blue.svg)](https://www.typescriptlang.org/)
[![Zero dependencies](https://img.shields.io/badge/dependencies-0-brightgreen.svg)](package.json)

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
- [Algorithm support](#algorithm-support)
- [Architecture](#architecture)
- [API reference](#api-reference)
- [Storage backends](#storage-backends)
- [Project layout](#project-layout)
- [Security](#security)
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
| Storage adapter pattern | Yes | Partial | No |
| CJS + ESM + UMD | Yes | Partial | No |
| Full TypeScript | Yes | Yes | Yes |
| Serverless / Edge ready | Yes | Yes | Partial |
| ES256 + RS256 + ES384 + EdDSA | Yes | Yes | Yes |
| Attestation verification | Planned | Yes | Yes |

---

## Features

- Full WebAuthn Level 2/3 verification — challenges, origin, rpId, clientDataJSON, authenticatorData, signatures, counters
- Class-based design — every layer is a class you can extend
- Framework-agnostic core — `WebAuthn` never touches `req`/`res`
- 5 built-in backend adapters — Express, Fastify, Koa, Hono, raw Node
- Framework-agnostic frontend client — works with any browser framework
- Dual CJS + ESM + UMD builds — works in Node, bundlers, and `<script>` tags
- First-class TypeScript — `.d.ts` next to every JS module
- Pluggable storage — in-memory, Postgres, Redis, Mongo, D1, SQLite
- Anti-replay counter checks with sensible defaults
- Zero runtime dependencies — only `crypto`, `http`, `fs`, `path`
- ES256 + RS256 + ES384 + EdDSA — full compatibility with Windows Hello, all platform authenticators, modern Ed25519 devices, and higher-security P-384 authenticators
- Cross-device and cross-platform authentication supported
- Multi-origin support for dev + staging + prod
- Structured error codes via `WebAuthnError`
- Low-level `Core` for advanced use cases
- 130+ tests using Node's built-in test runner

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

See the full [Installation guide](https://addocodes.github.io/webauthn-passkey/installation.html) for all import variants (CJS, ESM, UMD, subpaths).

---

## Quick start

### Backend — any framework

The `WebAuthn` class is framework-agnostic. Pick an adapter for your framework, or use the base class directly.

**Express:**

```js
const express = require('express');
const { WebAuthn, MemoryStorage, ExpressAdapter } = require('webauthn-passkey');

const app = express();
app.use(express.json());

const wa = new WebAuthn({
  rpName: 'Liora Addo',
  rpId: 'localhost',
  origin: 'http://localhost:3000',
  storage: new MemoryStorage(),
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
});

fastify.register(
  (f) => new FastifyAdapter(wa).register(f),
  { prefix: '/api' }
);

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
import { useMemo, useState } from 'react';
import { WebAuthnClient } from 'webauthn-passkey/frontend';

export function usePasskey() {
  const [loading, setLoading] = useState(false);
  const client = useMemo(() => new WebAuthnClient({
    endpoints: {
      registerOptions: (u) => `/api/register/options?username=${u}`,
      registerVerify: () => '/api/register/verify',
      loginOptions: (u) => `/api/login/options?username=${u}`,
      loginVerify: () => '/api/login/verify',
    },
  }), []);

  return { client, loading, setLoading };
}
```

**Vue 3:**

```vue
<script setup>
import { ref } from 'vue';
import { WebAuthnClient } from 'webauthn-passkey/frontend';

const auth = new WebAuthnClient({
  endpoints: {
    registerOptions: (u) => `/api/register/options?username=${u}`,
    registerVerify: () => '/api/register/verify',
    loginOptions: (u) => `/api/login/options?username=${u}`,
    loginVerify: () => '/api/login/verify',
  },
});

const username = ref('liora');
async function register() {
  await auth.register(username.value, 'Liora Addo');
}
</script>
```

**Vanilla (UMD):**

```html
<script src="/vendor/webauthn-passkey/frontend.umd.js"></script>
<script>
  const auth = new WebAuthnPasskey.WebAuthnClient({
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

Each framework has its own guide on the documentation site. Here is the summary.

### Express

The most popular Node framework. One-line router integration.

```js
const express = require('express');
const { WebAuthn, MemoryStorage, ExpressAdapter } = require('webauthn-passkey');

const app = express();
app.use(express.json());

const wa = new WebAuthn({
  rpName: 'Liora Addo',
  rpId: 'localhost',
  origin: 'http://localhost:3000',
  storage: new MemoryStorage(),
});

app.use('/api', new ExpressAdapter(wa).router(express));
```

Routes mounted: `GET /register/options`, `POST /register/verify`, `GET /login/options`, `POST /login/verify`.

Full guide: [https://addocodes.github.io/webauthn-passkey/backend/express.html](https://addocodes.github.io/webauthn-passkey/backend/express.html)

### Fastify

High-performance framework. Plugin-based mounting.

```js
fastify.register(
  (f) => new FastifyAdapter(wa).register(f),
  { prefix: '/api' }
);
```

Full guide: [https://addocodes.github.io/webauthn-passkey/backend/fastify.html](https://addocodes.github.io/webauthn-passkey/backend/fastify.html)

### Koa

Modern middleware stack from the Express team.

```js
const router = new Router();
new KoaAdapter(wa).mount(router, '/api');
app.use(router.routes()).use(router.allowedMethods());
```

Full guide: [https://addocodes.github.io/webauthn-passkey/backend/koa.html](https://addocodes.github.io/webauthn-passkey/backend/koa.html)

### Hono

Ultrafast, edge-ready. Runs on Node, Deno, Bun, Workers.

```js
const app = new Hono();
new HonoAdapter(wa).mount(app, '/api');
serve({ fetch: app.fetch, port: 3000 });
```

Full guide: [https://addocodes.github.io/webauthn-passkey/backend/hono.html](https://addocodes.github.io/webauthn-passkey/backend/hono.html)

### Raw Node http

No framework at all. Perfect for serverless or microservices.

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

Route handlers + Hono adapter. Works on Node and Edge runtimes.

```js
// app/api/webauthn/[...slug]/route.js
import { Hono } from 'hono';
import { handle } from 'hono/vercel';
import { WebAuthn, HonoAdapter } from 'webauthn-passkey';

const app = new Hono();
const wa = new WebAuthn({ /* ... */ });
new HonoAdapter(wa).mount(app, '/api/webauthn');

export const GET = handle(app);
export const POST = handle(app);
```

Full guide: [https://addocodes.github.io/webauthn-passkey/backend/nextjs.html](https://addocodes.github.io/webauthn-passkey/backend/nextjs.html)

### Nuxt 3

Nitro server routes + Node adapter. File-based routing.

```js
// server/api/webauthn/[...].js
import { WebAuthn, NodeAdapter } from 'webauthn-passkey';

const handler = new NodeAdapter(wa, { basePath: '/api/webauthn' }).handler();

export default defineEventHandler((event) =>
  handler(event.node.req, event.node.res)
);
```

Full guide: [https://addocodes.github.io/webauthn-passkey/backend/nuxt.html](https://addocodes.github.io/webauthn-passkey/backend/nuxt.html)

### Cloudflare Workers

Edge runtime with D1 or KV storage. Global low-latency auth.

```js
export default {
  async fetch(req, env) {
    const app = new Hono();
    const wa = new WebAuthn({
      rpName: 'Liora Addo',
      rpId: 'example.com',
      origin: 'https://example.com',
      storage: new D1Storage(env.DB),
    });
    new HonoAdapter(wa).mount(app, '/api');
    return app.fetch(req);
  },
};
```

Full guide: [https://addocodes.github.io/webauthn-passkey/backend/cloudflare-workers.html](https://addocodes.github.io/webauthn-passkey/backend/cloudflare-workers.html)

### AWS Lambda

Serverless functions with API Gateway or Function URLs.

```js
const { Hono } = require('hono');
const { handle } = require('hono/aws-lambda');
const { WebAuthn, HonoAdapter } = require('webauthn-passkey');

const app = new Hono();
new HonoAdapter(wa).mount(app, '/api');
exports.handler = handle(app);
```

Full guide: [https://addocodes.github.io/webauthn-passkey/backend/aws-lambda.html](https://addocodes.github.io/webauthn-passkey/backend/aws-lambda.html)

### Deno

Native TypeScript, secure by default. Works via `npm:` imports.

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

All-in-one JS runtime. Drop-in Node compatibility.

```js
import { Hono } from 'hono';
import { WebAuthn, MemoryStorage, HonoAdapter } from 'webauthn-passkey';

const app = new Hono();
const wa = new WebAuthn({ /* ... */ });
new HonoAdapter(wa).mount(app, '/api');

export default {
  port: 3000,
  fetch: app.fetch,
};
```

Full guide: [https://addocodes.github.io/webauthn-passkey/backend/bun.html](https://addocodes.github.io/webauthn-passkey/backend/bun.html)

---

## Frontend integrations

`WebAuthnClient` has zero framework imports. It uses only `fetch`, `atob`/`btoa`, and `navigator.credentials`.

### Vanilla JS (no bundler)

Load the UMD build from your own server (served from `node_modules`):

```html
<!-- public/index.html -->
<script src="/vendor/webauthn-passkey/frontend.umd.js"></script>
<script src="app.js"></script>
```

```js
// public/app.js
const auth = new WebAuthnPasskey.WebAuthnClient({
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

Use ESM imports:

```js
import { WebAuthnClient } from 'webauthn-passkey/frontend';
import './style.css';

const auth = new WebAuthnClient({
  endpoints: { /* ... */ },
});

await auth.register('liora', 'Liora Addo');
```

Vite config to proxy `/api` during dev:

```js
// vite.config.js
import { defineConfig } from 'vite';

export default defineConfig({
  server: {
    proxy: {
      '/api': 'http://localhost:5000',
    },
  },
});
```

Full guide: [https://addocodes.github.io/webauthn-passkey/frontend/bundler.html](https://addocodes.github.io/webauthn-passkey/frontend/bundler.html)

### React

Idiomatic hook pattern with `useMemo` and `useCallback`:

```jsx
import { useMemo, useState, useCallback } from 'react';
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

  const register = useCallback(async (username, displayName = 'Liora Addo') => {
    setLoading(true);
    setError(null);
    try {
      return await client.register(username, displayName);
    } catch (e) {
      setError(e.message);
      throw e;
    } finally {
      setLoading(false);
    }
  }, [client]);

  return { register, loading, error };
}
```

Full guide: [https://addocodes.github.io/webauthn-passkey/frontend/react.html](https://addocodes.github.io/webauthn-passkey/frontend/react.html)

### Vue 3

Composition API with `<script setup>`:

```vue
<script setup>
import { ref } from 'vue';
import { WebAuthnClient } from 'webauthn-passkey/frontend';

const auth = new WebAuthnClient({
  endpoints: { /* ... */ },
});

const username = ref('liora');
const status = ref('');

async function register() {
  try {
    await auth.register(username.value, 'Liora Addo');
    status.value = `Passkey created for "${username.value}".`;
  } catch (e) {
    status.value = e.name === 'NotAllowedError'
      ? 'Cancelled.'
      : `Failed: ${e.message}`;
  }
}
</script>
```

Full guide: [https://addocodes.github.io/webauthn-passkey/frontend/vue.html](https://addocodes.github.io/webauthn-passkey/frontend/vue.html)

### Svelte / SvelteKit

Reactive stores pattern:

```js
// src/lib/passkey.js
import { WebAuthnClient } from 'webauthn-passkey/frontend';

const client = new WebAuthnClient({
  endpoints: { /* ... */ },
});

export const auth = {
  login: (username) => client.login(username),
  register: (username, displayName = 'Liora Addo') =>
    client.register(username, displayName),
};
```

```svelte
<!-- src/routes/login/+page.svelte -->
<script>
  import { auth } from '$lib/passkey';
  let username = 'liora';
  let status = '';

  async function handleLogin() {
    try {
      await auth.login(username);
      status = 'Welcome back, Liora Addo!';
    } catch (e) {
      status = e.name === 'NotAllowedError'
        ? 'Cancelled.'
        : `Failed: ${e.message}`;
    }
  }
</script>
```

Full guide: [https://addocodes.github.io/webauthn-passkey/frontend/svelte.html](https://addocodes.github.io/webauthn-passkey/frontend/svelte.html)

### Angular

Injectable service with signals:

```typescript
import { Injectable, signal } from '@angular/core';
import { WebAuthnClient } from 'webauthn-passkey/frontend';

@Injectable({ providedIn: 'root' })
export class PasskeyService {
  private client = new WebAuthnClient({
    endpoints: { /* ... */ },
  });

  loading = signal(false);
  error = signal<string | null>(null);

  async register(username: string, displayName = 'Liora Addo') {
    this.loading.set(true);
    try {
      return await this.client.register(username, displayName);
    } finally {
      this.loading.set(false);
    }
  }

  async login(username: string) {
    this.loading.set(true);
    try {
      return await this.client.login(username);
    } finally {
      this.loading.set(false);
    }
  }
}
```

Full guide: [https://addocodes.github.io/webauthn-passkey/frontend/angular.html](https://addocodes.github.io/webauthn-passkey/frontend/angular.html)

### SolidJS

Fine-grained reactivity with `createSignal`:

```jsx
import { createSignal } from 'solid-js';
import { WebAuthnClient } from 'webauthn-passkey/frontend';

const client = new WebAuthnClient({
  endpoints: { /* ... */ },
});

export function usePasskey() {
  const [loading, setLoading] = createSignal(false);

  async function register(username, displayName = 'Liora Addo') {
    setLoading(true);
    try {
      return await client.register(username, displayName);
    } finally {
      setLoading(false);
    }
  }

  return { register, loading };
}
```

Full guide: [https://addocodes.github.io/webauthn-passkey/frontend/solid.html](https://addocodes.github.io/webauthn-passkey/frontend/solid.html)

### Preact

Same as React, import from `preact/hooks`:

```jsx
import { useMemo } from 'preact/hooks';
import { WebAuthnClient } from 'webauthn-passkey/frontend';

const client = new WebAuthnClient({
  endpoints: { /* ... */ },
});
```

Full guide: [https://addocodes.github.io/webauthn-passkey/frontend/preact.html](https://addocodes.github.io/webauthn-passkey/frontend/preact.html)

### Qwik

Resumable framework. Use `onClick$` or `useVisibleTask$`:

```jsx
import { component$, useSignal, $ } from '@builder.io/qwik';
import { WebAuthnClient } from 'webauthn-passkey/frontend';

export const Login = component$(() => {
  const username = useSignal('liora');
  const client = new WebAuthnClient({
    endpoints: { /* ... */ },
  });

  const handleLogin = $(async () => {
    await client.login(username.value);
  });

  return <button onClick$={handleLogin}>Sign In</button>;
});
```

Full guide: [https://addocodes.github.io/webauthn-passkey/frontend/qwik.html](https://addocodes.github.io/webauthn-passkey/frontend/qwik.html)

### Astro

Islands architecture. Works with any UI framework inside:

```html
<!-- src/components/Login.astro -->
<div class="login-card">
  <input id="username" type="text" value="liora" />
  <button id="login-btn">Sign In</button>
</div>

<script>
  import { WebAuthnClient } from 'webauthn-passkey/frontend';

  const client = new WebAuthnClient({
    endpoints: { /* ... */ },
  });

  document.getElementById('login-btn').addEventListener('click', async () => {
    const username = document.getElementById('username').value;
    await client.login(username);
  });
</script>
```

Full guide: [https://addocodes.github.io/webauthn-passkey/frontend/astro.html](https://addocodes.github.io/webauthn-passkey/frontend/astro.html)

### Next.js

Client components with `'use client'`:

```jsx
// app/components/LoginButton.jsx
'use client';

import { useState } from 'react';
import { WebAuthnClient } from 'webauthn-passkey/frontend';

export default function LoginButton() {
  const [username, setUsername] = useState('liora');
  const [client] = useState(() => new WebAuthnClient({
    endpoints: { /* ... */ },
  }));

  async function handleLogin() {
    await client.login(username);
  }

  return (
    <div>
      <input value={username} onChange={(e) => setUsername(e.target.value)} />
      <button onClick={handleLogin}>Sign In</button>
    </div>
  );
}
```

Full guide: [https://addocodes.github.io/webauthn-passkey/frontend/nextjs.html](https://addocodes.github.io/webauthn-passkey/frontend/nextjs.html)

### Nuxt 3

Auto-imported composables:

```js
// composables/usePasskey.js
import { WebAuthnClient } from 'webauthn-passkey/frontend';

const client = new WebAuthnClient({
  endpoints: { /* ... */ },
});

export function usePasskey() {
  const loading = ref(false);

  async function register(username, displayName = 'Liora Addo') {
    loading.value = true;
    try {
      return await client.register(username, displayName);
    } finally {
      loading.value = false;
    }
  }

  return { register, loading };
}
```

Full guide: [https://addocodes.github.io/webauthn-passkey/frontend/nuxt.html](https://addocodes.github.io/webauthn-passkey/frontend/nuxt.html)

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

The browser and authenticator pick the first algorithm they both support, which maximises compatibility across all platforms. There is no configuration needed — you get the full matrix automatically.

**How the algorithm gets chosen**

The browser negotiates: it walks your `pubKeyCredParams` list in order, then asks the authenticator which algorithms it supports. The authenticator picks the most preferred algorithm it can handle. For example:

- A modern YubiKey supports ES256 and EdDSA -> picks ES256 (first in our list)
- A Windows Hello TPM that only supports RS256 -> picks RS256
- A security key that only supports ES256 -> picks ES256

No library configuration changes required — the same code path handles all four algorithms transparently on both registration and login.

**How signature verification works**

`Core.verifySignature()` auto-detects the algorithm from the stored public key, then uses the correct hash function and signature encoding:

| Key type | Hash | Signature encoding | WebAuthn algorithm |
|---|---|---|---|
| EC P-256 | SHA-256 | DER (ECDSA) | ES256 |
| EC P-384 | SHA-384 | DER (ECDSA) | ES384 |
| RSA | SHA-256 | PKCS#1 v1.5 | RS256 |
| Ed25519 | none | raw | EdDSA |

No configuration needed — the correct verification path is chosen automatically.

---

## Architecture

```
+----------------------------------------------------------+
|  Frontend (browser)                                      |
|    WebAuthnClient (instance)                             |
|      - Base64Url (static)                                |
+------------------+---------------------------------------+
                   | HTTP JSON  { challengeKey, response, username }
+------------------v---------------------------------------+
|  Adapter (abstract)                                      |
|    ExpressAdapter - FastifyAdapter - KoaAdapter          |
|    HonoAdapter - NodeAdapter                             |
|      - translate req/res <-> plain objects               |
+------------------+---------------------------------------+
                   |
+------------------v---------------------------------------+
|  WebAuthn (instance) — orchestrator                      |
|    ChallengeManager (instance)                           |
|    StorageAdapter (abstract) -> MemoryStorage, etc.      |
|                                                          |
|    Uses:                                                 |
|      Core (static facade)                                |
|        - base64url - cbor - cose - AuthData              |
|        - randomChallenge - sha256 - sha384               |
|        - verifySignature (ES256/ES384/RS256/EdDSA)       |
|        - verifyClientData - parseAttestation             |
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
  rpName: 'Liora Addo',                // Human-readable RP name
  rpId: 'example.com',                 // Registrable domain (no port, no protocol)
  origin: 'https://example.com',       // Exact origin or array
  storage: new MemoryStorage(),        // Storage adapter
  challengeTimeout: 60000,             // Optional, default 60s
});
```

Methods:

- `wa.generateRegistrationOptions({ username, displayName, userId })` — returns `{ challengeKey, publicKey }`
- `wa.verifyRegistration({ challengeKey, response, username })` — returns `{ verified: true, username }`
- `wa.generateLoginOptions({ username })` — returns `{ challengeKey, publicKey }`
- `wa.verifyLogin({ challengeKey, response, username })` — returns `{ verified: true, username }`

Full backend API reference: [https://addocodes.github.io/webauthn-passkey/reference/backend-api.html](https://addocodes.github.io/webauthn-passkey/reference/backend-api.html)

### `WebAuthnClient` (frontend)

```js
import { WebAuthnClient } from 'webauthn-passkey/frontend';

const auth = new WebAuthnClient({
  endpoints: {
    registerOptions: (u) => `/api/register/options?username=${u}`,
    registerVerify: () => '/api/register/verify',
    loginOptions: (u) => `/api/login/options?username=${u}`,
    loginVerify: () => '/api/login/verify',
  },
  transport: undefined,   // optional custom fetch wrapper
});
```

Methods:

- `auth.register(username, displayName?)` — returns `Promise<{ verified: true, username }>`
- `auth.login(username)` — returns `Promise<{ verified: true, username }>`

Static helpers:

- `WebAuthnClient.prepareRegistration(pk)` — base64url to ArrayBuffer
- `WebAuthnClient.prepareLogin(pk)`
- `WebAuthnClient.serializeRegistration(cred)` — ArrayBuffer to base64url
- `WebAuthnClient.serializeLogin(cred)`

Full frontend API reference: [https://addocodes.github.io/webauthn-passkey/reference/frontend-api.html](https://addocodes.github.io/webauthn-passkey/reference/frontend-api.html)

### `Core` (static facade)

Low-level access to every primitive:

```js
const { Core } = require('webauthn-passkey');

// Base64url
Core.base64url.encode(buf);          // -> string
Core.base64url.decode(str);          // -> Buffer

// CBOR
Core.cbor.decode(buf);               // -> plain object

// COSE -> Node KeyObject (all four algorithms)
Core.cose.toPublicKey(coseKey);
// ES256 -> EC P-256 KeyObject
// ES384 -> EC P-384 KeyObject
// RS256 -> RSA KeyObject
// EdDSA -> Ed25519 KeyObject

// Algorithm detection
Core.cose.algorithmFromKey(coseKey);
// -> { alg: -7, name: 'ES256', hash: 'sha256', type: 'ec', ... }

// AuthData parser
const ad = new Core.AuthData(buf);
ad.verifyRpId('example.com');        // -> boolean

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

Abstract base class. Implement 6 async methods:

```js
class MyStorage extends StorageAdapter {
  async getUserByUsername(username)      { /* -> user | null */ }
  async saveUser({ id, username })       { /* -> user */ }
  async saveCredential(payload)          { /* persist */ }
  async updateCredentialCounter(u, id, n) { /* update */ }
  async saveChallenge(key, data)         { /* persist */ }
  async consumeChallenge(key)            { /* -> data | null */ }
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
    console.log(err.statusCode);  // 400, 404
  }
}
```

Available codes:

| Code | HTTP | Meaning |
|---|---|---|
| `CHALLENGE_MISMATCH` | 400 | clientDataJSON challenge doesn't match |
| `CHALLENGE_EXPIRED` | 400 | challenge missing or timed out |
| `ORIGIN_MISMATCH` | 400 | clientDataJSON origin not in allowed list |
| `RPID_MISMATCH` | 400 | authenticatorData rpIdHash doesn't match |
| `INVALID_SIGNATURE` | 400 | signature verification failed (ES256/ES384/RS256/EdDSA) |
| `UNKNOWN_CREDENTIAL` | 400 | credential ID not found for user |
| `USER_NOT_FOUND` | 404 | user has no registered passkeys |
| `COUNTER_REGRESSION` | 400 | signCount decreased — likely cloned authenticator |
| `MALFORMED` | 400 | generic parse error |
| `UNSUPPORTED_ALGORITHM` | 400 | public key algorithm not supported |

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

```js
// PrismaStorage.js
const { StorageAdapter } = require('webauthn-passkey');
const { PrismaClient } = require('@prisma/client');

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

  async saveUser({ id, username }) {
    return this.prisma.user.create({ data: { id, username } });
  }

  async saveCredential({ username, credentialId, publicKey, counter }) {
    const user = await this.prisma.user.findUnique({ where: { username } });
    await this.prisma.credential.create({
      data: { id: credentialId, userId: user.id, publicKey, counter },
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
```

Usage:

```js
const wa = new WebAuthn({
  rpName: 'Liora Addo',
  rpId: 'example.com',
  origin: 'https://example.com',
  storage: new PrismaStorage(),
});
```

### Redis

Full Redis storage example: [https://addocodes.github.io/webauthn-passkey/reference/storage.html#redis](https://addocodes.github.io/webauthn-passkey/reference/storage.html#redis)

### MongoDB

Full MongoDB storage example: [https://addocodes.github.io/webauthn-passkey/reference/storage.html#mongo](https://addocodes.github.io/webauthn-passkey/reference/storage.html#mongo)

### SQLite

Full SQLite storage example: [https://addocodes.github.io/webauthn-passkey/reference/storage.html#sqlite](https://addocodes.github.io/webauthn-passkey/reference/storage.html#sqlite)

### Cloudflare D1

Full D1 storage example: [https://addocodes.github.io/webauthn-passkey/reference/storage.html#d1](https://addocodes.github.io/webauthn-passkey/reference/storage.html#d1)

### Custom adapter

Any class extending `StorageAdapter` with the 6 methods works. See the [full storage guide](https://addocodes.github.io/webauthn-passkey/reference/storage.html) for a complete example.

---

## Project layout

Canonical layout for two variants — with and without a bundler — that share the same backend.

### No bundler (vanilla)

```
passkey-demo/
├── node_modules/
├── public/
│   ├── app.js                 # frontend logic
│   ├── index.html             # UI
│   └── style.css              # styles
├── package.json
├── package-lock.json
└── server.js                  # express + webauthn-passkey
```

### With a bundler (Vite/Webpack)

```
passkey-demo/
├── src/
│   ├── main.js                # imports WebAuthnClient
│   ├── index.html             # entry HTML
│   └── style.css
├── dist/                      # build output
├── node_modules/
├── package.json
├── package-lock.json
├── server.js
└── vite.config.js
```

Full project layout guide: [https://addocodes.github.io/webauthn-passkey/project-layout.html](https://addocodes.github.io/webauthn-passkey/project-layout.html)

---

## Security

### What this library protects against

| Threat | How it's stopped |
|---|---|
| Replay attacks | Challenges are 32 random bytes, single-use, time-limited |
| Phishing | Browser binds credentials to the origin; server verifies origin |
| MITM | Signatures cover `authData + sha256(clientDataJSON)` |
| Origin spoofing | `clientDataJSON.origin` is strictly checked |
| rpId mismatch | `rpIdHash` checked against `sha256(rpId)` |
| Cloned authenticators | Counter regression detection (when counters are non-zero) |
| Server breach -> password dump | Only public keys are stored; no secrets to steal |

### Production checklist

Transport:

- Serve over HTTPS with valid certificate
- HSTS: `Strict-Transport-Security: max-age=31536000; includeSubDomains`
- Secure cookies: `Secure; HttpOnly; SameSite=Lax`

Configuration:

- `rpId` is the registrable domain (e.g. `example.com`)
- `origin` is an exact match (no trailing slash)
- Use an array for dev + prod
- `challengeTimeout` is 60s–120s

Storage:

- Use persistent storage (not `MemoryStorage`)
- Store credential IDs and public keys as binary
- Set TTL on challenges
- Use transactions for challenge consumption

Sessions:

- Rotate session ID after successful login
- Reasonable session lifetime (1h–24h)
- `SameSite=Lax` or `Strict` cookies

Rate limiting:

- Rate-limit all auth endpoints
- Aggressive limits on `/login/verify`

Monitoring:

- Log all `COUNTER_REGRESSION` events
- Log origin/rpId mismatches
- Alert on spikes in login failures

Full security guide: [https://addocodes.github.io/webauthn-passkey/guides/security.html](https://addocodes.github.io/webauthn-passkey/guides/security.html)

---

## Testing

### Running the library's tests

```bash
npm test                    # unit tests
npm run test:integration    # real HTTP E2E
npm run test:all            # everything
npm run coverage            # coverage report
```

### Virtual authenticator (Playwright)

Chrome and Edge expose a virtual authenticator via the DevTools Protocol:

```js
const { chromium } = require('playwright');

const browser = await chromium.launch();
const page = await browser.newPage();
const client = await page.context().newCDPSession(page);

await client.send('WebAuthn.enable');
const { authenticatorId } = await client.send('WebAuthn.addVirtualAuthenticator', {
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
await page.click('#register-btn');
await page.click('#login-btn');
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
  rpName: 'Liora Addo',
  rpId: 'example.com',
  origin: 'https://example.com',
  storage: new MemoryStorage(),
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

Full TypeScript guide: [https://addocodes.github.io/webauthn-passkey/guides/typescript.html](https://addocodes.github.io/webauthn-passkey/guides/typescript.html)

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

Unpacked size: ~40 KB. Gzipped: ~9 KB.

All builds include TypeScript declarations.

---

## Comparison

| Feature | `webauthn-passkey` | `@simplewebauthn` | `fido2-lib` | `@passwordless-id/webauthn` |
|---|---|---|---|---|
| Zero runtime deps | Yes | No | No | No |
| Class-based | Yes | No | Yes | No |
| Backend-agnostic | Yes | Partial | No | Partial |
| Frontend-agnostic | Yes | Yes | No | Partial |
| HTTP adapters built-in | Yes | No | No | No |
| Storage adapter pattern | Yes | Partial | No | No |
| CJS + ESM + UMD | Yes | Partial | No | No |
| Serverless-ready | Yes | Yes | Partial | Partial |
| Counter regression check | Yes | Yes | Yes | Partial |
| ES256 + RS256 + ES384 + EdDSA | Yes | Yes | Yes | Yes |
| Attestation verification | Planned | Yes | Yes | No |
| Passkey-only login | Yes | Yes | Yes | Yes |

---

## FAQ

**Is this production-ready?**

Yes — verification follows the WebAuthn Level 2 spec. As with any auth library, test in your own environment and follow the [security checklist](https://addocodes.github.io/webauthn-passkey/guides/security.html).

**What Node.js versions are supported?**

Node 18, 20, 22, and 24.

**Does it work in Deno or Bun?**

Yes. Deno uses `npm:` imports. Bun is drop-in compatible.

**Does it work in browsers?**

Only the `WebAuthnClient` from `webauthn-passkey/frontend`. The verification logic is server-side only.

**Can I use this with React Native?**

No — React Native doesn't expose `navigator.credentials`.

**Where are private keys stored?**

Never on your server. The hardware chip generates a key pair. The private key stays in the secure enclave; only the public key is sent.

**What algorithms are supported?**

All four WebAuthn algorithm families are supported end-to-end — advertisement in `pubKeyCredParams`, COSE key parsing, `KeyObject` conversion, and signature verification:

| Algorithm | COSE alg | Status | Used by |
|---|---|---|---|
| ES256 (P-256 ECDSA + SHA-256) | `-7` | Supported (default) | Nearly all authenticators |
| RS256 (RSA PKCS#1 v1.5 + SHA-256) | `-257` | Supported | Windows Hello fallback, some TPM 2.0 chips |
| ES384 (P-384 ECDSA + SHA-384) | `-35` | Supported | Higher-security authenticators |
| EdDSA (Ed25519) | `-8` | Supported | Modern authenticators, fast verification |

All four algorithms are advertised in `pubKeyCredParams` during registration. The browser and authenticator pick the first algorithm they both support, which maximises compatibility across all platforms. There is no configuration needed — you get the full matrix automatically.

**How does the algorithm get chosen?**

The browser negotiates: it walks your `pubKeyCredParams` list in order, then asks the authenticator which algorithms it supports. The authenticator picks the most preferred algorithm it can handle. For example:

- A modern YubiKey supports ES256 and EdDSA -> picks ES256 (first in our list)
- A Windows Hello TPM that only supports RS256 -> picks RS256
- A security key that only supports ES256 -> picks ES256

No library configuration changes required — the same code path handles all four algorithms transparently on both registration and login.

**Can my server be breached?**

Yes — but the blast radius is far smaller than a password breach. An attacker would steal public keys (useless) and credential IDs (useless without the private keys on the user's device).

**What happens if a user loses their device?**

Passkeys are synced to the cloud (iCloud Keychain, Google Password Manager) on most modern platforms — a new device usually finds them automatically. For users without sync enabled, provide account recovery (email magic link, backup key).

**Can a user register multiple passkeys?**

Yes. `saveCredential()` appends. `generateLoginOptions()` lists all of them in `allowCredentials`.

**Can usernames have spaces?**

Yes. WebAuthn accepts any UTF-8 string. For production, use a stable unique ID (email/UUID) as `username` and pass the full name as `displayName`. Example: `username: 'liora'`, `displayName: 'Liora Addo'`.

**Can I use passkeys as a second factor alongside passwords?**

Yes. Run your password flow first, then require a passkey assertion.

**Does it work on mobile?**

Yes. iOS and Android show native biometric prompts. Cross-device authentication (scan QR with phone) works out of the box.

**How do I handle sessions?**

The library deliberately doesn't manage sessions. After `verifyLogin()` succeeds, create a session using your existing framework.

Full FAQ: [https://addocodes.github.io/webauthn-passkey/faq.html](https://addocodes.github.io/webauthn-passkey/faq.html)

---

## Troubleshooting

### Common errors

| Error | Cause | Fix |
|---|---|---|
| `SecurityError` | Not on HTTPS/localhost | Use `https://` or `http://localhost` |
| `NotAllowedError` | User cancelled | Trigger from a click event, not on load |
| `InvalidStateError` | Already registered | Show "try login instead" |
| `ORIGIN_MISMATCH` | Config mismatch | Copy URL from browser bar into `origin` |
| `CHALLENGE_MISMATCH` | Multiple tabs / restart | Use persistent storage; disable parallel flows |
| `RPID_MISMATCH` | `rpId` not a suffix of origin | Ensure `rpId` is the registrable domain |
| `COUNTER_REGRESSION` | Cloned authenticator? | Log and investigate — never auto-dismiss |
| `UNSUPPORTED_ALGORITHM` | Stored key uses an unsupported algorithm | Log the key type; report to maintainers |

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

- Attestation verification (`verifyAttestation: 'direct'`)
- Official storage subclasses (Prisma, Redis, Mongo, D1)
- i18n error messages
- WebAuthn conformance test vectors
- More framework examples (Remix, Fresh, Hapi)

---

## Links

- Documentation: [https://addocodes.github.io/webauthn-passkey/](https://addocodes.github.io/webauthn-passkey/)
- GitHub: [https://github.com/addocodes/webauthn-passkey](https://github.com/addocodes/webauthn-passkey)
- Issues: [https://github.com/addocodes/webauthn-passkey/issues](https://github.com/addocodes/webauthn-passkey/issues)
- npm: [https://www.npmjs.com/package/webauthn-passkey](https://www.npmjs.com/package/webauthn-passkey)

---

## License

MIT (c) [Constant Addo](https://github.com/addocodes)

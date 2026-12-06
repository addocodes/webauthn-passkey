const { Hono } = require('hono');
const { serve } = require('@hono/node-server');
const { serveStatic } = require('@hono/node-server/serve-static');
const {
  WebAuthn, MemoryStorage, HonoAdapter,
} = require('webauthn-passkey');

const app = new Hono();

const wa = new WebAuthn({
  rpName: 'webauthn-passkey demo',
  rpId: 'localhost',
  origin: 'http://localhost:3000',
  storage: new MemoryStorage(),
});

new HonoAdapter(wa).mount(app);
app.use('/*', serveStatic({ root: './examples/vanilla' }));

serve({ fetch: app.fetch, port: 3000 });
console.log('Hono demo → http://localhost:3000');

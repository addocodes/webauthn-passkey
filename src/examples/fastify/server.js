const fastify = require('fastify')({ logger: true });
const path = require('path');
const {
  WebAuthn, MemoryStorage, FastifyAdapter,
} = require('webauthn-passkey');

const wa = new WebAuthn({
  rpName: 'webauthn-passkey demo',
  rpId: 'localhost',
  origin: 'http://localhost:3000',
  storage: new MemoryStorage(),
});

fastify.register(require('@fastify/static'), {
  root: path.join(__dirname, '../vanilla'),
});

fastify.register((f) => new FastifyAdapter(wa).register(f), { prefix: '/api' });

fastify.listen({ port: 3000 }, () => console.log('Fastify demo → http://localhost:3000'));

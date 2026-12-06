const Koa = require('koa');
const Router = require('@koa/router');
const bodyParser = require('koa-bodyparser');
const serve = require('koa-static');
const path = require('path');
const {
  WebAuthn, MemoryStorage, KoaAdapter,
} = require('webauthn-passkey');

const app = new Koa();
app.use(bodyParser());
app.use(serve(path.join(__dirname, '../vanilla')));

const router = new Router();
const wa = new WebAuthn({
  rpName: 'webauthn-passkey demo',
  rpId: 'localhost',
  origin: 'http://localhost:3000',
  storage: new MemoryStorage(),
});

new KoaAdapter(wa).mount(router);
app.use(router.routes());
app.use(router.allowedMethods());

app.listen(3000, () => console.log('Koa demo → http://localhost:3000'));

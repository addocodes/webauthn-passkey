const express = require('express');
const path = require('path');
const {
  WebAuthn, MemoryStorage, ExpressAdapter, WebAuthnError,
} = require('webauthn-passkey');

const app = express();
app.use(express.json());
app.use(express.static(path.join(__dirname, '../vanilla')));

const wa = new WebAuthn({
  rpName: 'webauthn-passkey demo',
  rpId: 'localhost',
  origin: 'http://localhost:3000',
  storage: new MemoryStorage(),
});

app.use('/api', new ExpressAdapter(wa).router(express));

app.use((err, req, res, next) => {
  if (err instanceof WebAuthnError) {
    return res.status(err.statusCode).json({ error: err.message, code: err.code });
  }
  res.status(500).json({ error: err.message });
});

app.listen(3000, () => console.log('Express demo → http://localhost:3000'));

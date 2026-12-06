const http = require('http');
const fs = require('fs');
const path = require('path');
const {
  WebAuthn, MemoryStorage, NodeAdapter,
} = require('webauthn-passkey');

const wa = new WebAuthn({
  rpName: 'webauthn-passkey demo',
  rpId: 'localhost',
  origin: 'http://localhost:3000',
  storage: new MemoryStorage(),
});

const apiHandler = new NodeAdapter(wa).handler();

http.createServer(async (req, res) => {
  if (req.url.startsWith('/api')) {
    const handled = await apiHandler(req, res);
    if (handled !== false) return;
  }
  if (req.url === '/' || req.url === '/index.html') {
    res.writeHead(200, { 'Content-Type': 'text/html' });
    return res.end(fs.readFileSync(path.join(__dirname, '../vanilla/index.html')));
  }
  res.writeHead(404);
  res.end('Not found');
}).listen(3000, () => console.log('Node demo → http://localhost:3000'));

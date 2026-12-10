const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const express = require('express');
const http = require('http');
const path = require('path');
const {
  WebAuthn,
  MemoryStorage,
  ExpressAdapter,
} = require('../../src/index');

let browser;
let server;
let port;

async function startServer() {
  const wa = new WebAuthn({
    rpName: 'Liora Addo',
    rpId: 'localhost',
    origin: null, // set after listening
    storage: new MemoryStorage(),
  });

  const app = express();
  app.use(express.json());
  app.use('/api', new ExpressAdapter(wa).router(express));
  app.use('/vendor/webauthn-passkey', express.static(
    path.join(__dirname, '../../dist')
  ));
  app.use(express.static(path.join(__dirname, 'fixtures')));


  server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, resolve));
  port = server.address().port;
  wa.origins = [`http://localhost:${port}`];
}

before(async () => {
  await startServer();
  browser = await chromium.launch();
});

after(async () => {
  if (browser) await browser.close();
  if (server) server.close();
});

async function setupVirtualAuthenticator(page) {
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
  return { client, authenticatorId };
}

test('full register + login flow in a real browser', async () => {
  const context = await browser.newContext();
  const page = await context.newPage();
  await setupVirtualAuthenticator(page);

  await page.goto(`http://localhost:${port}/index.html`);

  await page.fill('#username', 'liora');
  await page.click('#register');
  await page.waitForSelector('#status.success', { timeout: 5000 });
  assert.match(await page.textContent('#status'), /created/i);

  await page.click('#login');
  await page.waitForSelector('#status.success', { timeout: 5000 });
  assert.match(await page.textContent('#status'), /welcome/i);

  await context.close();
});

test('login fails without a registered passkey', async () => {
  const context = await browser.newContext();
  const page = await context.newPage();
  await setupVirtualAuthenticator(page);

  await page.goto(`http://localhost:${port}/index.html`);
  await page.fill('#username', 'nobody');
  await page.click('#login');
  await page.waitForSelector('#status.error', { timeout: 5000 });

  await context.close();
});

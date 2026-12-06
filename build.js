const esbuild = require('esbuild');
const fs = require('fs');
const path = require('path');

const out = path.join(__dirname, 'dist');
fs.mkdirSync(out, { recursive: true });

async function buildFrontend() {
  // ESM bundle
  await esbuild.build({
    entryPoints: [path.join(__dirname, 'src/frontend/WebAuthnClient.js')],
    bundle: true,
    format: 'esm',
    outfile: path.join(out, 'frontend.esm.js'),
    platform: 'browser',
    target: ['es2020'],
  });

  // UMD bundle (for <script src="...">)
  await esbuild.build({
    entryPoints: [path.join(__dirname, 'src/frontend/WebAuthnClient.js')],
    bundle: true,
    format: 'iife',
    globalName: 'WebAuthnPasskey',
    outfile: path.join(out, 'frontend.umd.js'),
    platform: 'browser',
    target: ['es2020'],
    minify: true,
  });
}

async function buildBackend() {
  // ESM copy (already ESM-ish; just re-bundle for a clean single file)
  await esbuild.build({
    entryPoints: [path.join(__dirname, 'src/index.js')],
    bundle: true,
    format: 'esm',
    outfile: path.join(out, 'webauthn-passkey.esm.js'),
    platform: 'node',
    target: ['node18'],
    external: ['crypto', 'http', 'fs', 'path'],
  });

  // CJS copy
  await esbuild.build({
    entryPoints: [path.join(__dirname, 'src/index.js')],
    bundle: true,
    format: 'cjs',
    outfile: path.join(out, 'webauthn-passkey.cjs'),
    platform: 'node',
    target: ['node18'],
    external: ['crypto', 'http', 'fs', 'path'],
  });

  // UMD for node (rarely used but keeps parity)
  await esbuild.build({
    entryPoints: [path.join(__dirname, 'src/index.js')],
    bundle: true,
    format: 'iife',
    globalName: 'WebAuthnPasskeyServer',
    outfile: path.join(out, 'webauthn-passkey.umd.js'),
    platform: 'neutral',
    target: ['es2020'],
    external: ['crypto', 'http', 'fs', 'path'],
  });
}

(async () => {
  try {
    await buildFrontend();
    await buildBackend();
    console.log('✅ Build complete');
  } catch (e) {
    console.error(e);
    process.exit(1);
  }
})();

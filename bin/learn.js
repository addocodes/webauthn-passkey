#!/usr/bin/env node
const readline = require('readline');

const LESSONS = [
  {
    title: 'What is WebAuthn?',
    body: `
WebAuthn is a browser API that lets users authenticate with their device's
built-in authenticator — Touch ID, Windows Hello, Face ID, or a hardware
security key — instead of a password.

The authenticator generates a keypair on the user's device. The private key
never leaves the device. The server stores only the public key.

Registering creates the keypair. Logging in verifies a signature against
the stored public key. No password is ever transmitted.
`,
  },
  {
    title: 'The three actors',
    body: `
Every WebAuthn ceremony involves three actors:

  1. The browser (navigator.credentials)
  2. The server (your backend, the "relying party")
  3. The authenticator (the hardware chip)

The browser coordinates. The server issues a challenge and verifies the
result. The authenticator signs the challenge with the private key.
`,
  },
  {
    title: 'Registration in 4 steps',
    body: `
1. Server generates a random challenge and stores it (60-second TTL).
2. Browser calls navigator.credentials.create() with the challenge.
3. Authenticator prompts for biometrics, generates a P-256 keypair,
   signs the challenge with the private key.
4. Server verifies the signature, extracts the public key, stores it.

The user now has a passkey on their device.
`,
  },
  {
    title: 'Login in 4 steps',
    body: `
1. Server generates a NEW random challenge (single-use).
2. Browser calls navigator.credentials.get() with the challenge.
3. Authenticator prompts for biometrics, signs the challenge with the
   private key it stored during registration.
4. Server verifies the signature with the stored public key.

Success. The user is authenticated. No password involved.
`,
  },
  {
    title: 'Why this is safer',
    body: `
Passwords are:
  - phishable (users enter them on fake sites)
  - reusable (one breach exposes every site)
  - transmitted (the server sees them in plaintext)

Passkeys are:
  - origin-bound (the browser won't sign for a phishing site)
  - unique per site (a breach at one site can't be replayed at another)
  - never transmitted (only the public key crosses the wire)

For an attacker to compromise a passkey, they need physical access to the
user's device and a way past biometrics — orders of magnitude harder than
stealing a password from a database dump.
`,
  },
  {
    title: 'Try it yourself',
    body: `
Run:

  npx webauthn-passkey init

Answer the prompts, then:

  cd <your-project>
  npm start

Open http://localhost:3000, click Register, authenticate with your
biometrics, then click Login. That's a complete passkey flow in
under 30 lines of code.
`,
  },
];

async function prompt(question) {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  return new Promise((resolve) => {
    rl.question(question, (answer) => { rl.close(); resolve(answer); });
  });
}

async function main() {
  console.log('\nwebauthn-passkey interactive tutorial\n');
  console.log('This walks you through the concepts in 6 short lessons.\n');

  for (let i = 0; i < LESSONS.length; i++) {
    const lesson = LESSONS[i];
    console.log(`\n─── Lesson ${i + 1} of ${LESSONS.length} ───`);
    console.log(`\n${lesson.title}\n`);
    console.log(lesson.body);

    if (i < LESSONS.length - 1) {
      await prompt('\nPress Enter for the next lesson…');
    }
  }

  console.log('\nThat\'s it. You now understand WebAuthn well enough to build\n');
  console.log('a production passkey flow. Try: npx webauthn-passkey init\n');
}

main().catch((err) => { console.error(err); process.exit(1); });

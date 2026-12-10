const { fuzz } = require('@jazzer.js/core');
const { Core } = require('../../src/core/Core');

/**
 * Fuzz the COSE parser — feed random decoded CBOR values to
 * Cose.toPublicKey and ensure no crash.
 */
fuzz('Cose.toPublicKey', (data) => {
  let decoded;
  try {
    decoded = Core.cbor.decode(Buffer.from(data));
  } catch {
    return;
  }
  if (!decoded || typeof decoded !== 'object') return;
  try {
    Core.cose.toPublicKey(decoded);
  } catch {
    // Expected — malformed keys throw
  }
});

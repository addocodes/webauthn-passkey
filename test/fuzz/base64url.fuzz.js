const { fuzz } = require('@jazzer.js/core');
const { Core } = require('../../src/core/Core');

/**
 * Fuzz base64url decoder. Must never crash, even on non-base64 input.
 */
fuzz('Base64Url.decode', (data) => {
  try {
    Core.base64url.decode(Buffer.from(data).toString('utf8'));
  } catch {
    // Expected for invalid input
  }
});

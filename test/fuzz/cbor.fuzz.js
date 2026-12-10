const { fuzz } = require('@jazzer.js/core');
const { Core } = require('../../src/core/Core');

/**
 * Fuzz CBOR decoder with random bytes. Any crash (uncaught exception,
 * out-of-bounds read, infinite loop) is a DoS vulnerability.
 */
fuzz('Cbor.decode', (data) => {
  try {
    Core.cbor.decode(Buffer.from(data));
  } catch (e) {
    // Expected for most random input — that's fine. The fuzzer only
    // cares about crashes (segfaults, infinite loops, memory blowups).
  }
});

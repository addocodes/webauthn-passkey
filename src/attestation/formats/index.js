const { verifyPacked } = require('./packed');
const { verifyTpm } = require('./tpm');
const { verifyAndroidKey } = require('./android-key');
const { verifyApple } = require('./apple');
const { verifyFidoU2f } = require('./fido-u2f');

const FORMATS = {
  'packed': verifyPacked,
  'tpm': verifyTpm,
  'android-key': verifyAndroidKey,
  'apple': verifyApple,
  'fido-u2f': verifyFidoU2f,
};

function get(fmt) {
  return FORMATS[fmt] || null;
}

module.exports = { get, FORMATS };

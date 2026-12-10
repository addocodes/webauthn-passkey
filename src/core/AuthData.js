const crypto = require('crypto');
const { Cbor } = require('./Cbor');

class AuthData {
  constructor(buffer) {
    if (!buffer || !Buffer.isBuffer(buffer)) {
      throw new Error(
        'AuthData requires a Buffer — got ' + (buffer === null ? 'null' : typeof buffer)
      );
    }
    if (buffer.length < 37) {
      throw new Error(`AuthData buffer too short (${buffer.length} bytes, minimum 37)`);
    }

    this.buffer = buffer;
    this.rpIdHash = buffer.subarray(0, 32);
    this.flags = buffer[32];
    this.signCount = buffer.readUInt32BE(33);
    this.aaguid = null;
    this.credentialId = null;
    this.credentialPublicKey = null;

    if (this.flags & 0x40) this._parseAttestedCredentialData();
  }

  _parseAttestedCredentialData() {
    let o = 37;
    if (this.buffer.length < o + 18) {
      throw new Error('AuthData missing attested credential data header');
    }

    this.aaguid = this.buffer.subarray(o, o + 16); o += 16;
    const len = this.buffer.readUInt16BE(o); o += 2;

    if (this.buffer.length < o + len) {
      throw new Error(`AuthData missing credential ID (${len} bytes)`);
    }

    this.credentialId = this.buffer.subarray(o, o + len); o += len;

    try {
      this.credentialPublicKey = Cbor.decode(this.buffer.subarray(o));
    } catch (err) {
      throw new Error(`AuthData failed to decode COSE public key: ${err.message}`);
    }
  }

  verifyRpId(rpId) {
    const expected = crypto.createHash('sha256').update(rpId).digest();
    return this.rpIdHash.equals(expected);
  }

  get userPresent()     { return !!(this.flags & 0x01); }
  get userVerified()    { return !!(this.flags & 0x04); }
  get hasAttestedData() { return !!(this.flags & 0x40); }
}

module.exports = { AuthData };

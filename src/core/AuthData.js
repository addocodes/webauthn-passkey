const crypto = require('crypto');
const { Cbor } = require('./Cbor');

class AuthData {
  constructor(buffer) {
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
    this.aaguid = this.buffer.subarray(o, o + 16); o += 16;
    const len = this.buffer.readUInt16BE(o); o += 2;
    this.credentialId = this.buffer.subarray(o, o + len); o += len;
    this.credentialPublicKey = Cbor.decode(this.buffer.subarray(o));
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

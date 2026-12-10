const { WebAuthnError } = require('../errors/WebAuthnError');
const formats = require('./formats');

class AttestationVerifier {
  constructor({ mode = 'none', trustStore = null, allowedAaguids = [], requireAttestation = false } = {}) {
    this.mode = mode;
    this.trustStore = trustStore;
    this.allowedAaguids = allowedAaguids;
    this.requireAttestation = requireAttestation;
  }

  async verify({ attObj, authDataRaw, clientDataHash, aaguid }) {
    const warnings = [];
    const fmt = attObj.fmt || 'none';

    if (this.mode === 'none') {
      return { verified: true, fmt, warnings: ['Attestation mode is "none" — not verified'] };
    }

    if (this.allowedAaguids.length > 0) {
      if (!this.allowedAaguids.includes(aaguid)) {
        throw WebAuthnError.aaguidNotAllowed(aaguid);
      }
    }

    if (fmt === 'none') {
      if (this.requireAttestation) {
        throw WebAuthnError.attestationFailed(
          'Authenticator did not provide attestation but requireAttestation is true'
        );
      }
      return { verified: true, fmt, warnings: ['No attestation statement provided'] };
    }

    const verifier = formats.get(fmt);
    if (!verifier) {
      throw WebAuthnError.attestationNotSupported(fmt);
    }

    const result = await verifier({
      attStmt: attObj.attStmt,
      authDataRaw,
      clientDataHash,
      aaguid,
      trustStore: this.trustStore,
      mode: this.mode,
    });

    if (!result.verified) {
      throw WebAuthnError.attestationFailed(result.reason || 'Attestation verification failed');
    }

    if (result.warnings) warnings.push(...result.warnings);
    return { verified: true, fmt, trustPath: result.trustPath, warnings };
  }
}

module.exports = { AttestationVerifier };

class TrustStore {
  constructor({ mode = 'auto', custom = null } = {}) {
    this.mode = mode;
    this.custom = custom || new Map();
    this._pemCache = new Map();
  }

  async getForAaguid(aaguid) {
    if (this.mode === 'none') return null;
    if (this.mode === 'custom') return this.custom.get(aaguid) || null;

    if (this._pemCache.has(aaguid)) return this._pemCache.get(aaguid);

    try {
      const roots = await TrustStore._loadBundledRoots();
      const pem = roots.get(aaguid) || null;
      this._pemCache.set(aaguid, pem);
      return pem;
    } catch {
      return null;
    }
  }

  static async _loadBundledRoots() {
    if (TrustStore._bundled) return TrustStore._bundled;

    TrustStore._bundled = new Map([
      ['apple', TrustStore.APPLE_WEBAUTHN_ROOT],
    ]);
    return TrustStore._bundled;
  }

  static APPLE_WEBAUTHN_ROOT = `-----BEGIN CERTIFICATE-----
MIIC...
-----END CERTIFICATE-----`;

  static _bundled = null;
}

module.exports = { TrustStore };

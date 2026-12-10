export class Capabilities {
  static async detect() {
    const caps = {
      webauthn: false,
      platformAuthenticator: false,
      conditionalMediation: false,
      hybridTransport: false,
      secureContext: false,
      userVerifyingPlatformAuthenticator: false,
    };

    if (typeof window === 'undefined') return caps;

    caps.webauthn = typeof window.PublicKeyCredential !== 'undefined';
    caps.secureContext = window.isSecureContext === true;

    if (!caps.webauthn) return caps;

    try {
      if (typeof PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable === 'function') {
        caps.userVerifyingPlatformAuthenticator =
          await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable();
        caps.platformAuthenticator = caps.userVerifyingPlatformAuthenticator;
      }
    } catch {}

    try {
      if (typeof PublicKeyCredential.isConditionalMediationAvailable === 'function') {
        caps.conditionalMediation =
          await PublicKeyCredential.isConditionalMediationAvailable();
      }
    } catch {}

    try {
      if (typeof PublicKeyCredential.getClientCapabilities === 'function') {
        const clientCaps = await PublicKeyCredential.getClientCapabilities();
        caps.hybridTransport = !!clientCaps.hybridTransport;
        caps.platformAuthenticator = caps.platformAuthenticator || !!clientCaps.passkeyPlatformAuthenticator;
        caps.conditionalMediation = caps.conditionalMediation || !!clientCaps.conditionalGet;
        caps.userVerifyingPlatformAuthenticator =
          caps.userVerifyingPlatformAuthenticator || !!clientCaps.userVerifyingPlatformAuthenticator;
      }
    } catch {}

    return caps;
  }

  static isSupported() {
    return typeof window !== 'undefined' && typeof window.PublicKeyCredential !== 'undefined';
  }
}

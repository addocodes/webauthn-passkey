export interface WebAuthnCapabilities {
  webauthn: boolean;
  platformAuthenticator: boolean;
  conditionalMediation: boolean;
  hybridTransport: boolean;
  secureContext: boolean;
  userVerifyingPlatformAuthenticator: boolean;
}

export class Capabilities {
  static detect(): Promise<WebAuthnCapabilities>;
  static isSupported(): boolean;
}

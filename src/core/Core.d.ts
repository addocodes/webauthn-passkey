import { Base64Url } from './Base64Url';
import { Cbor } from './Cbor';
import { Cose } from './Cose';
import { AuthData } from './AuthData';

export class Core {
  static base64url: typeof Base64Url;
  static cbor: typeof Cbor;
  static cose: typeof Cose;
  static AuthData: typeof AuthData;

  static randomChallenge(): string;
  static sha256(data: Buffer | Uint8Array): Buffer;
  static sha384(data: Buffer | Uint8Array): Buffer;

  /**
   * Verify a WebAuthn signature.
   * Auto-detects the algorithm:
   *   - ES256 (P-256 + SHA-256)
   *   - ES384 (P-384 + SHA-384)
   *   - RS256 (RSA PKCS#1 + SHA-256)
   *   - EdDSA (Ed25519, no hash)
   */
  static verifySignature(
    publicKeyDer: Buffer,
    signature: Buffer,
    signedData: Buffer
  ): boolean;

  static verifyClientData(
    clientDataJsonB64: string,
    opts: { challenge: string; type: string; origins: string | string[] }
  ): { challenge: string; type: string; origin: string; [k: string]: unknown };

  static parseAttestation(attestationObjectB64: string): {
    attObj: Record<string, any>;
    authData: AuthData;
  };
}

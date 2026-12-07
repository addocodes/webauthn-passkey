import type { KeyObject } from 'crypto';

export interface WebAuthnAlgorithm {
  alg: number;
  name: 'ES256' | 'ES384' | 'RS256' | 'EdDSA';
  kty: number;
  crv?: number;
  curve?: string;
  hash: string | null;
  type: 'ec' | 'rsa' | 'ed25519';
}

export class Cose {
  static ALGORITHMS: Record<number, WebAuthnAlgorithm>;

  /**
   * Convert a decoded COSE_Key into a Node KeyObject.
   * Supports ES256, ES384, RS256, EdDSA (Ed25519).
   */
  static toPublicKey(coseKey: Record<number, any>): KeyObject;

  /** Detect the WebAuthn algorithm from a COSE_Key. */
  static algorithmFromKey(coseKey: Record<number, any>): WebAuthnAlgorithm;

  /** Wrap a raw uncompressed EC point in SPKI DER. */
  static ecPointToSpki(point: Buffer, curve?: 'P-256' | 'P-384'): Buffer;
}

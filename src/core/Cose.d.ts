import type { KeyObject } from 'crypto';

export class Cose {
  /**
   * Convert a decoded COSE_Key into a Node KeyObject.
   * Supports EC2 P-256 (ES256) and RSA (RS256).
   */
  static toPublicKey(coseKey: Record<number, any>): KeyObject;

  /** Wrap a raw uncompressed P-256 point in SPKI DER. */
  static ecPointToSpki(point: Buffer): Buffer;
}

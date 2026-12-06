import type { KeyObject } from 'crypto';

export class Cose {
  static toPublicKey(coseKey: Record<number, any>): KeyObject;
  static ecPointToSpki(point: Buffer): Buffer;
}

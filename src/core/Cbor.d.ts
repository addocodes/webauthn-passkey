export type CborValue =
  | number
  | boolean
  | null
  | string
  | Uint8Array
  | Buffer
  | CborValue[]
  | { [k: string]: CborValue };

export class Cbor {
  static decode(buf: Buffer | Uint8Array): CborValue;
}

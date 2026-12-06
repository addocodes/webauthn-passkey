export class Base64Url {
  static encode(buf: ArrayBuffer | Uint8Array | Buffer): string;
  static decode(str: string): Buffer;
}

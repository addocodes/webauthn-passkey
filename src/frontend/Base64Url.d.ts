export class Base64Url {
  static encode(buf: ArrayBuffer | Uint8Array): string;
  static decode(str: string): ArrayBuffer;
}

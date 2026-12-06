export class AuthData {
  constructor(buffer: Buffer);

  buffer: Buffer;
  rpIdHash: Buffer;
  flags: number;
  signCount: number;
  aaguid: Buffer | null;
  credentialId: Buffer | null;
  credentialPublicKey: Record<number, any> | null;

  verifyRpId(rpId: string): boolean;
  readonly userPresent: boolean;
  readonly userVerified: boolean;
  readonly hasAttestedData: boolean;
}

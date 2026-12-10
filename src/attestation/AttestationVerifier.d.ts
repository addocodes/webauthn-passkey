import { TrustStore } from './TrustStore';

export type AttestationMode = 'none' | 'indirect' | 'direct' | 'enterprise';

export interface AttestationVerifyOptions {
  mode?: AttestationMode;
  trustStore?: TrustStore | null;
  allowedAaguids?: string[];
  requireAttestation?: boolean;
}

export interface AttestationVerifyInput {
  attObj: { fmt: string; attStmt: any; authData: Buffer };
  authDataRaw: Buffer;
  clientDataHash: Buffer;
  aaguid: string;
}

export interface AttestationVerifyOutput {
  verified: boolean;
  fmt: string;
  trustPath?: string;
  warnings: string[];
}

export class AttestationVerifier {
  constructor(opts?: AttestationVerifyOptions);
  verify(input: AttestationVerifyInput): Promise<AttestationVerifyOutput>;
}

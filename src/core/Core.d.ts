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

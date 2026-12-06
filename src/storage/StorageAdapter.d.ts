import type { StoredUser } from '../index';
import type { ChallengeRecord } from '../ChallengeManager';

export interface SaveUserPayload {
  id: Buffer;
  username: string;
}

export interface SaveCredentialPayload {
  username: string;
  credentialId: Buffer;
  publicKey: Buffer;
  counter: number;
}

export abstract class StorageAdapter {
  abstract getUserByUsername(username: string): Promise<StoredUser | null>;
  abstract saveUser(payload: SaveUserPayload): Promise<StoredUser>;
  abstract saveCredential(payload: SaveCredentialPayload): Promise<StoredUser | void>;
  abstract updateCredentialCounter(
    username: string,
    credentialId: Buffer,
    counter: number
  ): Promise<void>;
  abstract saveChallenge(key: string, data: ChallengeRecord): Promise<void>;
  abstract consumeChallenge(key: string): Promise<ChallengeRecord | null>;
}

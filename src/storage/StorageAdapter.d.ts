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
  createdAt?: Date;
  deviceName?: string;
  lastUsedAt?: Date;
  backupEligible?: boolean;
  backupState?: boolean;
  aaguid?: string;
}

export interface CredentialSummary {
  id: string;
  createdAt: Date | null;
  lastUsedAt: Date | null;
  deviceName: string | null;
  backupEligible: boolean;
  backupState: boolean;
  aaguid: string | null;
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
  listCredentials?(username: string): Promise<CredentialSummary[] | null>;
  removeCredential?(username: string, credentialId: Buffer): Promise<boolean | null>;
}

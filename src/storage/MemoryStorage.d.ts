import { StorageAdapter } from './StorageAdapter';
import type { StoredUser } from '../index';
import type { ChallengeRecord } from '../ChallengeManager';
import type { CredentialSummary } from './StorageAdapter';

export class MemoryStorage extends StorageAdapter {
  constructor();
  users: Map<string, StoredUser>;
  challenges: Map<string, ChallengeRecord>;
  getUserByUsername(username: string): Promise<StoredUser | null>;
  saveUser(payload: { id: Buffer; username: string }): Promise<StoredUser>;
  saveCredential(payload: any): Promise<StoredUser>;
  updateCredentialCounter(username: string, credentialId: Buffer, counter: number): Promise<void>;
  saveChallenge(key: string, data: ChallengeRecord): Promise<void>;
  consumeChallenge(key: string): Promise<ChallengeRecord | null>;
  listCredentials(username: string): Promise<CredentialSummary[] | null>;
  removeCredential(username: string, credentialId: Buffer): Promise<boolean>;
}

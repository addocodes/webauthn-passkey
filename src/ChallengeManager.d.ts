import type { StorageAdapter } from './storage/StorageAdapter';

export interface ChallengeRecord {
  challenge: string;
  username: string;
  type: 'register' | 'login';
  expiresAt: number;
}

export class ChallengeManager {
  constructor(opts: { storage: StorageAdapter; timeout?: number });
  storage: StorageAdapter;
  timeout: number;

  issue(opts: { username: string; type: 'register' | 'login' }):
    Promise<{ key: string; challenge: string }>;

  consume(key: string, expectedType: 'register' | 'login'): Promise<ChallengeRecord>;
}

import type { StorageAdapter } from '../storage/StorageAdapter';

export interface EmailRecoveryOptions {
  storage: StorageAdapter;
  sendEmail: (opts: { to: string; subject: string; text: string; html: string; link: string }) => Promise<void>;
  baseUrl: string;
  path?: string;
  ttlMs?: number;
  renderTemplate?: (ctx: { link: string; username: string; expiresInMinutes: number }) => {
    subject: string;
    text: string;
    html: string;
  };
}

export class EmailRecovery {
  constructor(opts: EmailRecoveryOptions);
  issue(opts: { username: string; email: string }): Promise<{ sent: true; expiresAt: number }>;
  verify(opts: { token: string }): Promise<{ verified: true; username: string; email: string }>;
  hash(token: string): string;
  static defaultTemplate(ctx: { link: string; username: string; expiresInMinutes: number }): {
    subject: string;
    text: string;
    html: string;
  };
}

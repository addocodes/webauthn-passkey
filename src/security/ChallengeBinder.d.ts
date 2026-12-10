export type ChallengeBindingMode = 'none' | 'cookie' | 'session' | 'both';

export interface ChallengeBinderOptions {
  mode?: ChallengeBindingMode;
  cookieName?: string;
  cookieOptions?: Record<string, any>;
}

export class ChallengeBinder {
  constructor(opts?: ChallengeBinderOptions);
  mode: ChallengeBindingMode;
  cookieName: string;
  cookieOptions: Record<string, any>;
  hash(challengeKey: string): string;
  issue(challengeKey: string): string;
  verify(opts: {
    challengeKey: string;
    cookies?: string | Record<string, string>;
    session?: Record<string, any> | null;
  }): void;
}

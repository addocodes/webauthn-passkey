export type RateLimitKeyStrategy = 'ip' | 'username' | 'ip+username' | ((ctx: any) => string);

export interface RateLimitConfig {
  windowMs?: number;
  max?: number;
  keyBy?: RateLimitKeyStrategy;
}

export interface RateLimiterStore {
  hit(key: string, windowMs: number, max: number): Promise<{ ok: boolean; retryAfterMs?: number }>;
}

export class RateLimiter {
  constructor(config: Record<string, RateLimitConfig>, opts?: { store?: RateLimiterStore });
  check(endpoint: string, ctx?: { ip?: string; username?: string }): Promise<void>;
  static MemoryStore: new () => RateLimiterStore & { reset(): void };
}

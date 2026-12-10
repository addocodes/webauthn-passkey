import type { Hooks } from '../hooks/HookRunner';

export interface SentryHooksOptions {
  captureSuccess?: boolean;
  captureFailure?: boolean;
  fingerprintPrefix?: string;
  tags?: Record<string, string>;
}

export function sentryHooks(sentry: any, opts?: SentryHooksOptions): Hooks;

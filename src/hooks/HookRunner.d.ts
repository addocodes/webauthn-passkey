export interface HookContext {
  username?: string;
  challengeKey?: string;
  origin?: string;
  rpId?: string;
  aaguid?: string;
  algorithm?: string;
  durationMs?: number;
  error?: Error;
  [k: string]: any;
}

export type HookFn = (ctx: HookContext) => void | Promise<void>;

export interface Hooks {
  onRegistrationAttempt?: HookFn;
  onRegistrationSuccess?: HookFn;
  onRegistrationFailure?: HookFn;
  onLoginAttempt?: HookFn;
  onLoginSuccess?: HookFn;
  onLoginFailure?: HookFn;
}

export class HookRunner {
  constructor(hooks: Hooks, opts?: { onHookError?: (err: Error, name: string) => void });
  run(name: keyof Hooks, ctx: HookContext): Promise<void>;
  emit(name: keyof Hooks, ctx: HookContext): Promise<void>;
}

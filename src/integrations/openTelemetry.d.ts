import type { Hooks } from '../hooks/HookRunner';

export interface OtelHooksOptions {
  tracerName?: string;
  attributes?: Record<string, string>;
}

export function otelHooks(trace: any, opts?: OtelHooksOptions): Hooks;

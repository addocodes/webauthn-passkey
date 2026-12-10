export type CounterPolicyMode = 'relaxed' | 'strict' | 'reject-zero';

export class CounterPolicy {
  constructor(mode?: CounterPolicyMode);
  mode: CounterPolicyMode;
  check(storedCounter: number, newCounter: number): { ok: boolean; warn?: string };
}

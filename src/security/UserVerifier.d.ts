import type { AuthData } from '../core/AuthData';

export type UserVerificationRequirement = 'discouraged' | 'preferred' | 'required';

export class UserVerifier {
  constructor(requirement?: UserVerificationRequirement);
  requirement: UserVerificationRequirement;
  check(authData: AuthData): { ok: boolean; warn?: string };
}

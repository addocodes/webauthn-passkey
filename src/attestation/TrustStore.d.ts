export class TrustStore {
  constructor(opts?: { mode?: 'auto' | 'custom' | 'none'; custom?: Map<string, string> });
  mode: 'auto' | 'custom' | 'none';
  custom: Map<string, string>;
  getForAaguid(aaguid: string): Promise<string | null>;
}

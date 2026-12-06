export type Transport = (url: string, init?: RequestInit) => Promise<any>;

export interface ClientEndpoints {
  registerOptions: (username: string, displayName?: string) => string;
  registerVerify: () => string;
  loginOptions: (username: string) => string;
  loginVerify: () => string;
}

export interface WebAuthnClientOptions {
  endpoints: ClientEndpoints;
  transport?: Transport;
}

export class WebAuthnClient {
  constructor(opts: WebAuthnClientOptions);
  endpoints: ClientEndpoints;
  transport: Transport;

  register(username: string, displayName?: string): Promise<{ verified: true; username: string }>;
  login(username: string): Promise<{ verified: true; username: string }>;

  static defaultTransport: Transport;
  static prepareRegistration(pk: any): any;
  static prepareLogin(pk: any): any;
  static serializeRegistration(cred: PublicKeyCredential): any;
  static serializeLogin(cred: PublicKeyCredential): any;
}

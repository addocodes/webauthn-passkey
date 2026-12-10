import { Adapter } from './Adapter';

export class FastifyAdapter extends Adapter {
  constructor(webauthn: import('../WebAuthn').WebAuthn);
  register(fastify: any): Promise<void>;

  registerOptions(req: any, reply: any): Promise<void>;
  registerVerify(req: any, reply: any): Promise<void>;
  loginOptions(req: any, reply: any): Promise<void>;
  loginVerify(req: any, reply: any): Promise<void>;
}

import { Adapter } from './Adapter';
import type { IncomingMessage, ServerResponse } from 'http';

export class NodeAdapter extends Adapter {
  constructor(webauthn: import('../WebAuthn').WebAuthn, opts?: { basePath?: string });
  basePath: string;
  handler(): (req: IncomingMessage, res: ServerResponse) => Promise<boolean | void>;

  registerOptions(req: IncomingMessage, res: ServerResponse): Promise<void>;
  registerVerify(req: IncomingMessage, res: ServerResponse): Promise<void>;
  loginOptions(req: IncomingMessage, res: ServerResponse): Promise<void>;
  loginVerify(req: IncomingMessage, res: ServerResponse): Promise<void>;
}

import { Adapter } from './Adapter';
import type { IncomingMessage, ServerResponse } from 'http';

export class NodeAdapter extends Adapter {
  constructor(webauthn: import('../WebAuthn').WebAuthn, opts?: { basePath?: string });
  basePath: string;
  handler(): (req: IncomingMessage, res: ServerResponse) => Promise<boolean | void>;
}

import { Adapter } from './Adapter';

export class FastifyAdapter extends Adapter {
  register(fastify: any): Promise<void>;
}

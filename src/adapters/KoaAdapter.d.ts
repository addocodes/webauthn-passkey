import { Adapter } from './Adapter';

export class KoaAdapter extends Adapter {
  registerOptions(ctx: any): Promise<void>;
  registerVerify(ctx: any): Promise<void>;
  loginOptions(ctx: any): Promise<void>;
  loginVerify(ctx: any): Promise<void>;
  mount(router: any, basePath?: string): any;
}

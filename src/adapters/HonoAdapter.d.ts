import { Adapter } from './Adapter';

export class HonoAdapter extends Adapter {
  registerOptions(c: any): Promise<Response>;
  registerVerify(c: any): Promise<Response>;
  loginOptions(c: any): Promise<Response>;
  loginVerify(c: any): Promise<Response>;
  mount(app: any, basePath?: string): any;
}

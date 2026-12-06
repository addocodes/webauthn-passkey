import { Adapter } from './Adapter';

export class ExpressAdapter extends Adapter {
  registerOptions(req: any, res: any, next: any): Promise<void>;
  registerVerify(req: any, res: any, next: any): Promise<void>;
  loginOptions(req: any, res: any, next: any): Promise<void>;
  loginVerify(req: any, res: any, next: any): Promise<void>;

  router(express: any, basePath?: string): any;
}

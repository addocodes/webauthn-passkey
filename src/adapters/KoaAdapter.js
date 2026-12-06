const { Adapter } = require('./Adapter');

class KoaAdapter extends Adapter {
  async registerOptions(ctx) {
    ctx.body = await this.webauthn.generateRegistrationOptions({
      username: ctx.query.username,
      displayName: ctx.query.displayName,
    });
  }
  async registerVerify(ctx) { ctx.body = await this.webauthn.verifyRegistration(ctx.request.body); }
  async loginOptions(ctx)   { ctx.body = await this.webauthn.generateLoginOptions({ username: ctx.query.username }); }
  async loginVerify(ctx)    { ctx.body = await this.webauthn.verifyLogin(ctx.request.body); }

  mount(router, basePath = '/api') {
    router.get(`${basePath}/register/options`, this.registerOptions.bind(this));
    router.post(`${basePath}/register/verify`, this.registerVerify.bind(this));
    router.get(`${basePath}/login/options`, this.loginOptions.bind(this));
    router.post(`${basePath}/login/verify`, this.loginVerify.bind(this));
    return router;
  }
}

module.exports = { KoaAdapter };

const { Adapter } = require('./Adapter');

class HonoAdapter extends Adapter {
  registerOptions(c) {
    return this.webauthn.generateRegistrationOptions({
      username: c.req.query('username'),
      displayName: c.req.query('displayName'),
    }).then((r) => c.json(r));
  }
  registerVerify(c) {
    return c.req.json().then((b) => this.webauthn.verifyRegistration(b)).then((r) => c.json(r));
  }
  loginOptions(c) {
    return this.webauthn.generateLoginOptions({ username: c.req.query('username') }).then((r) => c.json(r));
  }
  loginVerify(c) {
    return c.req.json().then((b) => this.webauthn.verifyLogin(b)).then((r) => c.json(r));
  }

  mount(app, basePath = '/api') {
    app.get(`${basePath}/register/options`, this.registerOptions.bind(this));
    app.post(`${basePath}/register/verify`, this.registerVerify.bind(this));
    app.get(`${basePath}/login/options`, this.loginOptions.bind(this));
    app.post(`${basePath}/login/verify`, this.loginVerify.bind(this));
    return app;
  }
}

module.exports = { HonoAdapter };

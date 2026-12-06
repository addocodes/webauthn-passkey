const { Adapter } = require('./Adapter');

class ExpressAdapter extends Adapter {
  async registerOptions(req, res, next) {
    try {
      res.json(await this.webauthn.generateRegistrationOptions({
        username: req.query.username,
        displayName: req.query.displayName,
      }));
    } catch (e) { next(e); }
  }

  async registerVerify(req, res, next) {
    try { res.json(await this.webauthn.verifyRegistration(req.body)); }
    catch (e) { next(e); }
  }

  async loginOptions(req, res, next) {
    try {
      res.json(await this.webauthn.generateLoginOptions({ username: req.query.username }));
    } catch (e) { next(e); }
  }

  async loginVerify(req, res, next) {
    try { res.json(await this.webauthn.verifyLogin(req.body)); }
    catch (e) { next(e); }
  }

  router(express, basePath = '') {
    const r = express.Router();
    r.get(`${basePath}/register/options`, this.registerOptions.bind(this));
    r.post(`${basePath}/register/verify`, this.registerVerify.bind(this));
    r.get(`${basePath}/login/options`, this.loginOptions.bind(this));
    r.post(`${basePath}/login/verify`, this.loginVerify.bind(this));
    return r;
  }
}

module.exports = { ExpressAdapter };

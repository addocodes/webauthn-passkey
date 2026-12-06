const { Adapter } = require('./Adapter');

class FastifyAdapter extends Adapter {
  async register(fastify) {
    fastify.get('/register/options', async (req) =>
      this.webauthn.generateRegistrationOptions({
        username: req.query.username,
        displayName: req.query.displayName,
      }));

    fastify.post('/register/verify', async (req) =>
      this.webauthn.verifyRegistration(req.body));

    fastify.get('/login/options', async (req) =>
      this.webauthn.generateLoginOptions({ username: req.query.username }));

    fastify.post('/login/verify', async (req) =>
      this.webauthn.verifyLogin(req.body));
  }
}

module.exports = { FastifyAdapter };

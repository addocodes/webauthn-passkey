const { Adapter } = require('./Adapter');

class NodeAdapter extends Adapter {
  constructor(webauthn, { basePath = '/api' } = {}) {
    super(webauthn);
    this.basePath = basePath;
  }

  handler() {
    return async (req, res) => {
      const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
      const p = url.pathname;
      const send = (status, data) => {
        res.writeHead(status, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify(data));
      };

      try {
        if (p === `${this.basePath}/register/options` && req.method === 'GET') {
          return send(200, await this.webauthn.generateRegistrationOptions({
            username: url.searchParams.get('username'),
            displayName: url.searchParams.get('displayName'),
          }));
        }
        if (p === `${this.basePath}/register/verify` && req.method === 'POST') {
          return send(200, await this.webauthn.verifyRegistration(await this._body(req)));
        }
        if (p === `${this.basePath}/login/options` && req.method === 'GET') {
          return send(200, await this.webauthn.generateLoginOptions({
            username: url.searchParams.get('username'),
          }));
        }
        if (p === `${this.basePath}/login/verify` && req.method === 'POST') {
          return send(200, await this.webauthn.verifyLogin(await this._body(req)));
        }
        return false;
      } catch (err) {
        this.handleError(err, send);
      }
    };
  }

  _body(req) {
    return new Promise((resolve, reject) => {
      let raw = '';
      req.on('data', (c) => raw += c);
      req.on('end', () => { try { resolve(JSON.parse(raw || '{}')); } catch (e) { reject(e); } });
      req.on('error', reject);
    });
  }
}

module.exports = { NodeAdapter };

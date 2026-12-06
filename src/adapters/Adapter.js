class Adapter {
  constructor(webauthn) {
    if (!webauthn) throw new Error('WebAuthn instance required');
    this.webauthn = webauthn;
  }

  async registerOptions() { throw new Error('not implemented'); }
  async registerVerify()  { throw new Error('not implemented'); }
  async loginOptions()    { throw new Error('not implemented'); }
  async loginVerify()     { throw new Error('not implemented'); }

  handleError(err, send) {
    const status = err.statusCode || 400;
    send(status, { error: err.message, code: err.code || 'WEBAUTHN_PASSKEY_ERROR' });
  }
}

module.exports = { Adapter };

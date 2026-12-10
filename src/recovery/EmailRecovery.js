const crypto = require('crypto');
const { WebAuthnError } = require('../errors/WebAuthnError');

class EmailRecovery {
  /**
   * @param {object} opts
   * @param {StorageAdapter} opts.storage
   * @param {Function} opts.sendEmail   async ({ to, subject, text, html, link })
   * @param {string} opts.baseUrl       e.g. https://example.com
   * @param {string} [opts.path='/api/recovery/verify']
   * @param {number} [opts.ttlMs=600000]  10 minutes
   * @param {Function} [opts.renderTemplate]  ({ link, username, expiresInMinutes }) => { subject, text, html }
   */
  constructor({
    storage,
    sendEmail,
    baseUrl,
    path = '/api/recovery/verify',
    ttlMs = 10 * 60 * 1000,
    renderTemplate = EmailRecovery.defaultTemplate,
  }) {
    if (!storage) throw new Error('storage required');
    if (typeof sendEmail !== 'function') throw new Error('sendEmail function required');
    if (!baseUrl) throw new Error('baseUrl required');

    this.storage = storage;
    this.sendEmail = sendEmail;
    this.baseUrl = baseUrl.replace(/\/+$/, '');
    this.path = path;
    this.ttlMs = ttlMs;
    this.renderTemplate = renderTemplate;
  }

  /**
   * Issue a recovery token and send it via email.
   */
  async issue({ username, email }) {
    if (!username) throw WebAuthnError.malformed('username required');

    const token = crypto.randomBytes(32).toString('base64url');
    const key = `recovery:${this.hash(token)}`;

    await this.storage.saveChallenge(key, {
      challenge: token,
      username,
      type: 'recovery',
      expiresAt: Date.now() + this.ttlMs,
      email,
    });

    const link = `${this.baseUrl}${this.path}?token=${encodeURIComponent(token)}`;
    const { subject, text, html } = this.renderTemplate({
      link,
      username,
      expiresInMinutes: Math.round(this.ttlMs / 60000),
    });

    await this.sendEmail({ to: email, subject, text, html, link });

    return { sent: true, expiresAt: Date.now() + this.ttlMs };
  }

  /**
   * Consume a recovery token. Returns the username if valid, or throws.
   */
  async verify({ token }) {
    if (!token) throw WebAuthnError.malformed('token required');

    const key = `recovery:${this.hash(token)}`;
    const stored = await this.storage.consumeChallenge(key);
    if (!stored) throw WebAuthnError.challengeExpired();
    if (stored.type !== 'recovery') throw WebAuthnError.malformed('Wrong token type');

    return { verified: true, username: stored.username, email: stored.email };
  }

  hash(token) {
    return crypto.createHash('sha256').update(token).digest('hex');
  }

  static defaultTemplate({ link, username, expiresInMinutes }) {
    return {
      subject: 'Your recovery link',
      text: [
        `Hello ${username},`,
        '',
        `Use the link below to recover your account. This link expires in ${expiresInMinutes} minutes.`,
        '',
        link,
        '',
        'If you did not request this, you can safely ignore it.',
      ].join('\n'),
      html: `
        <p>Hello ${escapeHtml(username)},</p>
        <p>Use the link below to recover your account. This link expires in ${expiresInMinutes} minutes.</p>
        <p><a href="${link}" style="padding:12px 20px;background:#0969da;color:white;border-radius:6px;text-decoration:none;display:inline-block;">Recover account</a></p>
        <p style="color:#57606a;font-size:12px;">If you did not request this, you can safely ignore it.</p>
      `,
    };
  }
}

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[c]));
}

module.exports = { EmailRecovery };

class Cbor {
  static decode(buf) {
    return new Cbor.Decoder(buf).read();
  }

  static Decoder = class Decoder {
    constructor(buf) { this.buf = buf; this.offset = 0; }

    _byte() { return this.buf[this.offset++]; }

    _bytes(n) {
      const b = this.buf.subarray(this.offset, this.offset + n);
      this.offset += n;
      return b;
    }

    _uint(ai) {
      if (ai < 24) return ai;
      if (ai === 24) return this._byte();
      if (ai === 25) { const v = this.buf.readUInt16BE(this.offset); this.offset += 2; return v; }
      if (ai === 26) { const v = this.buf.readUInt32BE(this.offset); this.offset += 4; return v; }
      if (ai === 27) {
        const hi = this.buf.readUInt32BE(this.offset); this.offset += 4;
        const lo = this.buf.readUInt32BE(this.offset); this.offset += 4;
        return hi * 0x100000000 + lo;
      }
      throw new Error('Unsupported CBOR length');
    }

    read() {
      const first = this._byte();
      const mt = first >> 5;
      const ai = first & 0x1f;
      switch (mt) {
        case 0: return this._uint(ai);
        case 1: return -1 - this._uint(ai);
        case 2: return this._bytes(this._uint(ai));
        case 3: return this._bytes(this._uint(ai)).toString('utf8');
        case 4: { const n = this._uint(ai); const a = []; for (let i = 0; i < n; i++) a.push(this.read()); return a; }
        case 5: {
          const n = this._uint(ai); const m = {};
          for (let i = 0; i < n; i++) { const k = this.read(); m[k] = this.read(); }
          return m;
        }
        case 6: this._uint(ai); return this.read();
        case 7:
          if (ai === 20) return false;
          if (ai === 21) return true;
          if (ai === 22) return null;
          throw new Error('Unsupported CBOR simple value');
        default: throw new Error('Unsupported CBOR major type');
      }
    }
  };
}

module.exports = { Cbor };

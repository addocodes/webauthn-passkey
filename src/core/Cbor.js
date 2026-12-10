class Cbor {
  static MAX_DEPTH = 32;
  static MAX_BYTE_LENGTH = 65536;

  static decode(buf) {
    if (buf.length > Cbor.MAX_BYTE_LENGTH) {
      throw new Error(`CBOR payload exceeds ${Cbor.MAX_BYTE_LENGTH} bytes`);
    }
    return new Cbor.Decoder(buf).read();
  }

  static Decoder = class Decoder {
    constructor(buf) {
      this.buf = buf;
      this.offset = 0;
      this.depth = 0;
    }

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
      if (this.depth > Cbor.MAX_DEPTH) {
        throw new Error(`CBOR nesting depth exceeds ${Cbor.MAX_DEPTH}`);
      }
      this.depth++;

      const first = this._byte();
      const mt = first >> 5;
      const ai = first & 0x1f;
      let result;

      switch (mt) {
        case 0: result = this._uint(ai); break;
        case 1: result = -1 - this._uint(ai); break;
        case 2: result = this._bytes(this._uint(ai)); break;
        case 3: result = this._bytes(this._uint(ai)).toString('utf8'); break;
        case 4: {
          const n = this._uint(ai); const a = [];
          for (let i = 0; i < n; i++) a.push(this.read());
          result = a;
          break;
        }
        case 5: {
          const n = this._uint(ai); const m = {};
          for (let i = 0; i < n; i++) { const k = this.read(); m[k] = this.read(); }
          result = m;
          break;
        }
        case 6: this._uint(ai); result = this.read(); break;
        case 7:
          if (ai === 20) result = false;
          else if (ai === 21) result = true;
          else if (ai === 22) result = null;
          else throw new Error('Unsupported CBOR simple value');
          break;
        default: throw new Error('Unsupported CBOR major type');
      }

      this.depth--;
      return result;
    }
  };
}

module.exports = { Cbor };

/**
 * 鼓谱工坊 · 极简纯 JS ZIP 打包器（STORE 无压缩）
 *
 * 仅用于把多页 PNG 打包成一个 .zip 下载。无第三方依赖，浏览器离线可用。
 * 支持 UTF-8 文件名（通用标志位 bit 11），文件大小需小于 4GB。
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.ScoreZip = factory();
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  function toBytes(data) {
    if (data instanceof Uint8Array) return data;
    if (typeof ArrayBuffer !== 'undefined' && data instanceof ArrayBuffer) return new Uint8Array(data);
    if (data && data.buffer && typeof data.byteLength === 'number') {
      return new Uint8Array(data.buffer, data.byteOffset || 0, data.byteLength);
    }
    if (typeof data === 'string') return utf8Bytes(data);
    throw new TypeError('ZIP 文件内容必须是 Uint8Array、ArrayBuffer 或字符串。');
  }

  function utf8Bytes(text) {
    var str = String(text);
    if (typeof TextEncoder !== 'undefined') return new TextEncoder().encode(str);
    var encoded = unescape(encodeURIComponent(str));
    var bytes = new Uint8Array(encoded.length);
    for (var i = 0; i < encoded.length; i++) bytes[i] = encoded.charCodeAt(i);
    return bytes;
  }

  var CRC_TABLE = (function () {
    var table = new Uint32Array(256);
    for (var n = 0; n < 256; n++) {
      var c = n;
      for (var k = 0; k < 8; k++) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
      table[n] = c >>> 0;
    }
    return table;
  })();

  function crc32(bytes) {
    var crc = 0xffffffff;
    for (var i = 0; i < bytes.length; i++) crc = CRC_TABLE[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
    return (crc ^ 0xffffffff) >>> 0;
  }

  function Writer() {
    this.parts = [];
    this.length = 0;
  }
  Writer.prototype.push = function (bytes) {
    this.parts.push(bytes);
    this.length += bytes.length;
  };
  Writer.prototype.u16 = function (value) {
    this.push(new Uint8Array([value & 0xff, (value >>> 8) & 0xff]));
  };
  Writer.prototype.u32 = function (value) {
    var v = value >>> 0;
    this.push(new Uint8Array([v & 0xff, (v >>> 8) & 0xff, (v >>> 16) & 0xff, (v >>> 24) & 0xff]));
  };
  Writer.prototype.result = function () {
    var result = new Uint8Array(this.length);
    var offset = 0;
    for (var i = 0; i < this.parts.length; i++) {
      result.set(this.parts[i], offset);
      offset += this.parts[i].length;
    }
    return result;
  };

  function dosDateTime(date) {
    var d = date instanceof Date ? date : new Date();
    var year = Math.max(1980, d.getFullYear());
    var time = ((d.getHours() & 0x1f) << 11) | ((d.getMinutes() & 0x3f) << 5) | (Math.floor(d.getSeconds() / 2) & 0x1f);
    var day = (((year - 1980) & 0x7f) << 9) | (((d.getMonth() + 1) & 0x0f) << 5) | (d.getDate() & 0x1f);
    return { time: time, date: day };
  }

  /**
   * @param {Array<{name:string,data:Uint8Array|ArrayBuffer|string}>} files
   * @param {{date?:Date}} [options]
   * @returns {Uint8Array} ZIP 字节
   */
  function buildZip(files, options) {
    if (!Array.isArray(files)) throw new TypeError('ZIP 文件列表必须是数组。');
    if (files.length > 65535) throw new RangeError('ZIP 条目数量过多。');
    var opts = options || {};
    var stamp = dosDateTime(opts.date);
    var entries = files.map(function (file, index) {
      if (!file || typeof file.name !== 'string' || !file.name) {
        throw new TypeError('ZIP 的第 ' + (index + 1) + ' 个条目缺少文件名。');
      }
      var data = toBytes(file.data);
      var name = utf8Bytes(file.name);
      return { name: name, data: data, crc: crc32(data) };
    });

    var out = new Writer();
    var central = new Writer();
    var centralEntries = [];
    entries.forEach(function (entry) {
      if (entry.data.length > 0xffffffff || entry.name.length > 0xffff) {
        throw new RangeError('单个 ZIP 条目过大。');
      }
      var localOffset = out.length;
      // Local file header
      out.u32(0x04034b50);
      out.u16(20);              // version needed
      out.u16(0x0800);          // UTF-8 filename flag
      out.u16(0);               // method: store
      out.u16(stamp.time);
      out.u16(stamp.date);
      out.u32(entry.crc);
      out.u32(entry.data.length);
      out.u32(entry.data.length);
      out.u16(entry.name.length);
      out.u16(0);
      out.push(entry.name);
      out.push(entry.data);

      central.u32(0x02014b50);
      central.u16(20);          // version made by
      central.u16(20);          // version needed
      central.u16(0x0800);
      central.u16(0);
      central.u16(stamp.time);
      central.u16(stamp.date);
      central.u32(entry.crc);
      central.u32(entry.data.length);
      central.u32(entry.data.length);
      central.u16(entry.name.length);
      central.u16(0);           // extra length
      central.u16(0);           // comment length
      central.u16(0);           // disk number start
      central.u16(0);           // internal attrs
      central.u32(0);           // external attrs
      central.u32(localOffset);
      central.push(entry.name);
      centralEntries.push(entry);
    });

    var centralOffset = out.length;
    var centralBytes = central.result();
    out.push(centralBytes);
    // End of central directory
    out.u32(0x06054b50);
    out.u16(0);
    out.u16(0);
    out.u16(entries.length);
    out.u16(entries.length);
    out.u32(centralBytes.length);
    out.u32(centralOffset);
    out.u16(0);
    return out.result();
  }

  return { buildZip: buildZip, crc32: crc32 };
});

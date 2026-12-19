/**
 * 鼓谱工坊 · 纯 JavaScript 多页 A4 PDF 生成器
 *
 * 将一组完整 JPEG（DCTDecode）分别作为一个图像 XObject 嵌入 PDF 1.4，
 * 每张 JPEG 对应一页 A4（默认 595.28 × 841.89 pt）。
 * 不依赖任何第三方库、Node 原生模块、字体、网络或 Canvas API，浏览器离线可用。
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.ScorePdf = factory();
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  var A4_WIDTH_PT = 595.28;
  var A4_HEIGHT_PT = 841.89;

  function asciiBytes(text) {
    var source = String(text);
    var bytes = new Uint8Array(source.length);
    for (var i = 0; i < source.length; i++) bytes[i] = source.charCodeAt(i) & 0xff;
    return bytes;
  }

  function toUint8Array(data) {
    if (data instanceof Uint8Array) return data;
    if (typeof ArrayBuffer !== 'undefined' && data instanceof ArrayBuffer) return new Uint8Array(data);
    if (data && data.buffer && typeof data.byteLength === 'number') {
      return new Uint8Array(data.buffer, data.byteOffset || 0, data.byteLength);
    }
    if (Array.isArray(data)) return new Uint8Array(data);
    throw new TypeError('JPEG 数据必须是 Uint8Array、ArrayBuffer 或字节数组。');
  }

  function concatChunks(chunks) {
    var total = 0;
    var i;
    for (i = 0; i < chunks.length; i++) total += chunks[i].length;
    var result = new Uint8Array(total);
    var offset = 0;
    for (i = 0; i < chunks.length; i++) {
      result.set(chunks[i], offset);
      offset += chunks[i].length;
    }
    return result;
  }

  function pad10(value) {
    return ('0000000000' + value).slice(-10);
  }

  function formatNumber(value) {
    return String(Math.round(Number(value) * 10000) / 10000);
  }

  function isJpeg(jpeg) {
    return jpeg.length > 4 && jpeg[0] === 0xff && jpeg[1] === 0xd8;
  }

  /**
   * 多页 PDF：每页嵌入一张 JPEG，页面尺寸默认 A4。
   * @param {Array<Uint8Array|ArrayBuffer>} jpegPages 每页一张 JPEG
   * @param {{width?:number,height?:number,pageWidth?:number,pageHeight?:number}} [options]
   * @returns {Uint8Array}
   */
  function buildJpegPdfPages(jpegPages, options) {
    if (!Array.isArray(jpegPages) || jpegPages.length === 0) {
      throw new TypeError('PDF 生成失败：至少需要一页 JPEG 图片。');
    }
    var opts = options || {};
    var width = Math.round(opts.width == null ? 2480 : Number(opts.width));
    var height = Math.round(opts.height == null ? 3508 : Number(opts.height));
    var pageWidth = opts.pageWidth == null ? A4_WIDTH_PT : Number(opts.pageWidth);
    var pageHeight = opts.pageHeight == null ? A4_HEIGHT_PT : Number(opts.pageHeight);
    if (!(width > 0) || !(height > 0)) throw new TypeError('JPEG 尺寸必须为正整数。');
    if (!(pageWidth > 0) || !(pageHeight > 0)) throw new TypeError('PDF 页面尺寸必须为正数。');

    var images = jpegPages.map(function (data, index) {
      var bytes = toUint8Array(data);
      if (!isJpeg(bytes)) {
        throw new TypeError('PDF 生成失败：第 ' + (index + 1) + ' 页不是有效的 JPEG（缺少 SOI 标记）。');
      }
      return bytes;
    });

    var pageCount = images.length;
    var objectCount = 2 + pageCount * 3;
    var chunks = [];
    var byteLength = 0;
    var offsets = [];

    function push(bytes) {
      chunks.push(bytes);
      byteLength += bytes.length;
    }

    function addObject(id, dictionary, streamBytes) {
      offsets[id] = byteLength;
      push(asciiBytes(id + ' 0 obj\n' + dictionary + '\n'));
      if (streamBytes) {
        push(asciiBytes('stream\n'));
        if (streamBytes instanceof Uint8Array) push(streamBytes);
        else push(asciiBytes(streamBytes));
        push(asciiBytes('\nendstream\n'));
      }
      push(asciiBytes('endobj\n'));
    }

    push(asciiBytes('%PDF-1.4\n'));
    push(new Uint8Array([0x25, 0xe2, 0xe3, 0xcf, 0xd3, 0x0a]));

    addObject(1, '<< /Type /Catalog /Pages 2 0 R >>');
    var kids = [];
    for (var i = 0; i < pageCount; i++) kids.push((3 + i * 3) + ' 0 R');
    addObject(2, '<< /Type /Pages /Kids [' + kids.join(' ') + '] /Count ' + pageCount + ' >>');

    var pageRefs = [];
    for (var p = 0; p < pageCount; p++) {
      var pageId = 3 + p * 3;
      var imageId = pageId + 1;
      var contentId = pageId + 2;
      var jpeg = images[p];
      pageRefs.push(pageId + ' 0 R');
      addObject(pageId,
        '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' +
        formatNumber(pageWidth) + ' ' + formatNumber(pageHeight) +
        '] /Resources << /XObject << /Im0 ' + imageId + ' 0 R >> /ProcSet [/PDF /ImageC] >>' +
        ' /Contents ' + contentId + ' 0 R >>');
      addObject(imageId,
        '<< /Type /XObject /Subtype /Image /Width ' + width + ' /Height ' + height +
        ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ' +
        jpeg.length + ' >>',
        jpeg);
      var content = 'q\n' + formatNumber(pageWidth) + ' 0 0 ' + formatNumber(pageHeight) +
        ' 0 0 cm\n/Im0 Do\nQ\n';
      var contentBytes = asciiBytes(content);
      addObject(contentId, '<< /Length ' + contentBytes.length + ' >>', contentBytes);
    }

    var xrefOffset = byteLength;
    var xref = 'xref\n0 ' + (objectCount + 1) + '\n0000000000 65535 f \n';
    for (var objectId = 1; objectId <= objectCount; objectId++) {
      xref += pad10(offsets[objectId]) + ' 00000 n \n';
    }
    xref += 'trailer\n<< /Size ' + (objectCount + 1) + ' /Root 1 0 R >>\nstartxref\n' +
      xrefOffset + '\n%%EOF\n';
    push(asciiBytes(xref));
    return concatChunks(chunks);
  }

  /**
   * 单页便捷入口，保留原有 API。
   */
  function buildJpegPdf(jpegData, options) {
    return buildJpegPdfPages([jpegData], options);
  }

  return {
    A4_WIDTH_PT: A4_WIDTH_PT,
    A4_HEIGHT_PT: A4_HEIGHT_PT,
    buildJpegPdf: buildJpegPdf,
    buildJpegPdfPages: buildJpegPdfPages
  };
});

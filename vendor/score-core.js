/**
 * 鼓谱工坊 · 离线 HTML 应用的曲谱数据与 A4 排版核心
 *
 * 本文件不依赖 DOM、Canvas、网络或任何第三方库，可在浏览器与 Node.js 中运行。
 *
 * 坐标约定：
 * - gapAfter 与 beat.x 使用「相对行宽的千分比坐标」，行宽为 1000。
 * - 导出排版使用 A4 逻辑像素（794 × 1122.514…），与最终像素（2480 × 3508）解耦。
 *
 * 数据扩展（向后兼容核心字段）：
 * - line.style: null 或 { lyricColor, beatColor, lyricFontSize, beatFontSize }，单行独立样式。
 * - pagination.rowsPerPage: 每页最多容纳的完整行数。
 * - beat.parts: 可选来源记录 [{ paletteId, symbol }]，用于删除待选符号时精确移除对应鼓点。
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.ScoreCore = factory();
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  var PAGE_WIDTH = 794;
  var PAGE_HEIGHT = PAGE_WIDTH * 297 / 210;
  var ROW_UNITS = 1000;
  var EXPORT_WIDTH = 2480;
  var EXPORT_HEIGHT = 3508;

  var DEFAULT_GAP = 12;
  var MIN_GAP = 4;
  var MIN_LAYOUT_SCALE = 0.2;
  var MIN_LYRIC_PX = 7.5;
  var MIN_BEAT_PX = 6.5;

  var MAX_LINES = 300;
  var MAX_CHARS_PER_LINE = 160;
  var MAX_BEATS_PER_LINE = 120;
  var MAX_PALETTE_SIZE = 40;
  var MAX_SYMBOL_CHARS = 12;
  var MAX_BEAT_SYMBOL_CHARS = 30;
  var MAX_TITLE_CHARS = 24;
  var MAX_CREDIT_CHARS = 24;

  var LYRIC_FONT_MIN = 10;
  var LYRIC_FONT_MAX = 50;
  var BEAT_FONT_MIN = 8;
  var BEAT_FONT_MAX = 30;

  var DEFAULT_ROWS_PER_PAGE = 24;
  var MIN_ROWS_PER_PAGE = 4;
  var MAX_ROWS_PER_PAGE = 40;

  var CONTENT_TOP = 160;
  var CONTENT_BOTTOM = 1070;
  var TITLE_BASELINE = 108;
  var CREDIT_BASELINE = 50;
  var TITLE_SIZE = 36;
  var CREDIT_SIZE = 10.5;
  var FOOTER_SIZE = 9.5;
  var FOOTER_BASELINE = PAGE_HEIGHT - 36;
  var DOUBLE_MARGIN_X = 58;
  var SINGLE_MARGIN_X = 72;
  var DOUBLE_COLUMN_GAP = 40;

  var FONT_STACKS = {
    title: '"Songti SC", "STSong", "Noto Serif SC", "Source Han Serif SC", "SimSun", serif',
    credit: '"PingFang SC", "Noto Sans SC", "Microsoft YaHei", sans-serif',
    lyric: '"PingFang SC", "Noto Sans SC", "Microsoft YaHei", sans-serif',
    beat: '"Times New Roman", "Liberation Serif", "Noto Serif", serif'
  };

  // 更高饱和度的预设批次；全部都能在白底上达到可读的深色对比度（不使用浅黄/纯黄）。
  var COLOR_PRESETS = [
    '#000000', '#047857', '#c2410c', '#0f766e',
    '#1d4ed8', '#7e22ce', '#be123c', '#4d7c0f'
  ];

  // 首次打开 / 新建空白时的默认待选鼓点；谱面歌词、鼓点行仍全部为空。
  var DEFAULT_PALETTE_SYMBOLS = ['B', 'b', 'S', 's', 'T'];

  var DEFAULT_SETTINGS = {
    lyricColor: '#000000',
    beatColor: '#000000',
    lyricFontSize: 36,
    beatFontSize: 14,
    exportLayout: 'double',
    credit: ''
  };

  var DEFAULT_PAGINATION = { rowsPerPage: DEFAULT_ROWS_PER_PAGE };

  var uidCounter = 0;

  function uid(prefix) {
    uidCounter = (uidCounter + 1) % 1679616;
    return (prefix || 'id') + '_' + Date.now().toString(36) + '_' +
      uidCounter.toString(36) + Math.floor(Math.random() * 1296).toString(36);
  }

  function clamp(value, min, max) {
    return Math.min(max, Math.max(min, value));
  }

  function round(value, digits) {
    var factor = Math.pow(10, digits == null ? 2 : digits);
    return Math.round((Number(value) + Number.EPSILON) * factor) / factor;
  }

  function clone(value) {
    return JSON.parse(JSON.stringify(value));
  }

  function toChars(value) {
    var text = String(value == null ? '' : value);
    if (typeof Array.from === 'function') return Array.from(text);
    return text.split('');
  }

  function normalizeSpace(value) {
    return String(value == null ? '' : value).replace(/\s+/g, ' ').trim();
  }

  function truncateChars(value, max) {
    return toChars(value).slice(0, max).join('');
  }

  function normalizeLyricText(value) {
    return normalizeSpace(value);
  }

  // 行首留白：与 gapAfter 一样使用相对行宽的千分单位；用于拖动首字时的整行后缀位移。
  function normalizeLeadGap(value) {
    var number = Number(value);
    if (!isFinite(number) || number <= 0) return 0;
    return clamp(Math.round(number), 0, ROW_UNITS);
  }

  function sanitizeColor(value, fallback) {
    var text = String(value == null ? '' : value).trim();
    if (/^#[0-9a-fA-F]{3}$/.test(text)) {
      text = '#' + text.charAt(1) + text.charAt(1) +
        text.charAt(2) + text.charAt(2) + text.charAt(3) + text.charAt(3);
    }
    if (/^#[0-9a-fA-F]{6}$/.test(text)) return text.toLowerCase();
    return fallback || '#000000';
  }

  function isValidColor(value) {
    var text = String(value == null ? '' : value).trim();
    return /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(text);
  }

  // 空标题是合法状态：首次打开与未填写标题时不显示默认内容。
  function normalizeTitle(value) {
    return truncateChars(normalizeSpace(value), MAX_TITLE_CHARS);
  }

  function normalizeCredit(value) {
    return truncateChars(normalizeSpace(value), MAX_CREDIT_CHARS);
  }

  function normalizeFontSize(value, min, max, fallback) {
    var number = Number(value);
    if (!isFinite(number) || number <= 0) return fallback;
    return clamp(Math.round(number), min, max);
  }

  function normalizeSettings(raw) {
    var src = raw && typeof raw === 'object' ? raw : {};
    return {
      lyricColor: sanitizeColor(src.lyricColor, DEFAULT_SETTINGS.lyricColor),
      beatColor: sanitizeColor(src.beatColor, DEFAULT_SETTINGS.beatColor),
      lyricFontSize: normalizeFontSize(src.lyricFontSize, LYRIC_FONT_MIN, LYRIC_FONT_MAX, DEFAULT_SETTINGS.lyricFontSize),
      beatFontSize: normalizeFontSize(src.beatFontSize, BEAT_FONT_MIN, BEAT_FONT_MAX, DEFAULT_SETTINGS.beatFontSize),
      exportLayout: src.exportLayout === 'single' ? 'single' : 'double',
      credit: normalizeCredit(src.credit)
    };
  }

  function normalizePagination(raw) {
    var src = raw && typeof raw === 'object' ? raw : {};
    var rows = Number(src.rowsPerPage);
    if (!isFinite(rows) || rows <= 0) rows = DEFAULT_ROWS_PER_PAGE;
    return { rowsPerPage: clamp(Math.round(rows), MIN_ROWS_PER_PAGE, MAX_ROWS_PER_PAGE) };
  }

  /**
   * 单行独立样式。任意字段缺失或非法时该字段退回 null（在渲染时跟随全局）。
   * 空对象会被规范化为 null。
   */
  function normalizeLineStyle(raw) {
    if (!raw || typeof raw !== 'object') return null;
    var style = {};
    if (raw.lyricColor != null && isValidColor(raw.lyricColor)) style.lyricColor = sanitizeColor(raw.lyricColor, '#000000');
    if (raw.beatColor != null && isValidColor(raw.beatColor)) style.beatColor = sanitizeColor(raw.beatColor, '#000000');
    var lyric = Number(raw.lyricFontSize);
    if (isFinite(lyric) && lyric > 0) style.lyricFontSize = clamp(Math.round(lyric), LYRIC_FONT_MIN, LYRIC_FONT_MAX);
    var beat = Number(raw.beatFontSize);
    if (isFinite(beat) && beat > 0) style.beatFontSize = clamp(Math.round(beat), BEAT_FONT_MIN, BEAT_FONT_MAX);
    return Object.keys(style).length ? style : null;
  }

  function createDefaultSettings() {
    return clone(DEFAULT_SETTINGS);
  }

  function createDefaultPagination() {
    return clone(DEFAULT_PAGINATION);
  }

  /**
   * 待选鼓点符号校验：不限制字符类型，只要求去空白后非空且不超过 12 个字符。
   * 返回规范化后的文本；首尾空白会被去掉，连续空白折叠为一个空格。
   */
  function validateSymbol(value) {
    var text = normalizeSpace(value);
    if (!text) return { ok: false, symbol: '', error: '请输入非空鼓点符号。' };
    var length = toChars(text).length;
    if (length > MAX_SYMBOL_CHARS) {
      return {
        ok: false, symbol: '',
        error: '鼓点符号最多 ' + MAX_SYMBOL_CHARS + ' 个字符（当前 ' + length + ' 个）。'
      };
    }
    return { ok: true, symbol: text, error: '' };
  }

  function isPaletteSymbol(value) {
    return validateSymbol(value).ok;
  }

  /**
   * 已放到谱面中的鼓点文本上限稍大（30 字符），给“连写”留出组合空间。
   * 同样不限制字符类型。
   */
  function normalizeBeatSymbol(value) {
    var text = normalizeSpace(value);
    if (!text) return '';
    if (toChars(text).length > MAX_BEAT_SYMBOL_CHARS) return '';
    return text;
  }

  function isBeatSymbol(value) {
    return normalizeBeatSymbol(value) !== '';
  }

  function splitChars(text, oldChars) {
    var clean = truncateChars(normalizeLyricText(text), MAX_CHARS_PER_LINE);
    var chars = toChars(clean);
    var previous = Array.isArray(oldChars) ? oldChars : [];
    return chars.map(function (char, index) {
      var old = previous[index];
      var reusable = old && old.char === char;
      var oldGap = reusable ? Number(old.gapAfter) : NaN;
      var gapAfter = isFinite(oldGap) ? clamp(Math.round(oldGap), MIN_GAP, ROW_UNITS) : DEFAULT_GAP;
      return {
        id: reusable && old.id ? old.id : uid('c'),
        char: char,
        gapAfter: gapAfter
      };
    });
  }

  function createLine(lyricText, id) {
    return {
      id: id || uid('line'),
      lyricText: truncateChars(normalizeLyricText(lyricText || ''), MAX_CHARS_PER_LINE),
      lyricChars: splitChars(lyricText || '', []),
      beats: [],
      leadGap: 0,
      style: null
    };
  }

  function setLineLyric(line, lyricText) {
    var clean = truncateChars(normalizeLyricText(lyricText), MAX_CHARS_PER_LINE);
    return Object.assign({}, line, {
      id: line.id || uid('line'),
      lyricText: clean,
      lyricChars: splitChars(clean, line.lyricChars || []),
      beats: (line.beats || []).slice(),
      leadGap: normalizeLeadGap(line.leadGap),
      style: line.style ? clone(line.style) : null
    });
  }

  function normalizeBeatParts(rawParts, symbol) {
    if (!Array.isArray(rawParts) || !rawParts.length) return null;
    var parts = [];
    for (var i = 0; i < rawParts.length && parts.length < 80; i++) {
      var item = rawParts[i];
      if (!item || typeof item !== 'object') return null;
      var partSymbol = String(item.symbol == null ? '' : item.symbol);
      if (!partSymbol || toChars(partSymbol).length > MAX_SYMBOL_CHARS) return null;
      parts.push({
        paletteId: typeof item.paletteId === 'string' && item.paletteId ? item.paletteId : null,
        symbol: partSymbol
      });
    }
    if (!parts.length || parts.map(function (part) { return part.symbol; }).join('') !== symbol) return null;
    return parts;
  }

  function normalizeLine(raw, index) {
    if (!raw || typeof raw !== 'object') return null;
    var lineId = typeof raw.id === 'string' && raw.id ? raw.id : 'line_' + (index + 1);

    var rawChars = Array.isArray(raw.lyricChars) ? raw.lyricChars : null;
    var charText = rawChars ? rawChars.map(function (item) {
      return item && item.char != null ? toChars(item.char)[0] || '' : '';
    }).join('') : '';
    var text = truncateChars(normalizeLyricText(charText || raw.lyricText || ''), MAX_CHARS_PER_LINE);

    var lyricChars;
    if (rawChars && rawChars.length) {
      lyricChars = toChars(text).map(function (char, charIndex) {
        var old = rawChars[charIndex] || {};
        var gap = Number(old.gapAfter);
        if (!isFinite(gap)) gap = DEFAULT_GAP;
        return {
          id: typeof old.id === 'string' && old.id ? old.id : lineId + '_c_' + (charIndex + 1),
          char: char,
          gapAfter: clamp(Math.round(gap), MIN_GAP, ROW_UNITS)
        };
      });
    } else {
      lyricChars = splitChars(text, []);
    }

    var seenBeatIds = {};
    var beats = [];
    if (Array.isArray(raw.beats)) {
      raw.beats.slice(0, MAX_BEATS_PER_LINE).forEach(function (item) {
        if (!item || typeof item !== 'object') return;
        var symbol = normalizeBeatSymbol(item.symbol);
        if (!symbol) return;
        var x = Number(item.x);
        if (!isFinite(x)) x = 0;
        var beatId = typeof item.id === 'string' && item.id && !seenBeatIds[item.id]
          ? item.id
          : lineId + '_b_' + uid('x');
        seenBeatIds[beatId] = true;
        var beat = { id: beatId, symbol: symbol, x: round(clamp(x, 0, ROW_UNITS), 1) };
        var parts = normalizeBeatParts(item.parts, symbol);
        if (parts) beat.parts = parts;
        // 重要：保留原数组顺序（插入顺序），不要按 x 自动排序。
        beats.push(beat);
      });
    }

    return {
      id: lineId,
      lyricText: lyricChars.map(function (item) { return item.char; }).join(''),
      lyricChars: lyricChars,
      beats: beats,
      leadGap: normalizeLeadGap(raw.leadGap),
      style: normalizeLineStyle(raw.style)
    };
  }

  function normalizePalette(rawPalette) {
    var source = Array.isArray(rawPalette) ? rawPalette : [];
    var result = [];
    var seen = {};
    source.forEach(function (item) {
      var rawSymbol = item && typeof item === 'object' ? item.symbol : item;
      var check = validateSymbol(rawSymbol);
      if (!check.ok || seen[check.symbol] || result.length >= MAX_PALETTE_SIZE) return;
      seen[check.symbol] = true;
      result.push({
        id: item && typeof item === 'object' && typeof item.id === 'string' && item.id ? item.id : 'p_' + uid('x'),
        symbol: check.symbol
      });
    });
    return result;
  }

  function normalizeScore(raw) {
    if (!raw || typeof raw !== 'object' || !Array.isArray(raw.lines)) return null;
    var lines = [];
    var usedLineIds = {};
    raw.lines.slice(0, MAX_LINES).forEach(function (item, index) {
      var line = normalizeLine(item, index);
      if (!line) return;
      if (usedLineIds[line.id]) line.id = line.id + '_' + uid('l');
      usedLineIds[line.id] = true;
      lines.push(line);
    });
    return {
      title: normalizeTitle(raw.title),
      settings: normalizeSettings(raw.settings),
      pagination: normalizePagination(raw.pagination),
      lines: lines,
      palette: normalizePalette(raw.palette)
    };
  }

  /**
   * 首次打开或“新建空白”使用：一个空白编辑行、空标题、空鼓点；待选区仅含 B b S s T。
   */
  function createBlankScore() {
    var palette = DEFAULT_PALETTE_SYMBOLS.map(function (symbol) {
      return { id: uid('p'), symbol: symbol };
    });
    return {
      title: '',
      settings: createDefaultSettings(),
      pagination: createDefaultPagination(),
      lines: [createLine('')],
      palette: palette
    };
  }

  function hasScoreContent(score) {
    if (!score) return false;
    if (normalizeSpace(score.title)) return true;
    // 默认待选符号 B b S s T 本身不算“已有内容”；用户删除/新增/改动待选之后才算。
    var palette = Array.isArray(score.palette) ? score.palette : [];
    if (palette.length !== DEFAULT_PALETTE_SYMBOLS.length) return true;
    for (var i = 0; i < palette.length; i++) {
      if (!palette[i] || palette[i].symbol !== DEFAULT_PALETTE_SYMBOLS[i]) return true;
    }
    return (score.lines || []).some(function (line) {
      return (line.lyricChars && line.lyricChars.length > 0) || (line.beats && line.beats.length > 0);
    });
  }

  /**
   * 单行最终生效样式：字段级覆盖 > 全局设置。未设置的行返回全局值。
   */
  function resolveLineStyle(line, settings) {
    var global = normalizeSettings(settings);
    var style = line && line.style && typeof line.style === 'object' ? line.style : null;
    var custom = !!(style && Object.keys(style).length);
    return {
      lyricColor: style && isValidColor(style.lyricColor) ? sanitizeColor(style.lyricColor, global.lyricColor) : global.lyricColor,
      beatColor: style && isValidColor(style.beatColor) ? sanitizeColor(style.beatColor, global.beatColor) : global.beatColor,
      lyricFontSize: style && isFinite(Number(style.lyricFontSize)) && Number(style.lyricFontSize) > 0
        ? clamp(Math.round(Number(style.lyricFontSize)), LYRIC_FONT_MIN, LYRIC_FONT_MAX)
        : global.lyricFontSize,
      beatFontSize: style && isFinite(Number(style.beatFontSize)) && Number(style.beatFontSize) > 0
        ? clamp(Math.round(Number(style.beatFontSize)), BEAT_FONT_MIN, BEAT_FONT_MAX)
        : global.beatFontSize,
      isCustom: custom
    };
  }

  function addPaletteSymbol(score, rawSymbol) {
    var check = validateSymbol(rawSymbol);
    if (!check.ok) return { ok: false, error: check.error };
    var palette = score && Array.isArray(score.palette) ? score.palette : [];
    if (palette.some(function (item) { return item.symbol === check.symbol; })) {
      return { ok: false, error: '这个符号已经在待选区了。' };
    }
    if (palette.length >= MAX_PALETTE_SIZE) {
      return { ok: false, error: '待选符号最多保留 ' + MAX_PALETTE_SIZE + ' 个。' };
    }
    return {
      ok: true,
      symbol: check.symbol,
      palette: palette.concat([{ id: uid('p'), symbol: check.symbol }])
    };
  }

  function rebuildLineWithBeats(line, beats) {
    return Object.assign({}, line, { beats: beats.slice() });
  }

  /**
   * 删除一个待选符号，并移除/从连写词组中剥离由它贡献的鼓点。
   * - 新数据：根据 beat.parts[].paletteId 精确删除。
   * - 旧数据（没有 parts）：单字符待选符号会按字符剥离旧词组；多字符仅精确匹配整个 beat.symbol。
   * 不修改传入的 score。返回值中的 counts 用于删除前的警告提示。
   */
  function removePaletteSymbol(score, paletteId) {
    var palette = score && Array.isArray(score.palette) ? score.palette : [];
    var paletteItem = palette.filter(function (item) { return item.id === paletteId; })[0];
    if (!paletteItem) {
      return { removed: false, score: score, paletteItem: null, affectedLines: 0, affectedBeats: 0, removedOccurrences: 0 };
    }
    var affectedLineMap = {};
    var affectedBeats = 0;
    var removedOccurrences = 0;

    var lines = (score.lines || []).map(function (line, lineIndex) {
      var changed = false;
      var nextBeats = [];
      (line.beats || []).forEach(function (beat) {
        var parts = Array.isArray(beat.parts) && beat.parts.length ? beat.parts : null;
        if (parts) {
          var kept = [];
          var removedHere = 0;
          parts.forEach(function (part) {
            if (part.paletteId === paletteId) removedHere += 1;
            else kept.push({ paletteId: part.paletteId == null ? null : part.paletteId, symbol: part.symbol });
          });
          if (removedHere > 0) {
            changed = true;
            affectedBeats += 1;
            removedOccurrences += removedHere;
            affectedLineMap[lineIndex] = true;
            if (kept.length) {
              nextBeats.push(Object.assign({}, beat, {
                symbol: kept.map(function (part) { return part.symbol; }).join(''),
                parts: kept
              }));
            }
            // kept 为空：整个鼓点项被删除
          } else {
            nextBeats.push(beat);
          }
          return;
        }

        var paletteChars = toChars(paletteItem.symbol);
        var singleCharLegacy = paletteChars.length === 1 && beat.symbol.indexOf(paletteItem.symbol) >= 0;
        var exact = beat.symbol === paletteItem.symbol;
        if (singleCharLegacy) {
          changed = true;
          affectedBeats += 1;
          affectedLineMap[lineIndex] = true;
          var pieces = beat.symbol.split(paletteItem.symbol);
          removedOccurrences += pieces.length - 1;
          var remaining = pieces.join('');
          if (remaining) nextBeats.push(Object.assign({}, beat, { symbol: remaining }));
        } else if (exact) {
          changed = true;
          affectedBeats += 1;
          removedOccurrences += 1;
          affectedLineMap[lineIndex] = true;
        } else {
          nextBeats.push(beat);
        }
      });
      return changed ? rebuildLineWithBeats(line, nextBeats) : line;
    });

    return {
      removed: true,
      paletteItem: paletteItem,
      affectedLines: Object.keys(affectedLineMap).length,
      affectedBeats: affectedBeats,
      removedOccurrences: removedOccurrences,
      score: Object.assign({}, score, {
        palette: palette.filter(function (item) { return item.id !== paletteId; }),
        lines: lines
      })
    };
  }

  function getPaletteUsage(score, paletteId) {
    var result = removePaletteSymbol(score, paletteId);
    return {
      found: result.removed,
      affectedLines: result.affectedLines,
      affectedBeats: result.affectedBeats,
      removedOccurrences: result.removedOccurrences
    };
  }

  var GLYPH_WIDTH_EM = {
    ' ': 0.25, 'A': 0.722, 'B': 0.667, 'C': 0.722, 'D': 0.722, 'E': 0.611,
    'F': 0.611, 'G': 0.778, 'H': 0.722, 'I': 0.333, 'J': 0.389, 'K': 0.722,
    'L': 0.611, 'M': 0.889, 'N': 0.722, 'O': 0.778, 'P': 0.667, 'Q': 0.778,
    'R': 0.722, 'S': 0.556, 'T': 0.611, 'U': 0.722, 'V': 0.722, 'W': 0.944,
    'X': 0.722, 'Y': 0.722, 'Z': 0.611,
    'a': 0.444, 'b': 0.5, 'c': 0.444, 'd': 0.5, 'e': 0.444, 'f': 0.333,
    'g': 0.5, 'h': 0.5, 'i': 0.278, 'j': 0.278, 'k': 0.5, 'l': 0.278,
    'm': 0.778, 'n': 0.5, 'o': 0.5, 'p': 0.5, 'q': 0.5, 'r': 0.333,
    's': 0.389, 't': 0.278, 'u': 0.5, 'v': 0.5, 'w': 0.722, 'x': 0.5,
    'y': 0.5, 'z': 0.444,
    '0': 0.5, '1': 0.5, '2': 0.5, '3': 0.5, '4': 0.5,
    '5': 0.5, '6': 0.5, '7': 0.5, '8': 0.5, '9': 0.5
  };

  function estimateTextWidth(text, fontSize, kind) {
    var chars = toChars(text);
    var total = 0;
    chars.forEach(function (char) {
      if (Object.prototype.hasOwnProperty.call(GLYPH_WIDTH_EM, char)) {
        total += GLYPH_WIDTH_EM[char];
      } else if (/^[\u0000-\u00ff]$/.test(char)) {
        total += 0.56;
      } else {
        total += 1;
      }
    });
    if (kind === 'lyric') total *= 1.02;
    return total * fontSize;
  }

  function fontFor(kind, size) {
    var px = Math.round(Number(size) * 100) / 100;
    if (kind === 'title') return '700 ' + px + 'px ' + FONT_STACKS.title;
    if (kind === 'beat') return '400 ' + px + 'px ' + FONT_STACKS.beat;
    return '400 ' + px + 'px ' + FONT_STACKS.lyric;
  }

  function measureTextSafe(measure, kind, text, size) {
    var width = Number(measure(kind, text, size));
    if (!isFinite(width) || width < 0) return 0;
    return width;
  }

  /**
   * 鼓点几何信息始终按左边界排序返回，供碰撞/连写/空位搜索使用。
   * 原始 line.beats 数组的插入顺序不受影响。
   */
  function getBeatGeometry(line, measure) {
    var entries = (line.beats || []).map(function (beat, index) {
      var width = Math.max(0.01, Number(measure(beat.symbol)) || 0);
      return { beat: beat, index: index, left: beat.x, right: beat.x + width, width: width };
    });
    entries.sort(function (a, b) {
      if (a.left !== b.left) return a.left - b.left;
      return a.index - b.index;
    });
    return entries;
  }

  function findNearestFreeX(desiredX, width, others, gap) {
    var spacing = gap == null ? 3 : gap;
    var maxX = ROW_UNITS - width;
    if (!(width > 0) || maxX < -0.0001) return null;
    var desired = clamp(Number(desiredX) || 0, 0, maxX);
    var list = (others || []).map(function (item) { return { left: item.left, right: item.right }; });

    function collides(x) {
      for (var i = 0; i < list.length; i++) {
        if (x < list[i].right + spacing - 0.001 && x + width > list[i].left - spacing + 0.001) return true;
      }
      return false;
    }

    if (!collides(desired)) return desired;
    var candidates = [0, Math.max(0, maxX)];
    list.forEach(function (item) {
      candidates.push(item.left - spacing - width);
      candidates.push(item.right + spacing);
    });
    var best = null;
    var bestDistance = Infinity;
    candidates.forEach(function (candidate) {
      if (!isFinite(candidate) || candidate < -0.001 || candidate > maxX + 0.001) return;
      var x = clamp(candidate, 0, maxX);
      if (collides(x)) return;
      var distance = Math.abs(x - desired);
      if (distance < bestDistance - 0.0001 || (Math.abs(distance - bestDistance) <= 0.0001 && x < best)) {
        best = x;
        bestDistance = distance;
      }
    });
    return best;
  }

  /**
   * 将待选符号放到一行鼓点中；centerX 是希望符号中心所在的千分比坐标。
   * - 空白处：以落点为中心插入，并吸附到最近不重叠空位；新鼓点追加到数组末尾，保持选择/插入顺序。
   * - 已有鼓点上：把整段符号文本插入最近字符/词段边界，生成一个连写词组（同一项）。
   * 所有已有项的数组顺序保持不变，绝不自动按 x 重排。
   */
  function insertBeatSymbol(line, symbol, centerX, measure, options) {
    var opts = options || {};
    var normalizedSymbol = normalizeBeatSymbol(symbol);
    if (!normalizedSymbol) {
      return { action: 'rejected', line: line, message: '鼓点符号为空或过长，无法放置。' };
    }
    symbol = normalizedSymbol;
    var measureFn = typeof measure === 'function'
      ? measure
      : function (text) { return estimateTextWidth(text, 16, 'beat'); };
    var newSymbolWidth = Number(measureFn(symbol));
    if (!(newSymbolWidth > 0) || newSymbolWidth >= ROW_UNITS) {
      return { action: 'rejected', line: line, message: '鼓点太宽，无法放入鼓点行。' };
    }
    var center = clamp(Number(centerX) || 0, 0, ROW_UNITS);
    var geometry = getBeatGeometry(line, measureFn);
    var tolerance = Math.min(7, newSymbolWidth * 0.35);
    var target = null;
    var bestDistance = Infinity;
    geometry.forEach(function (entry) {
      if (center >= entry.left - tolerance && center <= entry.right + tolerance) {
        var distance = Math.abs(center - (entry.left + entry.right) / 2);
        if (distance < bestDistance) {
          target = entry;
          bestDistance = distance;
        }
      }
    });

    if (target) {
      var oldBeat = target.beat;
      var parts;
      if (Array.isArray(oldBeat.parts) && oldBeat.parts.length) {
        parts = oldBeat.parts.map(function (part) { return { paletteId: part.paletteId == null ? null : part.paletteId, symbol: part.symbol }; });
      } else {
        parts = toChars(oldBeat.symbol).map(function (char) { return { paletteId: null, symbol: char }; });
      }
      var boundaries = [0];
      var acc = 0;
      parts.forEach(function (part) {
        acc += Number(measureFn(part.symbol)) || 0;
        boundaries.push(acc);
      });
      var relative = center - target.left;
      var insertionIndex = 0;
      var nearest = Infinity;
      boundaries.forEach(function (boundary, index) {
        var distance = Math.abs(boundary - relative);
        if (distance < nearest - 0.0001 || (Math.abs(distance - nearest) <= 0.0001 && index > insertionIndex)) {
          nearest = distance;
          insertionIndex = index;
        }
      });
      parts.splice(insertionIndex, 0, { paletteId: opts.paletteId || null, symbol: symbol });
      var mergedSymbol = parts.map(function (part) { return part.symbol; }).join('');
      if (toChars(mergedSymbol).length > MAX_BEAT_SYMBOL_CHARS) {
        return { action: 'rejected', line: line, message: '连写后的鼓点太长，请先移开一些符号或删除部分内容。' };
      }
      var mergedWidth = Number(measureFn(mergedSymbol));
      var others = geometry.filter(function (entry) { return entry.index !== target.index; });
      var mergedX = findNearestFreeX(target.left, mergedWidth, others, 3);
      if (mergedX == null || Math.abs(mergedX - target.left) > 24) {
        return { action: 'rejected', line: line, message: '这个位置放不下连写鼓点，请拖到旁边空位。' };
      }
      var mergedBeats = line.beats.map(function (beat, index) {
        if (index !== target.index) return beat;
        return Object.assign({}, beat, { symbol: mergedSymbol, x: round(mergedX, 1), parts: parts });
      });
      return {
        action: 'merged',
        line: rebuildLineWithBeats(line, mergedBeats),
        beatId: oldBeat.id,
        symbol: mergedSymbol
      };
    }

    var desiredX = center - newSymbolWidth / 2;
    var freeX = findNearestFreeX(desiredX, newSymbolWidth, geometry, 3);
    if (freeX == null) {
      return { action: 'rejected', line: line, message: '鼓点行太拥挤了，请先移开一些鼓点，或调小字号。' };
    }
    var newBeat = {
      id: uid('b'),
      symbol: symbol,
      x: round(freeX, 1),
      parts: [{ paletteId: opts.paletteId || null, symbol: symbol }]
    };
    // 追加到末尾 = 保留插入顺序；绝不按 x 重新排序。
    return {
      action: 'inserted',
      line: rebuildLineWithBeats(line, line.beats.concat([newBeat])),
      beatId: newBeat.id,
      symbol: symbol
    };
  }

  function moveBeat(line, beatId, desiredX, measure) {
    var measureFn = typeof measure === 'function'
      ? measure
      : function (text) { return estimateTextWidth(text, 16, 'beat'); };
    var geometry = getBeatGeometry(line, measureFn);
    var targetEntry = geometry.filter(function (entry) { return entry.beat.id === beatId; })[0];
    if (!targetEntry) return { line: line, moved: false };
    var others = geometry.filter(function (entry) { return entry.beat.id !== beatId; });
    var freeX = findNearestFreeX(desiredX, targetEntry.width, others, 3);
    if (freeX == null) return { line: line, moved: false };
    var roundedX = round(freeX, 1);
    if (Math.abs(roundedX - targetEntry.beat.x) < 0.05) return { line: line, moved: false };
    var beats = line.beats.map(function (beat) {
      if (beat.id !== beatId) return beat;
      return Object.assign({}, beat, { x: roundedX });
    });
    return { line: rebuildLineWithBeats(line, beats), moved: true };
  }

  function removeBeat(line, beatId) {
    var target = (line.beats || []).filter(function (beat) { return beat.id === beatId; })[0];
    if (!target) return { line: line, removed: false };
    return {
      line: rebuildLineWithBeats(line, line.beats.filter(function (beat) { return beat.id !== beatId; })),
      removed: true,
      beat: target
    };
  }

  /* =========================================================
     A4 多页排版
     ========================================================= */

  function getColumnGeometry(settings) {
    var doubleMode = settings.exportLayout !== 'single';
    var columnCount = doubleMode ? 2 : 1;
    var marginX = doubleMode ? DOUBLE_MARGIN_X : SINGLE_MARGIN_X;
    var columnGap = doubleMode ? DOUBLE_COLUMN_GAP : 0;
    var columnWidth = (PAGE_WIDTH - marginX * 2 - columnGap * (columnCount - 1)) / columnCount;
    return { doubleMode: doubleMode, columnCount: columnCount, marginX: marginX, columnGap: columnGap, columnWidth: columnWidth };
  }

  function chooseColumnSplit(baseHeights, baseGaps, n, columnCount) {
    if (columnCount !== 2) return n;
    if (n <= 0) return 0;
    var prefix = [0];
    for (var i = 0; i < n; i++) prefix.push(prefix[i] + baseHeights[i]);
    function heightOf(start, end) {
      if (end <= start) return 0;
      return prefix[end] - prefix[start] - baseGaps[end - 1];
    }
    var best = Math.ceil(n / 2);
    var bestMax = Infinity;
    for (var k = 0; k <= n; k++) {
      var hLeft = heightOf(0, k);
      var hRight = heightOf(k, n);
      var maxHeight = Math.max(hLeft, hRight);
      var distance = Math.abs(k - n / 2);
      var bestDistance = Math.abs(best - n / 2);
      if (maxHeight < bestMax - 0.000001 ||
        (Math.abs(maxHeight - bestMax) <= 0.000001 &&
          (distance < bestDistance - 0.000001 || (Math.abs(distance - bestDistance) <= 0.000001 && k > best)))) {
        best = k;
        bestMax = maxHeight;
      }
    }
    return best;
  }

  /**
   * 排布单页（lines 为该页的完整行）。buildDocument 会先按每页容量切片再调用它。
   * 返回 { ops, rows, columns, ... }，所有坐标均为 A4 逻辑像素。
   */
  function layoutPageLines(lines, title, rawSettings, measure, meta) {
    var settings = normalizeSettings(rawSettings);
    var info = meta || {};
    var pageIndex = info.pageIndex || 0;
    var pageCount = info.pageCount || 1;
    var startLineIndex = info.lineStartIndex || 0;
    var colGeo = getColumnGeometry(settings);
    var columnCount = colGeo.columnCount;
    var columnWidth = colGeo.columnWidth;
    var measureFn = typeof measure === 'function'
      ? measure
      : function (kind, text, size) { return estimateTextWidth(text, size, kind); };
    var availableHeight = CONTENT_BOTTOM - CONTENT_TOP;
    var n = lines.length;

    var lineMetrics = lines.map(function (line) {
      var style = resolveLineStyle(line, settings);
      var lf = style.lyricFontSize;
      var bf = style.beatFontSize;
      var charWidths = line.lyricChars.map(function (item) {
        return Math.max(0, measureTextSafe(measureFn, 'lyric', item.char, lf));
      });
      var glyphWidth = charWidths.reduce(function (sum, width) { return sum + width; }, 0);
      var leadGapUnits = normalizeLeadGap(line.leadGap) / ROW_UNITS;
      var gapUnits = leadGapUnits;
      line.lyricChars.forEach(function (item, index) {
        if (index < line.lyricChars.length - 1) gapUnits += clamp(Number(item.gapAfter) || 0, 0, ROW_UNITS) / ROW_UNITS;
      });
      var beatWidths = line.beats.map(function (beat) {
        return Math.max(0, measureTextSafe(measureFn, 'beat', beat.symbol, bf));
      });
      var lyricLineHeight = lf * 1.32;
      var beatLineHeight = bf * 1.36;
      var blockGap = lf * 0.84;
      return {
        style: style,
        lyricFontSize: lf,
        beatFontSize: bf,
        charWidths: charWidths,
        glyphWidth: glyphWidth,
        gapUnits: gapUnits,
        leadGapUnits: leadGapUnits,
        beatWidths: beatWidths,
        lyricLineHeight: lyricLineHeight,
        beatLineHeight: beatLineHeight,
        blockGap: blockGap,
        baseHeight: lyricLineHeight + beatLineHeight + blockGap,
        baseLyricBaselineOffset: lyricLineHeight * 0.76,
        baseBeatBaselineOffset: lyricLineHeight + beatLineHeight * 0.75
      };
    });

    var baseHeights = lineMetrics.map(function (item) { return item.baseHeight; });
    var baseGaps = lineMetrics.map(function (item) { return item.blockGap; });
    var split = chooseColumnSplit(baseHeights, baseGaps, n, columnCount);
    var columnRows = columnCount === 2 ? [split, n - split] : [n];

    function columnHeightAt(columnIndex, scale) {
      var count = columnRows[columnIndex] || 0;
      if (count <= 0) return 0;
      var first = columnIndex === 0 ? 0 : split;
      var last = first + count;
      var total = 0;
      for (var i = first; i < last; i++) total += baseHeights[i] * scale;
      total -= baseGaps[last - 1] * scale;
      return total;
    }

    function laneScaleAt(scale) {
      var k = scale;
      for (var i = 0; i < n; i++) {
        var metric = lineMetrics[i];
        k = Math.max(k, metric.glyphWidth * scale / columnWidth);
        for (var j = 0; j < lines[i].beats.length; j++) {
          var marginFactor = 1 - lines[i].beats[j].x / ROW_UNITS;
          if (marginFactor <= 0.000001) {
            if (metric.beatWidths[j] * scale > 0.0001) return Infinity;
          } else {
            k = Math.max(k, metric.beatWidths[j] * scale / (columnWidth * marginFactor));
          }
        }
      }
      return k;
    }

    function heightFits(scale) {
      for (var c = 0; c < columnCount; c++) {
        if (columnHeightAt(c, scale) > availableHeight + 0.04) return false;
      }
      return true;
    }

    function fits(scale) {
      return heightFits(scale) && laneScaleAt(scale) <= 1 + 1e-9;
    }

    var minLyric = settings.lyricFontSize;
    var minBeat = settings.beatFontSize;
    lineMetrics.forEach(function (metric) {
      if (metric.lyricFontSize < minLyric) minLyric = metric.lyricFontSize;
      if (metric.beatFontSize < minBeat) minBeat = metric.beatFontSize;
    });
    var minScale = Math.max(
      MIN_LAYOUT_SCALE,
      Math.min(1, MIN_LYRIC_PX / minLyric, MIN_BEAT_PX / minBeat)
    );
    var scale = null;
    for (var step = 0; step <= 100; step++) {
      var candidate = round(1 - step * 0.01, 2);
      if (candidate < minScale - 1e-9) break;
      if (fits(candidate)) {
        scale = candidate;
        break;
      }
    }
    var overflow = scale === null;
    if (overflow) {
      scale = Math.floor(minScale * 100 + 1e-9) / 100;
      if (scale < MIN_LAYOUT_SCALE) scale = MIN_LAYOUT_SCALE;
    }

    var computedLaneScale = laneScaleAt(scale);
    var laneScale = (!isFinite(computedLaneScale) || computedLaneScale > 1) ? 1 : computedLaneScale;
    var laneWidth = columnWidth * laneScale;
    var laneOffset = (columnWidth - laneWidth) / 2;

    var columns = [];
    for (var c = 0; c < columnCount; c++) {
      var colX = colGeo.marginX + c * (columnWidth + colGeo.columnGap);
      columns.push({
        index: c,
        x: colX,
        width: columnWidth,
        laneX: colX + laneOffset,
        laneWidth: laneWidth,
        laneOffset: laneOffset,
        rowCount: columnRows[c] || 0,
        top: CONTENT_TOP
      });
    }

    var ops = [];
    var titleText = normalizeTitle(title);
    var titleMaxWidth = PAGE_WIDTH - colGeo.marginX * 2;
    var titleSize = TITLE_SIZE;
    if (titleText) {
      var titleBaseWidth = Math.max(0.01, measureTextSafe(measureFn, 'title', titleText, TITLE_SIZE));
      if (titleBaseWidth > titleMaxWidth) titleSize = Math.floor(TITLE_SIZE * titleMaxWidth / titleBaseWidth * 100) / 100;
      if (titleSize < 16) {
        titleSize = 16;
        overflow = true;
      }
      ops.push({
        kind: 'title', text: titleText, x: round(PAGE_WIDTH / 2, 2), y: TITLE_BASELINE,
        font: fontFor('title', titleSize), color: settings.lyricColor, align: 'center', alpha: 1
      });
    }

    var creditSize = CREDIT_SIZE;
    if (settings.credit) {
      var creditMaxWidth = Math.max(180, columnWidth);
      var creditBaseWidth = measureTextSafe(measureFn, 'credit', settings.credit, CREDIT_SIZE);
      if (creditBaseWidth > creditMaxWidth) {
        creditSize = Math.max(7.5, Math.floor(CREDIT_SIZE * creditMaxWidth / creditBaseWidth * 100) / 100);
      }
      ops.push({
        kind: 'credit', text: settings.credit, x: round(PAGE_WIDTH - colGeo.marginX, 2), y: CREDIT_BASELINE,
        font: fontFor('credit', creditSize), color: settings.lyricColor, align: 'right', alpha: 0.62
      });
    }

    var rows = [];
    var nextTop = [CONTENT_TOP, CONTENT_TOP];
    var gapCompressed = false;

    for (var lineIndex = 0; lineIndex < n; lineIndex++) {
      var line = lines[lineIndex];
      var metric = lineMetrics[lineIndex];
      var columnIndex = columnCount === 2 ? (lineIndex < split ? 0 : 1) : 0;
      var rowIndex = columnIndex === 0 ? lineIndex : lineIndex - split;
      var column = columns[columnIndex];
      var blockTop = nextTop[columnIndex];
      var lyricSize = metric.lyricFontSize * scale;
      var beatSize = metric.beatFontSize * scale;
      var lyricBaseline = blockTop + metric.baseLyricBaselineOffset * scale;
      var beatBaseline = blockTop + metric.baseBeatBaselineOffset * scale;
      var laneStart = column.x + laneOffset;
      var glyphAtScale = metric.glyphWidth * scale;
      var gapAtScale = metric.gapUnits * laneWidth;
      var availableForGap = laneWidth - glyphAtScale;
      var gapFactor = 1;
      if (gapAtScale > availableForGap + 0.04) {
        gapFactor = gapAtScale > 0 ? clamp(availableForGap / gapAtScale, 0, 1) : 1;
      }
      if (gapFactor < 0.999) gapCompressed = true;

      var cursor = laneStart + metric.leadGapUnits * laneWidth * gapFactor;
      for (var charIndex = 0; charIndex < line.lyricChars.length; charIndex++) {
        var charItem = line.lyricChars[charIndex];
        ops.push({
          kind: 'lyric', text: charItem.char, x: round(cursor, 2), y: round(lyricBaseline, 2),
          font: fontFor('lyric', lyricSize), color: metric.style.lyricColor, align: 'left', alpha: 1
        });
        cursor += metric.charWidths[charIndex] * scale;
        if (charIndex < line.lyricChars.length - 1) {
          cursor += charItem.gapAfter / ROW_UNITS * laneWidth * gapFactor;
        }
      }

      for (var beatIndex = 0; beatIndex < line.beats.length; beatIndex++) {
        var beat = line.beats[beatIndex];
        ops.push({
          kind: 'beat', text: beat.symbol,
          x: round(laneStart + beat.x / ROW_UNITS * laneWidth, 2),
          y: round(beatBaseline, 2), font: fontFor('beat', beatSize),
          color: metric.style.beatColor, align: 'left', alpha: 1
        });
      }

      rows.push({
        lineIndex: startLineIndex + lineIndex,
        pageLineIndex: lineIndex,
        lineId: line.id,
        columnIndex: columnIndex,
        rowIndex: rowIndex,
        blockTop: round(blockTop, 2),
        lyricBaseline: round(lyricBaseline, 2),
        beatBaseline: round(beatBaseline, 2),
        laneStartX: round(laneStart, 2),
        laneWidth: round(laneWidth, 2),
        gapFactor: round(gapFactor, 3),
        lyricEndX: round(cursor, 2),
        lyricFontPx: round(lyricSize, 2),
        beatFontPx: round(beatSize, 2),
        effectiveStyle: {
          lyricColor: metric.style.lyricColor,
          beatColor: metric.style.beatColor,
          lyricFontSize: metric.style.lyricFontSize,
          beatFontSize: metric.style.beatFontSize,
          isCustom: metric.style.isCustom
        }
      });
      nextTop[columnIndex] += metric.baseHeight * scale;
    }

    if (pageCount > 1) {
      ops.push({
        kind: 'footer',
        text: '第 ' + (pageIndex + 1) + ' / ' + pageCount + ' 页',
        x: round(PAGE_WIDTH / 2, 2), y: round(FOOTER_BASELINE, 2),
        font: fontFor('footer', FOOTER_SIZE), color: settings.lyricColor, align: 'center', alpha: 0.58
      });
    }

    var overflowMessage = overflow
      ? '本页无法完整排入单页 A4。请调低“每页行数”，或缩短歌词、调小字号后重试。'
      : '';

    return {
      page: { width: PAGE_WIDTH, height: PAGE_HEIGHT, pixelWidth: EXPORT_WIDTH, pixelHeight: EXPORT_HEIGHT },
      settings: settings,
      title: titleText,
      ops: ops,
      rows: rows,
      columns: columns,
      columnCount: columnCount,
      columnRows: columnRows,
      columnWidth: round(columnWidth, 2),
      laneScale: round(laneScale, 4),
      laneWidth: round(laneWidth, 2),
      laneOffset: round(laneOffset, 2),
      lineCount: n,
      lineStartIndex: startLineIndex,
      lineEndIndex: startLineIndex + n,
      pageIndex: pageIndex,
      pageNumber: pageIndex + 1,
      pageCount: pageCount,
      scale: scale,
      autoScaled: scale < 0.999,
      gapCompressed: gapCompressed,
      titleSize: round(titleSize, 2),
      creditSize: round(creditSize, 2),
      lyricFontPx: round(settings.lyricFontSize * scale, 2),
      beatFontPx: round(settings.beatFontSize * scale, 2),
      rowHeight: null,
      blockGap: null,
      contentTop: CONTENT_TOP,
      contentBottom: CONTENT_BOTTOM,
      overflow: overflow,
      overflowMessage: overflowMessage
    };
  }

  /**
   * 多页文档排版：按 pagination.rowsPerPage 将完整行切片，每页独立居中/缩放适配。
   * 每个页面都保持 A4 比例、同样的页边距、标题（若已填写）与双栏/单栏设置。
   */
  function buildDocument(rawScore, measure) {
    var score = normalizeScore(rawScore);
    if (!score) throw new Error('无效的曲谱数据');
    var rowsPerPage = score.pagination.rowsPerPage;
    var pageCount = score.lines.length > 0 ? Math.ceil(score.lines.length / rowsPerPage) : 0;
    var pages = [];
    for (var start = 0, pageIndex = 0; start < score.lines.length; start += rowsPerPage, pageIndex++) {
      var chunk = score.lines.slice(start, start + rowsPerPage);
      pages.push(layoutPageLines(chunk, score.title, score.settings, measure, {
        pageIndex: pageIndex, pageCount: pageCount, lineStartIndex: start
      }));
    }
    var overflowPages = pages.filter(function (page) { return page.overflow; }).map(function (page) { return page.pageNumber; });
    var autoScaledPages = pages.filter(function (page) { return page.autoScaled; }).map(function (page) { return page.pageNumber; });
    var gapPages = pages.filter(function (page) { return page.gapCompressed; }).map(function (page) { return page.pageNumber; });
    var overflowMessage = '';
    if (overflowPages.length) {
      overflowMessage = '第 ' + overflowPages.join('、') + ' 页无法完整排入 A4。请调低“每页行数”，或缩短歌词、调小字号后重试。';
    }
    return {
      page: { width: PAGE_WIDTH, height: PAGE_HEIGHT, pixelWidth: EXPORT_WIDTH, pixelHeight: EXPORT_HEIGHT },
      pages: pages,
      pageCount: pageCount,
      rowsPerPage: rowsPerPage,
      lineCount: score.lines.length,
      title: score.title,
      settings: score.settings,
      pagination: score.pagination,
      overflow: overflowPages.length > 0,
      overflowPages: overflowPages,
      overflowMessage: overflowMessage,
      autoScaled: autoScaledPages.length > 0,
      autoScaledPages: autoScaledPages,
      gapCompressed: gapPages.length > 0,
      gapCompressedPages: gapPages
    };
  }

  /**
   * 单页工具：忽略分页设置，把全部行排进一张 A4。
   * 页面主流程使用 buildDocument；保留它便于单元测试或调用方自行分页。
   */
  function buildLayout(rawScore, measure) {
    var score = normalizeScore(rawScore);
    if (!score) throw new Error('无效的曲谱数据');
    return layoutPageLines(score.lines, score.title, score.settings, measure, {
      pageIndex: 0, pageCount: 1, lineStartIndex: 0
    });
  }

  function describeLayout(layout) {
    if (!layout) return '';
    var mode = layout.columnCount === 2 ? '双栏 A4' : '单栏 A4';
    var prefix = layout.pageCount > 1 ? '第 ' + layout.pageNumber + ' / ' + layout.pageCount + ' 页 · ' : '';
    if (layout.overflow) return prefix + mode + ' · 超出单页，需调整内容';
    var parts = [prefix + mode, layout.lineCount + ' 行'];
    if (layout.autoScaled) parts.push('自动缩放至 ' + Math.round(layout.scale * 100) + '%');
    if (layout.gapCompressed) parts.push('已自动收紧字距');
    return parts.join(' · ');
  }

  function describeDocument(document) {
    if (!document) return '';
    var mode = document.settings.exportLayout === 'single' ? '单栏 A4' : '双栏 A4';
    return mode + ' · 每页 ' + document.rowsPerPage + ' 行 · 共 ' + document.pageCount + ' 页';
  }

  function paginateLineCount(lineCount, rowsPerPage) {
    var capacity = normalizePagination({ rowsPerPage: rowsPerPage }).rowsPerPage;
    return lineCount > 0 ? Math.ceil(lineCount / capacity) : 0;
  }

  return {
    PAGE_WIDTH: PAGE_WIDTH,
    PAGE_HEIGHT: PAGE_HEIGHT,
    ROW_UNITS: ROW_UNITS,
    EXPORT_WIDTH: EXPORT_WIDTH,
    EXPORT_HEIGHT: EXPORT_HEIGHT,
    DEFAULT_GAP: DEFAULT_GAP,
    MIN_GAP: MIN_GAP,
    MIN_LAYOUT_SCALE: MIN_LAYOUT_SCALE,
    MAX_LINES: MAX_LINES,
    MAX_CHARS_PER_LINE: MAX_CHARS_PER_LINE,
    MAX_BEATS_PER_LINE: MAX_BEATS_PER_LINE,
    MAX_PALETTE_SIZE: MAX_PALETTE_SIZE,
    MAX_SYMBOL_CHARS: MAX_SYMBOL_CHARS,
    MAX_BEAT_SYMBOL_CHARS: MAX_BEAT_SYMBOL_CHARS,
    MAX_TITLE_CHARS: MAX_TITLE_CHARS,
    MAX_CREDIT_CHARS: MAX_CREDIT_CHARS,
    LYRIC_FONT_MIN: LYRIC_FONT_MIN,
    LYRIC_FONT_MAX: LYRIC_FONT_MAX,
    BEAT_FONT_MIN: BEAT_FONT_MIN,
    BEAT_FONT_MAX: BEAT_FONT_MAX,
    DEFAULT_ROWS_PER_PAGE: DEFAULT_ROWS_PER_PAGE,
    MIN_ROWS_PER_PAGE: MIN_ROWS_PER_PAGE,
    MAX_ROWS_PER_PAGE: MAX_ROWS_PER_PAGE,
    CONTENT_TOP: CONTENT_TOP,
    CONTENT_BOTTOM: CONTENT_BOTTOM,
    FONT_STACKS: FONT_STACKS,
    COLOR_PRESETS: COLOR_PRESETS,
    DEFAULT_PALETTE_SYMBOLS: DEFAULT_PALETTE_SYMBOLS,
    DEFAULT_SETTINGS: DEFAULT_SETTINGS,
    DEFAULT_PAGINATION: DEFAULT_PAGINATION,
    uid: uid,
    clamp: clamp,
    round: round,
    toChars: toChars,
    normalizeSpace: normalizeSpace,
    normalizeLyricText: normalizeLyricText,
    sanitizeColor: sanitizeColor,
    isValidColor: isValidColor,
    normalizeTitle: normalizeTitle,
    normalizeCredit: normalizeCredit,
    normalizeSettings: normalizeSettings,
    normalizePagination: normalizePagination,
    normalizeLineStyle: normalizeLineStyle,
    createDefaultSettings: createDefaultSettings,
    createDefaultPagination: createDefaultPagination,
    validateSymbol: validateSymbol,
    isPaletteSymbol: isPaletteSymbol,
    normalizeBeatSymbol: normalizeBeatSymbol,
    isBeatSymbol: isBeatSymbol,
    splitChars: splitChars,
    createLine: createLine,
    setLineLyric: setLineLyric,
    normalizeScore: normalizeScore,
    createBlankScore: createBlankScore,
    hasScoreContent: hasScoreContent,
    resolveLineStyle: resolveLineStyle,
    addPaletteSymbol: addPaletteSymbol,
    removePaletteSymbol: removePaletteSymbol,
    getPaletteUsage: getPaletteUsage,
    estimateTextWidth: estimateTextWidth,
    fontFor: fontFor,
    getBeatGeometry: getBeatGeometry,
    findNearestFreeX: findNearestFreeX,
    insertBeatSymbol: insertBeatSymbol,
    moveBeat: moveBeat,
    removeBeat: removeBeat,
    buildDocument: buildDocument,
    buildLayout: buildLayout,
    describeLayout: describeLayout,
    describeDocument: describeDocument,
    paginateLineCount: paginateLineCount
  };
});

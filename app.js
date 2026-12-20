/* global ScoreCore, ScorePdf, ScoreZip */
(function () {
  'use strict';

  const core = window.ScoreCore;
  const pdf = window.ScorePdf;
  const zip = window.ScoreZip;
  if (!core || !pdf || !zip) {
    throw new Error('离线核心脚本没有加载成功，请确认 vendor 目录与 index.html 位于同一个应用文件夹内。');
  }

  const STORE_KEY = 'drumscore.offline.v2';
  const MAX_DRAFT_NAME = 40;
  const SWATCH_NAMES = {
    '#000000': '墨黑', '#047857': '翡翠绿', '#c2410c': '亮陶橙', '#0f766e': '孔雀青',
    '#1d4ed8': '宝石蓝', '#7e22ce': '葡萄紫', '#be123c': '莓果红', '#4d7c0f': '青柠绿'
  };
  const PHONE_PORTRAIT_QUERY = '(orientation: portrait) and (max-width: 540px)';
  const PHONE_MAX_SHORT_SIDE = 540;
  const FS_ZOOM_STEPS = [0.75, 1, 1.25, 1.5, 2, 2.5, 3];
  const FS_DEFAULT_ZOOM_INDEX = 1;
  const MODAL_NAMES = ['title', 'beat', 'paste', 'line', 'drafts', 'saveDraft', 'settings', 'preview', 'confirm'];

  const $ = (id) => document.getElementById(id);
  const els = {
    app: $('app'), orientationGate: $('orientationGate'), orientationLockBtn: $('orientationLockBtn'),
    titleButton: $('titleButton'), titleText: $('titleText'), saveState: $('saveState'), saveText: $('saveText'),
    topDraftsBtn: $('topDraftsBtn'), draftCountBadge: $('draftCountBadge'), topSettingsBtn: $('topSettingsBtn'), topExportBtn: $('topExportBtn'),
    resumeBar: $('resumeBar'), resumeName: $('resumeName'), resumeTime: $('resumeTime'), resumeContinueBtn: $('resumeContinueBtn'), resumeDraftsBtn: $('resumeDraftsBtn'),
    editorPane: $('editorPane'), addLineBtn: $('addLineBtn'), pasteLyricsBtn: $('pasteLyricsBtn'), multiSelectBtn: $('multiSelectBtn'),
    multiToolbar: $('multiToolbar'), multiCount: $('multiCount'), selectAllBtn: $('selectAllBtn'), clearSelectionBtn: $('clearSelectionBtn'),
    deleteSelectedBtn: $('deleteSelectedBtn'), exitMultiBtn: $('exitMultiBtn'),
    paginationStrip: $('paginationStrip'), paginationText: $('paginationText'), quickPaginationBtn: $('quickPaginationBtn'),
    scoreScroll: $('scoreScroll'), scoreList: $('scoreList'),
    palettePane: $('palettePane'), addBeatBtn: $('addBeatBtn'), managePaletteBtn: $('managePaletteBtn'), paletteScroll: $('paletteScroll'),
    paletteList: $('paletteList'), paletteEmpty: $('paletteEmpty'), paletteInner: document.querySelector('.palette-inner'),
    lineCount: $('lineCount'), layoutSummary: $('layoutSummary'), bottomSettingsBtn: $('bottomSettingsBtn'), bottomExportBtn: $('bottomExportBtn'),
    dragGhost: $('dragGhost'), dragBadge: $('dragBadge'), beatBubble: $('beatBubble'), toast: $('toast'),
    beatFontProbe: $('beatFontProbe'),

    titleModal: $('titleModal'), titleForm: $('titleForm'), titleInput: $('titleInput'), titleCount: $('titleCount'), titleError: $('titleError'),
    beatModal: $('beatModal'), beatForm: $('beatForm'), beatInput: $('beatInput'), beatError: $('beatError'),
    pasteModal: $('pasteModal'), pasteForm: $('pasteForm'), pasteInput: $('pasteInput'), pasteStats: $('pasteStats'), pasteError: $('pasteError'),
    lineStyleModal: $('lineStyleModal'), lineStyleForm: $('lineStyleForm'), lineStyleHeading: $('lineStyleHeading'), lineStyleDesc: $('lineStyleDesc'),
    lineStyleStatus: $('lineStyleStatus'), lineStyleStatusText: $('lineStyleStatusText'), lineStyleStatusHint: $('lineStyleStatusHint'),
    lineGlobalPreview: $('lineGlobalPreview'), lineCustomControls: $('lineCustomControls'), lineStyleError: $('lineStyleError'), restoreLineGlobalBtn: $('restoreLineGlobalBtn'),
    lineLyricColorHex: $('lineLyricColorHex'), lineLyricColorPicker: $('lineLyricColorPicker'), lineBeatColorHex: $('lineBeatColorHex'), lineBeatColorPicker: $('lineBeatColorPicker'),
    lineLyricFontRange: $('lineLyricFontRange'), lineLyricFontOutput: $('lineLyricFontOutput'), lineBeatFontRange: $('lineBeatFontRange'), lineBeatFontOutput: $('lineBeatFontOutput'),

    draftsModal: $('draftsModal'), draftCurrent: $('draftCurrent'), currentDraftTitle: $('currentDraftTitle'), currentDraftMeta: $('currentDraftMeta'),
    saveCurrentDraftBtn: $('saveCurrentDraftBtn'), saveAsDraftBtn: $('saveAsDraftBtn'), newBlankDraftBtn: $('newBlankDraftBtn'),
    draftList: $('draftList'), draftListCount: $('draftListCount'), draftsEmpty: $('draftsEmpty'),
    saveDraftModal: $('saveDraftModal'), saveDraftForm: $('saveDraftForm'), saveDraftHeading: $('saveDraftHeading'), saveDraftDesc: $('saveDraftDesc'),
    draftNameInput: $('draftNameInput'), draftNameCount: $('draftNameCount'), draftNameError: $('draftNameError'), saveDraftSubmitBtn: $('saveDraftSubmitBtn'),

    settingsModal: $('settingsModal'), settingsForm: $('settingsForm'),
    lyricColorHex: $('lyricColorHex'), lyricColorPicker: $('lyricColorPicker'), beatColorHex: $('beatColorHex'), beatColorPicker: $('beatColorPicker'),
    lyricFontRange: $('lyricFontRange'), beatFontRange: $('beatFontRange'), lyricFontOutput: $('lyricFontOutput'), beatFontOutput: $('beatFontOutput'),
    rowsPerPageInput: $('rowsPerPageInput'), rowsPerPageMinusBtn: $('rowsPerPageMinusBtn'), rowsPerPagePlusBtn: $('rowsPerPagePlusBtn'),
    creditInput: $('creditInput'), creditCount: $('creditCount'), settingsError: $('settingsError'), resetStyleBtn: $('resetStyleBtn'),

    previewModal: $('previewModal'), previewCanvas: $('previewCanvas'), previewOverflow: $('previewOverflow'), previewOverflowText: $('previewOverflowText'),
    overflowSettingsBtn: $('overflowSettingsBtn'), previewPager: $('previewPager'), prevPageBtn: $('prevPageBtn'), nextPageBtn: $('nextPageBtn'), pageIndicator: $('pageIndicator'),
    previewMeta: $('previewMeta'), saveImageBtn: $('saveImageBtn'), saveImageLabel: $('saveImageLabel'), saveImageSub: $('saveImageSub'),
    exportPdfBtn: $('exportPdfBtn'), exportPdfLabel: $('exportPdfLabel'), exportPdfSub: $('exportPdfSub'), saveCurrentPageBtn: $('saveCurrentPageBtn'),
    previewHint: $('previewHint'), previewEditBtn: $('previewEditBtn'),
    fullscreenPreviewBtn: $('fullscreenPreviewBtn'), fullscreenPreview: $('fullscreenPreview'),
    fsPrevBtn: $('fsPrevBtn'), fsNextBtn: $('fsNextBtn'), fsZoomOutBtn: $('fsZoomOutBtn'), fsZoomInBtn: $('fsZoomInBtn'),
    fsFitBtn: $('fsFitBtn'), fsExitBtn: $('fsExitBtn'), fsPageIndicator: $('fsPageIndicator'), fsZoomLabel: $('fsZoomLabel'),
    fsStage: $('fsStage'), fsPageWrap: $('fsPageWrap'), fsCanvas: $('fsCanvas'), fsFootnote: $('fsFootnote'),

    confirmModal: $('confirmModal'), confirmTitle: $('confirmTitle'), confirmMessage: $('confirmMessage'),
    confirmOkBtn: $('confirmOkBtn'), confirmCancelBtn: $('confirmCancelBtn'), confirmIcon: $('confirmIcon')
  };

  const MODAL_ELEMENTS = {
    title: els.titleModal, beat: els.beatModal, paste: els.pasteModal, line: els.lineStyleModal,
    drafts: els.draftsModal, saveDraft: els.saveDraftModal, settings: els.settingsModal,
    preview: els.previewModal, confirm: els.confirmModal
  };

  const state = {
    score: null,
    currentDraftId: null,
    drafts: [],
    workspaceUpdatedAt: 0,
    resumeNotice: false,
    editingLineId: null,
    lyricDraft: '',
    multiSelect: false,
    selectedLineIds: [],
    paletteManaging: false,
    modalStack: [],
    activeDrag: null,
    pending: null,
    lyricSliderDrag: null,
    dragScrollLock: null,
    lyricScroll: {},
    focusedInput: null,
    viewportHeight: 0,
    fullscreen: { open: false, pageIndex: 0, zoomIndex: FS_DEFAULT_ZOOM_INDEX, nativeActive: false },
    confirmAction: null,
    saveTimer: null,
    toastTimer: null,
    settingsDraft: null,
    lineStyleDraft: null,
    draftDialog: null,
    pasteDraft: '',
    preview: { document: null, pageIndex: 0, busy: false, active: null }
  };

  const measureCanvas = document.createElement('canvas');
  const measureCtx = measureCanvas.getContext('2d');
  const exportCanvas = document.createElement('canvas');
  const prefersReducedMotion = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);


  /* =======================================================
     通用辅助
     ======================================================= */

  function escapeHtml(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function cloneJson(value) { return JSON.parse(JSON.stringify(value)); }
  function pad2(value) { return value < 10 ? '0' + value : String(value); }
  function clamp(value, min, max) { return Math.min(max, Math.max(min, value)); }
  function truncateChars(value, max) { return Array.from(String(value == null ? '' : value)).slice(0, max).join(''); }
  function normalizeText(value) { return String(value == null ? '' : value).replace(/\s+/g, ' ').trim(); }

  function formatTimestamp(ts) {
    const date = new Date(Number(ts) || Date.now());
    return pad2(date.getMonth() + 1) + '-' + pad2(date.getDate()) + ' ' +
      pad2(date.getHours()) + ':' + pad2(date.getMinutes());
  }

  function formatClock(ts) {
    const date = new Date(Number(ts) || Date.now());
    return pad2(date.getHours()) + ':' + pad2(date.getMinutes());
  }

  function findLineIndex(lineId) {
    return state.score.lines.findIndex((line) => line.id === lineId);
  }

  function getCurrentDraft() {
    if (!state.currentDraftId) return null;
    return state.drafts.find((draft) => draft.id === state.currentDraftId) || null;
  }

  function effectiveStyleForLine(line) {
    return core.resolveLineStyle(line, state.score.settings);
  }

  function measureForLayout(kind, text, size) {
    measureCtx.font = core.fontFor(kind, size);
    return measureCtx.measureText(text).width;
  }

  function safeFileBase() {
    const title = core.normalizeSpace(state.score.title);
    if (!title) return '鼓谱';
    return title.replace(/[\\/:*?"<>|.]/g, '_').replace(/\s+/g, '_').slice(0, 40) || '鼓谱';
  }

  function pageCountOf(score) {
    return score.lines.length ? Math.ceil(score.lines.length / score.pagination.rowsPerPage) : 0;
  }

  function lineMetaText(line) {
    const hasLyric = line.lyricChars.length > 0;
    const hasBeats = line.beats.length > 0;
    if (!hasLyric && !hasBeats) return '还没有内容';
    if (!hasLyric) return '0 字 · ' + line.beats.length + ' 组鼓点';
    return line.lyricChars.length + ' 字 · ' + line.beats.length + ' 组鼓点';
  }

  function draftSummary(score) {
    const title = core.normalizeSpace(score.title) || '无标题';
    const contentLines = score.lines.filter((line) => line.lyricChars.length > 0 || line.beats.length > 0).length;
    const pages = pageCountOf(score);
    return title + ' · ' + contentLines + ' 句 · ' + pages + ' 页';
  }

  function hasExportableContent() {
    return state.score.lines.some((line) => line.lyricChars.length > 0 || line.beats.length > 0);
  }

  /* =======================================================
     提示与自动保存状态
     ======================================================= */

  function showToast(message, duration) {
    if (!message) return;
    if (state.toastTimer) window.clearTimeout(state.toastTimer);
    els.toast.textContent = message;
    els.toast.classList.add('is-visible');
    state.toastTimer = window.setTimeout(() => {
      els.toast.classList.remove('is-visible');
      state.toastTimer = null;
    }, duration || 2200);
  }

  function setSaveState(kind) {
    els.saveState.classList.toggle('is-saving', kind === 'saving');
    els.saveState.classList.toggle('is-error', kind === 'error');
    els.saveText.textContent = kind === 'saving' ? '正在保存…' : kind === 'error' ? '保存失败' : '已自动保存';
  }

  /* =======================================================
     本地存储、草稿与自动保存
     ======================================================= */

  function normalizeStore(raw) {
    if (!raw || typeof raw !== 'object') return null;
    const drafts = [];
    const seenDraftIds = {};
    if (Array.isArray(raw.drafts)) {
      raw.drafts.forEach((item) => {
        if (!item || typeof item !== 'object') return;
        const id = typeof item.id === 'string' && item.id ? item.id : '';
        if (!id || seenDraftIds[id]) return;
        const score = core.normalizeScore(item.score);
        if (!score) return;
        seenDraftIds[id] = true;
        const now = Date.now();
        drafts.push({
          id: id,
          name: truncateChars(core.normalizeSpace(item.name) || '未命名草稿', MAX_DRAFT_NAME),
          score: score,
          createdAt: Number(item.createdAt) || now,
          updatedAt: Number(item.updatedAt) || Number(item.createdAt) || now
        });
      });
    }
    let currentDraftId = typeof raw.currentDraftId === 'string' && seenDraftIds[raw.currentDraftId]
      ? raw.currentDraftId : null;
    let workspace = null;
    if (raw.workspace && raw.workspace.score) {
      const score = core.normalizeScore(raw.workspace.score);
      if (score) workspace = { score: score, updatedAt: Number(raw.workspace.updatedAt) || 0 };
    }
    if (!workspace && currentDraftId) {
      const draft = drafts.find((item) => item.id === currentDraftId);
      if (draft) workspace = { score: cloneJson(draft.score), updatedAt: draft.updatedAt };
    }
    return { version: 2, workspace: workspace, currentDraftId: currentDraftId, drafts: drafts };
  }

  function loadStore() {
    try {
      const raw = window.localStorage.getItem(STORE_KEY);
      if (!raw) return null;
      return normalizeStore(JSON.parse(raw));
    } catch (error) {
      return null;
    }
  }

  function saveNow() {
    if (state.saveTimer) {
      window.clearTimeout(state.saveTimer);
      state.saveTimer = null;
    }
    const now = Date.now();
    state.workspaceUpdatedAt = now;
    if (state.currentDraftId) {
      const draft = getCurrentDraft();
      if (draft) {
        draft.score = cloneJson(state.score);
        draft.updatedAt = now;
      } else {
        state.currentDraftId = null;
      }
    }
    const store = {
      version: 2,
      workspace: { score: state.score, updatedAt: now },
      currentDraftId: state.currentDraftId,
      drafts: state.drafts
    };
    try {
      window.localStorage.setItem(STORE_KEY, JSON.stringify(store));
      setSaveState('saved');
      return true;
    } catch (error) {
      setSaveState('error');
      if (!state.storageWarned) {
        state.storageWarned = true;
        showToast('本地保存失败：存储空间可能不足，请删除部分草稿后重试', 3200);
      }
      return false;
    }
  }

  function scheduleSave() {
    setSaveState('saving');
    if (state.saveTimer) window.clearTimeout(state.saveTimer);
    state.saveTimer = window.setTimeout(saveNow, 280);
  }

  function markScoreChanged(afterRender) {
    if (typeof afterRender === 'function') afterRender();
    scheduleSave();
  }

  /* =======================================================
     主界面渲染
     ======================================================= */

  function renderHeader() {
    const hasTitle = !!state.score.title;
    els.titleText.textContent = hasTitle ? state.score.title : '点击填写歌曲名';
    els.titleText.classList.toggle('is-placeholder', !hasTitle);
    document.title = hasTitle ? state.score.title + ' · 鼓谱工坊' : '鼓谱工坊 · 离线鼓谱编辑器';
    els.draftCountBadge.hidden = state.drafts.length === 0;
    els.draftCountBadge.textContent = String(state.drafts.length);
    els.topDraftsBtn.setAttribute('aria-label', '打开草稿箱，已保存 ' + state.drafts.length + ' 份草稿');
  }

  function renderResumeBar() {
    const show = !!state.resumeNotice && core.hasScoreContent(state.score);
    els.resumeBar.hidden = !show;
    if (!show) return;
    const draft = getCurrentDraft();
    els.resumeName.textContent = draft ? '「' + draft.name + '」' : '未保存的编辑';
    els.resumeTime.textContent = state.workspaceUpdatedAt ? ' · ' + formatTimestamp(state.workspaceUpdatedAt) : '';
  }

  function renderMultiToolbar() {
    els.multiToolbar.hidden = !state.multiSelect;
    if (!state.multiSelect) return;
    const selected = state.selectedLineIds.filter((id) => findLineIndex(id) >= 0).length;
    els.multiCount.textContent = '已选 ' + selected + ' 行';
    els.deleteSelectedBtn.disabled = selected === 0;
    els.deleteSelectedBtn.textContent = '删除选中' + (selected ? '（' + selected + '）' : '');
    els.selectAllBtn.disabled = state.score.lines.length === 0 || selected === state.score.lines.length;
    els.clearSelectionBtn.disabled = selected === 0;
  }

  function updatePaginationStrip() {
    const rows = state.score.pagination.rowsPerPage;
    const pages = pageCountOf(state.score);
    els.paginationText.textContent = '每页 ' + rows + ' 行 · 当前 ' + state.score.lines.length + ' 行 · 共 ' + pages + ' 页';
  }

  function renderFooter() {
    const rows = state.score.pagination.rowsPerPage;
    const pages = pageCountOf(state.score);
    const mode = state.score.settings.exportLayout === 'single' ? '单栏' : '双栏';
    els.lineCount.textContent = String(state.score.lines.length);
    els.layoutSummary.textContent = mode + ' A4 · 每页 ' + rows + ' 行 · 共 ' + pages + ' 页';
  }

  function emptyStateHtml() {
    return (
      '<div class="empty-score">' +
        '<span class="empty-score-mark" aria-hidden="true"><svg class="icon"><use href="#i-plus"></use></svg></span>' +
        '<span class="section-kicker">还没有内容</span>' +
        '<h2>从第一行歌词开始。</h2>' +
        '<p>添加一行慢慢写，或者一次粘贴整段歌词。每一行都会拆成可单独拖动的字，再把右侧鼓点拖到歌词下方。</p>' +
        '<div class="empty-actions">' +
          '<button class="btn btn--clay" type="button" data-action="add-line-empty"><svg class="icon" aria-hidden="true"><use href="#i-plus"></use></svg><span>添加第一行</span></button>' +
          '<button class="btn btn--outline" type="button" data-action="paste-empty"><svg class="icon" aria-hidden="true"><use href="#i-clipboard"></use></svg><span>粘贴整段歌词</span></button>' +
        '</div>' +
      '</div>'
    );
  }

  function buildLineHtml(line, index) {
    const lineId = escapeHtml(line.id);
    const isEditing = state.editingLineId === line.id;
    const isSelected = state.multiSelect && state.selectedLineIds.includes(line.id);
    const eff = effectiveStyleForLine(line);
    const settings = state.score.settings;
    const lyricRatio = (eff.lyricFontSize / settings.lyricFontSize).toFixed(4);
    const beatRatio = (eff.beatFontSize / settings.beatFontSize).toFixed(4);
    const cardStyle = '--lyric-ink:' + eff.lyricColor + ';--beat-ink:' + eff.beatColor +
      ';--lyric-scale:' + lyricRatio + ';--beat-scale:' + beatRatio + ';';
    const chars = line.lyricChars;
    const charCount = chars.length;

    let lyricHtml;
    if (isEditing) {
      lyricHtml =
        '<div class="lyric-edit-row">' +
          '<input class="lyric-input" type="text" maxlength="' + core.MAX_CHARS_PER_LINE + '" value="' + escapeHtml(state.lyricDraft) + '"' +
          ' placeholder="输入或粘贴一行歌词…" autocomplete="off" aria-label="第 ' + (index + 1) + ' 行歌词">' +
          '<button type="button" class="mini-btn mini-btn--solid" data-action="confirm-lyric">完成</button>' +
          '<button type="button" class="mini-btn mini-btn--text" data-action="cancel-lyric">取消</button>' +
        '</div>' +
        '<div class="edit-tip">按 Enter 或点“完成”，自动拆成单字；按住某个字左右拖动，会让它和后面的歌词一起移动（最多 ' + core.MAX_CHARS_PER_LINE + ' 字符）</div>';
    } else if (charCount) {
      const leadPct = ((Number(line.leadGap) || 0) / core.ROW_UNITS * 100).toFixed(3);
      lyricHtml =
        '<div class="lyric-scroll-shell" data-line-id="' + lineId + '">' +
          '<div class="lyric-lane" data-line-id="' + lineId + '">' + chars.map((item, charIndex) => {
            const isFirst = charIndex === 0;
            const isLast = charIndex === charCount - 1;
            const gapPct = (item.gapAfter / core.ROW_UNITS * 100).toFixed(3);
            const dragTitle = isFirst
              ? '按住横向拖动：这个字和后面的歌词一起左右移动'
              : '按住横向拖动：这个字和后面的歌词一起左右移动（调整它与前一个字之间的间距）';
            return '<span class="lyric-char is-draggable' + (item.char === ' ' ? ' is-space' : '') + '"' +
              ' data-line-id="' + lineId + '" data-char-id="' + escapeHtml(item.id) + '" data-char-index="' + charIndex + '"' +
              ' style="margin-left:' + (isFirst ? leadPct : '0') + '%;margin-right:' + (isLast ? '0' : gapPct) + '%"' +
              ' title="' + dragTitle + '">' + escapeHtml(item.char) + '</span>';
          }).join('') + '</div>' +
        '</div>' +
        '<div class="lyric-scrollbar" data-role="lyric-scrollbar" data-line-id="' + lineId + '">' +
          '<button type="button" class="lyric-scroll-btn" data-action="lyric-scroll-left" data-line-id="' + lineId + '" aria-label="向左查看这一行歌词" title="向左查看">‹</button>' +
          '<div class="lyric-slider-track" data-role="lyric-slider-track" aria-hidden="true"><span class="lyric-slider-thumb"></span></div>' +
          '<button type="button" class="lyric-scroll-btn" data-action="lyric-scroll-right" data-line-id="' + lineId + '" aria-label="向右查看这一行歌词" title="向右查看">›</button>' +
        '</div>';
    } else {
      lyricHtml = '<button type="button" class="lyric-empty" data-line-id="' + lineId + '">＋ 点击输入这一行歌词</button>';
    }

    const beatsHtml = line.beats.map((beat) => (
      '<span class="beat-token" tabindex="' + (state.multiSelect ? '-1' : '0') + '" role="button"' +
      ' data-line-id="' + lineId + '" data-beat-id="' + escapeHtml(beat.id) + '"' +
      ' style="left:' + (beat.x / core.ROW_UNITS * 100).toFixed(3) + '%"' +
      ' title="横向拖动调整位置；上下拖出鼓点行后松手删除；Delete 键也可删除"' +
      ' aria-label="鼓点 ' + escapeHtml(beat.symbol) + '，可拖动调整位置或移出删除">' + escapeHtml(beat.symbol) + '</span>'
    )).join('');

    const selector = state.multiSelect
      ? '<button type="button" class="line-select' + (isSelected ? ' is-checked' : '') + '" data-action="toggle-select" data-line-id="' + lineId + '"' +
        ' aria-label="' + (isSelected ? '取消选择' : '选择') + '第 ' + (index + 1) + ' 行" aria-pressed="' + (isSelected ? 'true' : 'false') + '">' +
        '<span class="line-select-box" aria-hidden="true">' + (isSelected ? '<svg class="icon"><use href="#i-check"></use></svg>' : '') + '</span></button>'
      : '<span class="line-no" aria-hidden="true">' + pad2(index + 1) + '</span>';

    return (
      '<article class="score-line' + (isEditing ? ' is-editing' : '') + (isSelected ? ' is-selected' : '') + '"' +
        ' style="' + cardStyle + '" data-line-id="' + lineId + '" data-line-index="' + index + '"' +
        (state.multiSelect ? ' aria-selected="' + (isSelected ? 'true' : 'false') + '"' : '') + '>' +
        selector +
        '<div class="line-head">' +
          '<div class="line-meta">' +
            '<span class="line-count">' + escapeHtml(lineMetaText(line)) + '</span>' +
            (eff.isCustom ? '<span class="line-style-badge" title="这一行使用独立于全局的颜色或字号">独立样式</span>' : '') +
          '</div>' +
          '<div class="line-actions">' +
            '<button type="button" class="line-action" data-action="' + (isEditing ? 'cancel-lyric' : 'edit-lyric') + '" data-line-id="' + lineId + '"' +
              ' aria-label="' + (isEditing ? '取消编辑歌词' : '编辑这一行歌词') + '" title="' + (isEditing ? '取消编辑' : '编辑这一行歌词') + '">' +
              '<svg class="icon" aria-hidden="true"><use href="#i-edit"></use></svg><span class="action-label">' + (isEditing ? '收起' : '编辑') + '</span>' +
            '</button>' +
            '<button type="button" class="line-action line-action--style' + (eff.isCustom ? ' is-custom' : '') + '" data-action="open-line-style" data-line-id="' + lineId + '"' +
              ' aria-label="设置第 ' + (index + 1) + ' 行的独立样式" title="独立设置这一行的歌词颜色、鼓点颜色与字号">' +
              '<svg class="icon" aria-hidden="true"><use href="#i-sliders"></use></svg><span class="action-label">样式</span>' +
            '</button>' +
            '<button type="button" class="line-action line-action--danger" data-action="delete-line" data-line-id="' + lineId + '"' +
              ' aria-label="删除第 ' + (index + 1) + ' 行" title="删除这一行">' +
              '<svg class="icon" aria-hidden="true"><use href="#i-trash"></use></svg><span class="action-label">删除</span>' +
            '</button>' +
          '</div>' +
        '</div>' +
        '<div class="lyric-area">' + lyricHtml + '</div>' +
        '<div class="beat-row">' +
          '<span class="beat-row-label">鼓点</span>' +
          '<div class="beat-lane' + (line.beats.length ? '' : ' is-empty') + '" data-role="beat-lane" data-line-id="' + lineId + '"' +
            ' aria-label="第 ' + (index + 1) + ' 行鼓点行">' + beatsHtml +
            (line.beats.length ? '' : '<span class="beat-placeholder">把右侧鼓点拖到这里</span>') +
          '</div>' +
        '</div>' +
      '</article>'
    );
  }

  /* ---------- 每行歌词的横向滚动与滑块 ---------- */

  function updateLyricScrollbar(shell) {
    if (!shell || !shell.isConnected) return;
    const card = shell.closest('.score-line');
    if (!card) return;
    const bar = card.querySelector('.lyric-scrollbar');
    if (!bar) return;
    const track = bar.querySelector('.lyric-slider-track');
    const thumb = bar.querySelector('.lyric-slider-thumb');
    const leftBtn = bar.querySelector('[data-action="lyric-scroll-left"]');
    const rightBtn = bar.querySelector('[data-action="lyric-scroll-right"]');
    const trackWidth = track ? track.clientWidth : 0;
    if (!track || !thumb || !trackWidth) return;
    const maxScroll = Math.max(0, shell.scrollWidth - shell.clientWidth);
    let thumbWidth;
    let left;
    if (maxScroll <= 1) {
      thumbWidth = trackWidth;
      left = 0;
    } else {
      thumbWidth = Math.max(26, Math.min(trackWidth, trackWidth * shell.clientWidth / Math.max(1, shell.scrollWidth)));
      left = (trackWidth - thumbWidth) * clamp(shell.scrollLeft / maxScroll, 0, 1);
    }
    thumb.style.width = thumbWidth.toFixed(1) + 'px';
    thumb.style.left = clamp(left, 0, Math.max(0, trackWidth - thumbWidth)).toFixed(1) + 'px';
    bar.classList.toggle('is-idle', maxScroll <= 1);
    bar.classList.toggle('can-scroll', maxScroll > 1);
    if (leftBtn) leftBtn.disabled = maxScroll <= 1 || shell.scrollLeft <= 0.5;
    if (rightBtn) rightBtn.disabled = maxScroll <= 1 || shell.scrollLeft >= maxScroll - 0.5;
    state.lyricScroll[card.dataset.lineId] = shell.scrollLeft;
  }

  function syncAllLyricScrollbars() {
    els.scoreList.querySelectorAll('.lyric-scroll-shell').forEach(updateLyricScrollbar);
  }

  function restoreLyricScrollState() {
    els.scoreList.querySelectorAll('.lyric-scroll-shell').forEach((shell) => {
      const card = shell.closest('.score-line');
      if (!card) return;
      const saved = Number(state.lyricScroll[card.dataset.lineId]);
      if (isFinite(saved) && saved > 0) shell.scrollLeft = saved;
      updateLyricScrollbar(shell);
    });
    window.requestAnimationFrame(syncAllLyricScrollbars);
  }

  function handleScoreListScroll(event) {
    const target = event.target;
    if (!target || typeof target.closest !== 'function') return;
    const shell = target.closest('.lyric-scroll-shell');
    if (!shell) return;
    updateLyricScrollbar(shell);
  }

  function scrollLyricLineByButton(lineId, direction) {
    const card = Array.from(els.scoreList.querySelectorAll('.score-line')).find((item) => item.dataset.lineId === lineId);
    const shell = card && card.querySelector('.lyric-scroll-shell');
    if (!shell) return;
    const maxScroll = Math.max(0, shell.scrollWidth - shell.clientWidth);
    if (maxScroll <= 1) return;
    const target = clamp(shell.scrollLeft + Math.max(48, shell.clientWidth * 0.55) * direction, 0, maxScroll);
    if (Math.abs(target - shell.scrollLeft) < 0.5) return;
    if (typeof shell.scrollTo === 'function') {
      shell.scrollTo({ left: target, behavior: prefersReducedMotion ? 'auto' : 'smooth' });
    } else {
      shell.scrollLeft = target;
    }
    window.setTimeout(() => updateLyricScrollbar(shell), prefersReducedMotion ? 0 : 380);
  }

  function startLyricSliderDrag(event, track) {
    const card = track.closest('.score-line');
    const shell = card && card.querySelector('.lyric-scroll-shell');
    if (!shell) return;
    const maxScroll = Math.max(0, shell.scrollWidth - shell.clientWidth);
    if (maxScroll <= 1) return;
    const thumb = track.querySelector('.lyric-slider-thumb');
    const rect = track.getBoundingClientRect();
    const thumbWidth = thumb ? thumb.getBoundingClientRect().width : 24;
    const movable = Math.max(0, rect.width - thumbWidth);
    if (movable > 0 && !event.target.closest('.lyric-slider-thumb')) {
      const desired = clamp(event.clientX - rect.left - thumbWidth / 2, 0, movable);
      shell.scrollLeft = desired / movable * maxScroll;
    }
    state.lyricSliderDrag = {
      pointerId: event.pointerId, track, shell, startX: event.clientX,
      startScrollLeft: shell.scrollLeft, maxScroll, trackWidth: rect.width, thumbWidth
    };
    track.classList.add('is-dragging');
    document.body.classList.add('is-slider-dragging');
    tryCapture(track, event.pointerId);
    if (event.cancelable) event.preventDefault();
    updateLyricScrollbar(shell);
  }

  function updateLyricSliderDrag(event) {
    const slider = state.lyricSliderDrag;
    if (!slider) return;
    const movable = Math.max(0, slider.trackWidth - slider.thumbWidth);
    if (movable <= 0) return;
    slider.shell.scrollLeft = clamp(slider.startScrollLeft + (event.clientX - slider.startX) / movable * slider.maxScroll, 0, slider.maxScroll);
    updateLyricScrollbar(slider.shell);
  }

  function endLyricSliderDrag() {
    const slider = state.lyricSliderDrag;
    state.lyricSliderDrag = null;
    document.body.classList.remove('is-slider-dragging');
    if (slider) {
      slider.track.classList.remove('is-dragging');
      updateLyricScrollbar(slider.shell);
    }
  }

  function renderEditor() {
    const lines = state.score.lines;
    const rowsPerPage = state.score.pagination.rowsPerPage;
    els.editorPane.classList.toggle('is-multi-select', state.multiSelect);
    els.multiSelectBtn.setAttribute('aria-pressed', state.multiSelect ? 'true' : 'false');
    els.multiSelectBtn.hidden = state.multiSelect;

    if (!lines.length) {
      els.scoreList.innerHTML = emptyStateHtml();
    } else {
      const pages = Math.ceil(lines.length / rowsPerPage);
      let html = '';
      for (let pageIndex = 0; pageIndex < pages; pageIndex++) {
        const start = pageIndex * rowsPerPage;
        const end = Math.min(lines.length, start + rowsPerPage);
        html += '<div class="page-guide" data-page="' + (pageIndex + 1) + '">' +
          '<span class="page-pill">第 ' + (pageIndex + 1) + ' 页</span>' +
          '<span class="page-guide-meta">本页 ' + (end - start) + ' 行' +
          (pages > 1 ? ' · 总第 ' + (start + 1) + '–' + end + ' 行' : '') + '</span></div>';
        for (let index = start; index < end; index++) html += buildLineHtml(lines[index], index);
        if (pageIndex < pages - 1) {
          html += '<div class="page-break" role="separator" aria-label="分页边界：第 ' + (pageIndex + 1) + ' 页结束，第 ' + (pageIndex + 2) + ' 页开始">' +
            '<span>第 ' + (pageIndex + 1) + ' 页结束</span><i aria-hidden="true"></i><span>第 ' + (pageIndex + 2) + ' 页开始</span></div>';
        }
      }
      html += '<div class="list-end-hint">— 到底啦，继续添加下一行吧 —</div>';
      els.scoreList.innerHTML = html;
    }
    renderMultiToolbar();
    updatePaginationStrip();
    restoreLyricScrollState();
  }

  function renderPalette() {
    if (!state.score.palette.length && state.paletteManaging) state.paletteManaging = false;
    const managing = state.paletteManaging && state.score.palette.length > 0;
    els.palettePane.classList.toggle('is-managing', managing);
    els.managePaletteBtn.hidden = state.score.palette.length === 0;
    els.managePaletteBtn.textContent = managing ? '完成管理' : '管理';
    els.managePaletteBtn.setAttribute('aria-pressed', managing ? 'true' : 'false');
    els.managePaletteBtn.classList.toggle('is-active', managing);
    const color = core.sanitizeColor(state.score.settings.beatColor, '#000000');
    els.paletteList.innerHTML = state.score.palette.map((item) => {
      const symbol = item.symbol;
      const length = Array.from(symbol).length;
      const sizeClass = length > 8 ? 'is-xlong' : length > 4 ? 'is-long' : length > 2 ? 'is-medium' : '';
      const safeId = escapeHtml(item.id);
      return '<div class="palette-entry" data-palette-id="' + safeId + '">' +
        '<button type="button" class="palette-item ' + sizeClass + '" data-symbol="' + escapeHtml(symbol) + '" data-palette-id="' + safeId + '"' +
          ' style="color:' + color + '" aria-label="按住拖动鼓点 ' + escapeHtml(symbol) + '">' + escapeHtml(symbol) + '</button>' +
        '<button type="button" class="palette-remove" data-action="remove-palette" data-palette-id="' + safeId + '"' +
          ' aria-label="删除待选符号 ' + escapeHtml(symbol) + '" title="从待选区和谱面中删除这个鼓点">×</button>' +
      '</div>';
    }).join('');
    els.paletteEmpty.hidden = state.score.palette.length > 0;
  }

  function renderAll() {
    renderHeader();
    renderResumeBar();
    renderEditor();
    renderPalette();
    renderFooter();
    if (!els.draftsModal.hidden) renderDraftsModal();
  }

  /* =======================================================
     草稿箱
     ======================================================= */

  function renderDraftsModal() {
    let linked = getCurrentDraft();
    if (state.currentDraftId && !linked) state.currentDraftId = null;
    const summary = draftSummary(state.score);
    els.currentDraftTitle.textContent = linked ? linked.name : '尚未存入草稿箱';
    els.currentDraftMeta.textContent = '自动保存于 ' + formatTimestamp(linked ? linked.updatedAt : (state.workspaceUpdatedAt || Date.now())) + ' · ' + summary;
    els.saveCurrentDraftBtn.textContent = linked ? '重命名当前草稿' : '保存为草稿';
    els.saveAsDraftBtn.hidden = !linked;

    const sorted = state.drafts.slice().sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
    els.draftListCount.textContent = String(sorted.length);
    els.draftsEmpty.hidden = sorted.length > 0;
    els.draftList.innerHTML = sorted.map((draft) => {
      const isCurrent = draft.id === state.currentDraftId;
      const id = escapeHtml(draft.id);
      return '<article class="draft-card' + (isCurrent ? ' is-current' : '') + '" data-draft-id="' + id + '">' +
        '<div class="draft-card-main">' +
          '<div class="draft-name-row"><strong>' + escapeHtml(draft.name) + '</strong>' +
          (isCurrent ? '<span class="draft-current-tag">当前</span>' : '') + '</div>' +
          '<span class="draft-meta">' + escapeHtml(draftSummary(draft.score)) + ' · 更新于 ' + escapeHtml(formatTimestamp(draft.updatedAt)) + '</span>' +
        '</div>' +
        '<div class="draft-card-actions">' +
          '<button type="button" class="draft-action draft-action--open" data-draft-action="open" data-draft-id="' + id + '"' + (isCurrent ? ' disabled' : '') + '>' + (isCurrent ? '正在编辑' : '打开') + '</button>' +
          '<button type="button" class="draft-action" data-draft-action="rename" data-draft-id="' + id + '">重命名</button>' +
          '<button type="button" class="draft-action draft-action--danger" data-draft-action="delete" data-draft-id="' + id + '">删除</button>' +
        '</div>' +
      '</article>';
    }).join('');
  }

  function openDraftsModal() {
    cancelActiveDrag();
    renderDraftsModal();
    openModal('drafts', { focusEl: els.draftsModal.querySelector('.modal-close') });
  }

  function resetTransientEditorState() {
    state.editingLineId = null;
    state.lyricDraft = '';
    state.multiSelect = false;
    state.selectedLineIds = [];
    state.paletteManaging = false;
    state.lyricScroll = {};
    if (state.lyricSliderDrag) endLyricSliderDrag();
    state.preview.document = null;
    state.preview.pageIndex = 0;
    state.resumeNotice = false;
  }

  function applyLoadDraft(draftId) {
    const draft = state.drafts.find((item) => item.id === draftId);
    if (!draft) return;
    cancelActiveDrag();
    closeModal('drafts', { skipFocus: true });
    state.score = cloneJson(draft.score);
    state.currentDraftId = draft.id;
    resetTransientEditorState();
    renderAll();
    els.scoreScroll.scrollTop = 0;
    const ok = saveNow();
    showToast(ok ? '已打开草稿「' + draft.name + '」' : '草稿已打开，但本地存储写入失败');
  }

  function requestLoadDraft(draftId) {
    const draft = state.drafts.find((item) => item.id === draftId);
    if (!draft) return;
    if (state.currentDraftId === draftId) {
      closeModal('drafts', { skipFocus: true });
      state.resumeNotice = false;
      renderResumeBar();
      showToast('正在编辑这份草稿');
      return;
    }
    if (state.currentDraftId === null && core.hasScoreContent(state.score)) {
      openConfirm({
        title: '打开其他草稿？',
        message: '当前编辑还没有存入草稿箱，打开所选草稿后会被覆盖。可以先取消，把当前编辑“保存为草稿”。',
        confirmText: '仍然打开',
        danger: true,
        action: () => applyLoadDraft(draftId)
      });
    } else {
      applyLoadDraft(draftId);
    }
  }

  function applyNewBlankDraft() {
    cancelActiveDrag();
    closeModal('drafts', { skipFocus: true });
    state.score = core.createBlankScore();
    state.currentDraftId = null;
    resetTransientEditorState();
    renderAll();
    els.scoreScroll.scrollTop = 0;
    saveNow();
    showToast('已新建空白草稿');
  }

  function requestNewBlankDraft() {
    if (state.currentDraftId === null && core.hasScoreContent(state.score)) {
      openConfirm({
        title: '新建空白草稿？',
        message: '当前编辑还没有存入草稿箱，新建后会被清空。已保存的草稿不会受影响。可以先取消并保存当前草稿。',
        confirmText: '新建空白',
        danger: true,
        action: applyNewBlankDraft
      });
    } else {
      applyNewBlankDraft();
    }
  }

  function openDraftDialog(mode, draftId) {
    const current = getCurrentDraft();
    let name = '';
    if (mode === 'rename') {
      const draft = state.drafts.find((item) => item.id === draftId);
      if (!draft) return;
      state.draftDialog = { mode: 'rename', draftId: draft.id };
      name = draft.name;
      els.saveDraftHeading.textContent = '修改草稿名称。';
      els.saveDraftDesc.textContent = '只会修改名称，不会改变歌词、鼓点、行样式与分页设置。';
      els.saveDraftSubmitBtn.textContent = '保存名称';
    } else {
      state.draftDialog = { mode: 'new', draftId: null };
      if (current) name = current.name + ' 副本';
      else name = core.normalizeSpace(state.score.title) || ('草稿 ' + (state.drafts.length + 1));
      els.saveDraftHeading.textContent = '给这份草稿起个名字。';
      els.saveDraftDesc.textContent = '保存后，当前编辑会与这份草稿关联；之后每次修改都会自动更新它。以后可以随时在草稿箱里打开或另存。';
      els.saveDraftSubmitBtn.textContent = '保存草稿';
    }
    name = truncateChars(core.normalizeSpace(name) || '未命名草稿', MAX_DRAFT_NAME);
    els.draftNameInput.value = name;
    els.draftNameCount.textContent = String(Array.from(name).length);
    els.draftNameError.hidden = true;
    els.draftNameInput.classList.remove('is-invalid');
    openModal('saveDraft', { focusEl: els.draftNameInput, selectText: true });
  }

  function submitDraftDialog(event) {
    if (event) event.preventDefault();
    const dialog = state.draftDialog;
    if (!dialog) return;
    const name = truncateChars(core.normalizeSpace(els.draftNameInput.value), MAX_DRAFT_NAME);
    if (!name) {
      els.draftNameError.textContent = '请给草稿起一个名字。';
      els.draftNameError.hidden = false;
      els.draftNameInput.classList.add('is-invalid');
      els.draftNameInput.focus();
      return;
    }
    if (dialog.mode === 'new') {
      const now = Date.now();
      const draft = {
        id: core.uid('draft'), name: name, score: cloneJson(state.score), createdAt: now, updatedAt: now
      };
      state.drafts.push(draft);
      state.currentDraftId = draft.id;
      const ok = saveNow();
      closeModal('saveDraft');
      renderHeader();
      renderResumeBar();
      renderDraftsModal();
      showToast(ok ? '已保存草稿「' + name + '」' : '草稿已放入会话，但本地存储写入失败');
    } else {
      const draft = state.drafts.find((item) => item.id === dialog.draftId);
      if (!draft) {
        closeModal('saveDraft');
        return;
      }
      draft.name = name;
      const ok = saveNow();
      closeModal('saveDraft');
      renderHeader();
      renderResumeBar();
      renderDraftsModal();
      showToast(ok ? '草稿名称已更新' : '名称已更新，但本地存储写入失败');
    }
  }

  function requestDeleteDraft(draftId) {
    const draft = state.drafts.find((item) => item.id === draftId);
    if (!draft) return;
    const isCurrent = state.currentDraftId === draft.id;
    openConfirm({
      title: '删除草稿「' + draft.name + '」？',
      message: isCurrent
        ? '这是当前正在编辑的草稿。删除后草稿记录会移除，但当前编辑内容会继续保留在编辑区，并变成“尚未存入草稿箱”的状态，不会丢失。'
        : '删除后不可恢复。',
      confirmText: '删除草稿',
      danger: true,
      action: () => {
        const index = state.drafts.findIndex((item) => item.id === draftId);
        if (index >= 0) state.drafts.splice(index, 1);
        if (state.currentDraftId === draftId) state.currentDraftId = null;
        saveNow();
        renderHeader();
        renderResumeBar();
        renderDraftsModal();
        showToast(isCurrent ? '草稿已删除，当前编辑仍保留' : '草稿已删除');
      }
    });
  }

  function handleDraftListClick(event) {
    const button = event.target.closest('[data-draft-action]');
    if (!button) return;
    const draftId = button.dataset.draftId;
    const action = button.dataset.draftAction;
    if (!draftId) return;
    if (action === 'open') requestLoadDraft(draftId);
    else if (action === 'rename') openDraftDialog('rename', draftId);
    else if (action === 'delete') requestDeleteDraft(draftId);
  }

  /* =======================================================
     模态弹窗基础
     ======================================================= */

  function updateBodyModalClass() {
    document.body.classList.toggle('modal-open', state.modalStack.length > 0);
  }

  function openModal(name, options) {
    const opts = options || {};
    const el = MODAL_ELEMENTS[name];
    if (!el || state.modalStack.some((entry) => entry.name === name)) return;
    if (state.toastTimer) {
      window.clearTimeout(state.toastTimer);
      state.toastTimer = null;
    }
    els.toast.classList.remove('is-visible');
    const returnFocus = opts.returnFocus || (document.activeElement instanceof HTMLElement ? document.activeElement : null);
    el.hidden = false;
    const entry = { name, el, returnFocus };
    state.modalStack.push(entry);
    updateBodyModalClass();
    const focusTarget = opts.focusEl || el.querySelector(
      'input:not([type="radio"]):not([type="range"]):not([type="color"]):not([type="checkbox"]), textarea, button:not([disabled])'
    );
    window.setTimeout(() => {
      if (el.hidden || !state.modalStack.includes(entry)) return;
      if (focusTarget && focusTarget.getClientRects().length) {
        focusTarget.focus({ preventScroll: true });
        if (opts.selectText && typeof focusTarget.select === 'function') {
          try { focusTarget.select(); } catch (error) { /* ignore */ }
        }
      }
    }, 35);
  }

  function closeModal(name, options) {
    const opts = options || {};
    let index = -1;
    if (name) {
      for (let i = state.modalStack.length - 1; i >= 0; i--) {
        if (state.modalStack[i].name === name) { index = i; break; }
      }
    } else if (state.modalStack.length) {
      index = state.modalStack.length - 1;
    }
    if (index < 0) return;
    const entry = state.modalStack.splice(index, 1)[0];
    if (entry.name === 'preview' && state.fullscreen.open) exitFullscreenPreview({ skipFocus: true });
    entry.el.hidden = true;
    updateBodyModalClass();
    if (entry.name === 'preview') {
      state.preview.document = null;
      state.preview.pageIndex = 0;
      // 若后台仍有导出在生成，保留 busy 状态；完成时会自动恢复按钮。
    }
    if (entry.name === 'line') state.lineStyleDraft = null;
    if (entry.name === 'paste') state.pasteDraft = '';
    if (!opts.skipFocus && entry.returnFocus && entry.returnFocus.isConnected &&
      typeof entry.returnFocus.focus === 'function') {
      entry.returnFocus.focus({ preventScroll: true });
    }
  }

  function openConfirm(options) {
    const opts = options || {};
    state.confirmAction = typeof opts.action === 'function' ? opts.action : null;
    els.confirmTitle.textContent = opts.title || '确认操作';
    els.confirmMessage.textContent = opts.message || '';
    els.confirmOkBtn.textContent = opts.confirmText || '确定';
    const danger = opts.danger !== false;
    els.confirmOkBtn.classList.toggle('btn--danger', danger);
    els.confirmOkBtn.classList.toggle('btn--ink', !danger);
    els.confirmIcon.innerHTML = '<svg class="icon"><use href="#' + (danger ? 'i-trash' : 'i-alert') + '"></use></svg>';
    openModal('confirm', { focusEl: els.confirmCancelBtn });
  }

  function cancelConfirm() {
    state.confirmAction = null;
    closeModal('confirm');
  }

  function acceptConfirm() {
    const action = state.confirmAction;
    state.confirmAction = null;
    closeModal('confirm');
    if (action) action();
  }

  function trapModalFocus(event) {
    if (event.key !== 'Tab' || !state.modalStack.length) return;
    const top = state.modalStack[state.modalStack.length - 1];
    const focusables = Array.from(top.el.querySelectorAll(
      'button:not([disabled]), input:not([disabled]), textarea:not([disabled]), select:not([disabled]), [href], [tabindex]:not([tabindex="-1"])'
    )).filter((el) => el.getClientRects().length > 0);
    if (!focusables.length) return;
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    if (event.shiftKey && (document.activeElement === first || !top.el.contains(document.activeElement))) {
      event.preventDefault(); last.focus();
    } else if (!event.shiftKey && (document.activeElement === last || !top.el.contains(document.activeElement))) {
      event.preventDefault(); first.focus();
    }
  }

  /* =======================================================
     标题与新增待选符号
     ======================================================= */

  function updateTitleCount() { els.titleCount.textContent = String(Array.from(els.titleInput.value).length); }
  function hideTitleError() { els.titleError.hidden = true; els.titleInput.classList.remove('is-invalid'); }

  function openTitleModal() {
    cancelActiveDrag();
    els.titleInput.value = state.score.title;
    updateTitleCount();
    hideTitleError();
    openModal('title', { focusEl: els.titleInput, selectText: true });
  }

  function submitTitle(event) {
    if (event) event.preventDefault();
    const title = truncateChars(core.normalizeSpace(els.titleInput.value), core.MAX_TITLE_CHARS);
    state.score.title = title;
    closeModal('title');
    renderAll();
    scheduleSave();
    showToast(title ? '标题已更新' : '已留空标题，成品将不显示标题');
  }

  function hideBeatError() { els.beatError.hidden = true; els.beatInput.classList.remove('is-invalid'); }

  function openBeatModal() {
    cancelActiveDrag();
    els.beatInput.value = '';
    hideBeatError();
    openModal('beat', { focusEl: els.beatInput });
  }

  function submitBeat(event) {
    if (event) event.preventDefault();
    const value = els.beatInput.value;
    const result = core.addPaletteSymbol(state.score, value);
    if (!result.ok) {
      els.beatError.textContent = result.error;
      els.beatError.hidden = false;
      els.beatInput.classList.add('is-invalid');
      els.beatInput.focus();
      return;
    }
    state.score.palette = result.palette;
    closeModal('beat');
    renderPalette();
    scheduleSave();
    window.requestAnimationFrame(() => { els.paletteScroll.scrollTop = els.paletteScroll.scrollHeight; });
    showToast('已添加待选鼓点「' + result.symbol + '」');
  }

  function requestRemovePalette(paletteId) {
    const item = state.score.palette.find((entry) => entry.id === paletteId);
    if (!item) return;
    const usage = core.getPaletteUsage(state.score, paletteId);
    const used = usage.affectedBeats > 0;
    const extraOccurrences = usage.removedOccurrences > usage.affectedBeats
      ? '（共 ' + usage.removedOccurrences + ' 处符号）' : '';
    openConfirm({
      title: '删除待选符号「' + item.symbol + '」？',
      message: used
        ? '⚠ 这个鼓点已经在谱面中使用：涉及 ' + usage.affectedLines + ' 行、' + usage.affectedBeats + ' 个鼓点项' + extraOccurrences + '。删除待选符号后，谱面中由它产生的鼓点会一并移除（连写词组中只移除这个符号，其余符号保留）。此操作不可撤销。'
        : '「' + item.symbol + '」还没有被放到谱面中。删除后不会再出现在待选区。',
      confirmText: used ? '删除并清理 ' + usage.affectedBeats + ' 个鼓点项' : '删除待选符号',
      danger: true,
      action: () => {
        const result = core.removePaletteSymbol(state.score, paletteId);
        if (!result.removed) return;
        state.score = result.score;
        if (!state.score.palette.length) state.paletteManaging = false;
        renderAll();
        scheduleSave();
        showToast(result.affectedBeats
          ? '已删除待选符号，并清理 ' + result.affectedBeats + ' 个鼓点项'
          : '已删除待选符号「' + item.symbol + '」');
      }
    });
  }

  function togglePaletteManage() {
    if (!state.score.palette.length) return;
    state.paletteManaging = !state.paletteManaging;
    state.pending = null;
    renderPalette();
  }

  function handlePaletteClick(event) {
    const remove = event.target.closest('[data-action="remove-palette"]');
    if (!remove) return;
    requestRemovePalette(remove.dataset.paletteId);
  }

  /* =======================================================
     整段歌词粘贴
     ======================================================= */

  function parsePasteText(text) {
    const normalized = String(text == null ? '' : text).replace(/\r\n?/g, '\n');
    const lines = normalized.split('\n').map((line) => core.normalizeLyricText(line));
    while (lines.length && lines[lines.length - 1] === '') lines.pop();
    while (lines.length && lines[0] === '') lines.shift();
    if (!lines.length) return { ok: false, lines: [], error: '请先粘贴歌词内容。' };
    const tooLong = [];
    lines.forEach((line, index) => {
      if (Array.from(line).length > core.MAX_CHARS_PER_LINE) tooLong.push(index + 1);
    });
    if (tooLong.length) {
      return {
        ok: false, lines: [],
        error: '第 ' + tooLong.slice(0, 4).join('、') + (tooLong.length > 4 ? ' 等' : '') +
          ' 行超过单行 ' + core.MAX_CHARS_PER_LINE + ' 字符上限，请手动断行后重试（不会自动截断或按标点拆分）。'
      };
    }
    return { ok: true, lines: lines, error: '' };
  }

  function updatePasteStats() {
    const value = els.pasteInput.value;
    const parsed = parsePasteText(value);
    if (parsed.ok) {
      els.pasteStats.textContent = '将排入 ' + parsed.lines.length + ' 行';
    } else if (!value.trim()) {
      els.pasteStats.textContent = '0 行';
    } else {
      const normalized = value.replace(/\r\n?/g, '\n').split('\n').map((line) => core.normalizeLyricText(line));
      while (normalized.length && normalized[normalized.length - 1] === '') normalized.pop();
      while (normalized.length && normalized[0] === '') normalized.shift();
      els.pasteStats.textContent = '共 ' + normalized.length + ' 行（有内容需要处理）';
    }
  }

  function openPasteModal() {
    cancelActiveDrag();
    if (state.editingLineId) confirmLyricEdit();
    state.pasteDraft = '';
    els.pasteInput.value = '';
    els.pasteError.hidden = true;
    els.pasteInput.classList.remove('is-invalid');
    updatePasteStats();
    openModal('paste', { focusEl: els.pasteInput });
  }

  function submitPaste(event) {
    if (event) event.preventDefault();
    const parsed = parsePasteText(els.pasteInput.value);
    if (!parsed.ok) {
      els.pasteError.textContent = parsed.error;
      els.pasteError.hidden = false;
      els.pasteInput.classList.add('is-invalid');
      els.pasteInput.focus();
      return;
    }
    const remaining = state.score.lines.slice();
    while (remaining.length) {
      const last = remaining[remaining.length - 1];
      if (last.lyricChars.length === 0 && last.beats.length === 0) remaining.pop();
      else break;
    }
    if (remaining.length + parsed.lines.length > core.MAX_LINES) {
      els.pasteError.textContent = '排入后将有 ' + (remaining.length + parsed.lines.length) + ' 行，超过最多 ' + core.MAX_LINES + ' 行的上限。请减少内容或分批粘贴。';
      els.pasteError.hidden = false;
      els.pasteInput.focus();
      return;
    }
    const newLines = parsed.lines.map((text) => core.createLine(text));
    state.score.lines = remaining.concat(newLines);
    state.editingLineId = null;
    state.lyricDraft = '';
    closeModal('paste');
    state.pasteDraft = '';
    renderAll();
    scheduleSave();
    window.requestAnimationFrame(() => { els.scoreScroll.scrollTop = els.scoreScroll.scrollHeight; });
    showToast('已按换行排入 ' + newLines.length + ' 行歌词');
  }

  /* =======================================================
     全局设置
     ======================================================= */

  function buildSettingsDraft(score) {
    return Object.assign({}, core.normalizeSettings(score.settings), {
      rowsPerPage: score.pagination.rowsPerPage
    });
  }

  function setSettingsError(message) {
    els.settingsError.textContent = message || '';
    els.settingsError.hidden = !message;
  }

  function setColorField(field, value, options) {
    const opts = options || {};
    const draft = state.settingsDraft;
    const hexEl = field === 'lyricColor' ? els.lyricColorHex : els.beatColorHex;
    const picker = field === 'lyricColor' ? els.lyricColorPicker : els.beatColorPicker;
    const block = els.settingsForm.querySelector('[data-color-block="' + field + '"]');
    const valid = core.isValidColor(value);
    const normalized = valid ? core.sanitizeColor(value, '#000000') : '';
    if (draft) draft[field] = valid ? normalized : value;
    if (opts.writeInput !== false) hexEl.value = value;
    hexEl.classList.toggle('is-invalid', !valid);
    if (valid) picker.value = normalized;
    if (block) {
      block.style.setProperty('--dot-color', valid ? normalized : 'transparent');
      block.querySelectorAll('.swatch').forEach((button) => {
        button.classList.toggle('is-active', valid && button.dataset.color === normalized);
      });
    }
    return valid;
  }

  function updateFontRange(field) {
    const input = field === 'lyricFontSize' ? els.lyricFontRange : els.beatFontRange;
    const output = field === 'lyricFontSize' ? els.lyricFontOutput : els.beatFontOutput;
    const value = Number(state.settingsDraft[field]);
    const min = Number(input.min);
    const max = Number(input.max);
    input.value = String(value);
    output.innerHTML = String(value) + '<span>px</span>';
    input.style.setProperty('--range-pct', ((value - min) / (max - min) * 100).toFixed(2) + '%');
  }

  function updatePaginationStepperState() {
    const draft = state.settingsDraft;
    if (!draft) return;
    const rows = Number(draft.rowsPerPage);
    els.rowsPerPageMinusBtn.disabled = Number.isFinite(rows) && rows <= core.MIN_ROWS_PER_PAGE;
    els.rowsPerPagePlusBtn.disabled = Number.isFinite(rows) && rows >= core.MAX_ROWS_PER_PAGE;
  }

  function syncSettingsForm() {
    const draft = state.settingsDraft;
    if (!draft) return;
    setColorField('lyricColor', draft.lyricColor);
    setColorField('beatColor', draft.beatColor);
    updateFontRange('lyricFontSize');
    updateFontRange('beatFontSize');
    els.settingsForm.querySelectorAll('[data-layout-radio]').forEach((radio) => {
      radio.checked = radio.value === draft.exportLayout;
    });
    els.rowsPerPageInput.value = String(draft.rowsPerPage);
    updatePaginationStepperState();
    els.creditInput.value = draft.credit || '';
    els.creditCount.textContent = String(Array.from(els.creditInput.value).length);
  }

  function openSettingsModal() {
    cancelActiveDrag();
    state.settingsDraft = buildSettingsDraft(state.score);
    setSettingsError('');
    syncSettingsForm();
    openModal('settings', { focusEl: els.settingsModal.querySelector('.modal-close--static') });
  }

  function adjustPaginationDraft(delta) {
    const draft = state.settingsDraft;
    if (!draft) return;
    const base = Number(draft.rowsPerPage);
    const current = Number.isFinite(base) && base > 0 ? Math.round(base) : core.DEFAULT_ROWS_PER_PAGE;
    const next = clamp(current + delta, core.MIN_ROWS_PER_PAGE, core.MAX_ROWS_PER_PAGE);
    draft.rowsPerPage = next;
    els.rowsPerPageInput.value = String(next);
    setSettingsError('');
    updatePaginationStepperState();
  }

  function handleSettingsInput(event) {
    if (!state.settingsDraft) return;
    const target = event.target;
    if (target.dataset.colorHex) {
      setSettingsError('');
      const field = target.dataset.colorHex;
      const value = target.value.trim();
      const valid = core.isValidColor(value);
      const normalized = valid ? core.sanitizeColor(value, '#000000') : '';
      state.settingsDraft[field] = valid ? normalized : value;
      target.classList.toggle('is-invalid', !valid);
      const block = target.closest('[data-color-block]');
      if (block) block.style.setProperty('--dot-color', valid ? normalized : 'transparent');
      if (valid) {
        const picker = field === 'lyricColor' ? els.lyricColorPicker : els.beatColorPicker;
        picker.value = normalized;
        block.querySelectorAll('.swatch').forEach((button) => {
          button.classList.toggle('is-active', button.dataset.color === normalized);
        });
      } else if (block) {
        block.querySelectorAll('.swatch').forEach((button) => button.classList.remove('is-active'));
      }
    } else if (target.dataset.colorPicker) {
      setSettingsError('');
      const field = target.dataset.colorPicker;
      const hexEl = field === 'lyricColor' ? els.lyricColorHex : els.beatColorHex;
      hexEl.value = target.value;
      setColorField(field, target.value);
    } else if (target.dataset.fontRange) {
      setSettingsError('');
      state.settingsDraft[target.dataset.fontRange] = Number(target.value);
      updateFontRange(target.dataset.fontRange);
    } else if (target === els.creditInput) {
      state.settingsDraft.credit = target.value;
      els.creditCount.textContent = String(Array.from(target.value).length);
    } else if (target === els.rowsPerPageInput) {
      setSettingsError('');
      state.settingsDraft.rowsPerPage = target.value === '' ? '' : Number(target.value);
      updatePaginationStepperState();
    }
  }

  function handleSettingsChange(event) {
    if (!state.settingsDraft) return;
    const target = event.target;
    if (target.matches('input[name="exportLayout"]')) {
      state.settingsDraft.exportLayout = target.value === 'single' ? 'single' : 'double';
    } else if (target.dataset.colorHex && core.isValidColor(target.value)) {
      setColorField(target.dataset.colorHex, target.value);
    }
  }

  function handleSettingsClick(event) {
    if (!state.settingsDraft) return;
    const swatch = event.target.closest('.swatch');
    if (swatch && swatch.dataset.color) {
      const block = swatch.closest('[data-color-block]');
      const field = block && block.dataset.colorBlock;
      if (field === 'lyricColor' || field === 'beatColor') {
        setSettingsError('');
        setColorField(field, swatch.dataset.color);
      }
      return;
    }
    if (event.target.closest('#rowsPerPageMinusBtn')) adjustPaginationDraft(-1);
    else if (event.target.closest('#rowsPerPagePlusBtn')) adjustPaginationDraft(1);
  }

  function submitSettings(event) {
    if (event) event.preventDefault();
    const draft = state.settingsDraft;
    if (!draft) return;
    if (!core.isValidColor(draft.lyricColor)) {
      setSettingsError('歌词颜色格式不正确，请输入 #RGB 或 #RRGGBB，例如 #1f4d3d。');
      els.lyricColorHex.focus(); els.lyricColorHex.classList.add('is-invalid');
      return;
    }
    if (!core.isValidColor(draft.beatColor)) {
      setSettingsError('鼓点颜色格式不正确，请输入 #RGB 或 #RRGGBB，例如 #a4492d。');
      els.beatColorHex.focus(); els.beatColorHex.classList.add('is-invalid');
      return;
    }
    const rows = Number(draft.rowsPerPage);
    if (draft.rowsPerPage === '' || !Number.isInteger(rows) || rows < core.MIN_ROWS_PER_PAGE || rows > core.MAX_ROWS_PER_PAGE) {
      setSettingsError('每页行数需为 ' + core.MIN_ROWS_PER_PAGE + '–' + core.MAX_ROWS_PER_PAGE + ' 的整数。');
      els.rowsPerPageInput.focus();
      try { els.rowsPerPageInput.select(); } catch (error) { /* ignore */ }
      return;
    }
    state.score.settings = core.normalizeSettings({
      lyricColor: core.sanitizeColor(draft.lyricColor, '#000000'),
      beatColor: core.sanitizeColor(draft.beatColor, '#000000'),
      lyricFontSize: draft.lyricFontSize,
      beatFontSize: draft.beatFontSize,
      exportLayout: draft.exportLayout,
      credit: draft.credit
    });
    state.score.pagination = core.normalizePagination({ rowsPerPage: rows });
    closeModal('settings');
    renderAll();
    scheduleSave();
    showToast('设置已更新');
  }

  function resetStyleDraft() {
    if (!state.settingsDraft) return;
    const credit = state.settingsDraft.credit || '';
    const draft = Object.assign(core.createDefaultSettings(), { credit: credit, rowsPerPage: core.DEFAULT_ROWS_PER_PAGE });
    state.settingsDraft = draft;
    setSettingsError('');
    syncSettingsForm();
    showToast('已恢复默认全局样式，点击“应用设置”后生效');
  }

  /* =======================================================
     单行独立样式
     ======================================================= */

  function lineColorElements(field) {
    if (field === 'lyricColor') {
      return { hex: els.lineLyricColorHex, picker: els.lineLyricColorPicker };
    }
    return { hex: els.lineBeatColorHex, picker: els.lineBeatColorPicker };
  }

  function setLineColorField(field, value, options) {
    const opts = options || {};
    const draft = state.lineStyleDraft;
    if (!draft) return false;
    const fieldEls = lineColorElements(field);
    const block = els.lineStyleForm.querySelector('[data-line-color-block="' + field + '"]');
    const valid = core.isValidColor(value);
    const normalized = valid ? core.sanitizeColor(value, '#000000') : '';
    draft[field] = valid ? normalized : value;
    draft[field + 'Invalid'] = !valid;
    draft[field + 'Norm'] = normalized;
    if (opts.writeInput !== false) fieldEls.hex.value = value;
    fieldEls.hex.classList.toggle('is-invalid', !valid);
    if (valid) fieldEls.picker.value = normalized;
    if (block) {
      block.style.setProperty('--dot-color', valid ? normalized : 'transparent');
      block.querySelectorAll('.swatch').forEach((button) => {
        button.classList.toggle('is-active', valid && button.dataset.lineColor === normalized);
      });
    }
    return valid;
  }

  function updateLineFontRange(key) {
    const input = key === 'lyricFontSize' ? els.lineLyricFontRange : els.lineBeatFontRange;
    const output = key === 'lyricFontSize' ? els.lineLyricFontOutput : els.lineBeatFontOutput;
    const value = Number(state.lineStyleDraft[key]);
    const min = Number(input.min);
    const max = Number(input.max);
    input.value = String(value);
    output.innerHTML = String(value) + '<span>px</span>';
    input.style.setProperty('--range-pct', ((value - min) / (max - min) * 100).toFixed(2) + '%');
  }

  function syncLineStyleForm() {
    const draft = state.lineStyleDraft;
    if (!draft) return;
    els.lineStyleForm.querySelectorAll('.mode-pill').forEach((button) => {
      const active = button.dataset.lineMode === draft.mode;
      button.classList.toggle('is-active', active);
      button.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
    const custom = draft.mode === 'custom';
    els.lineCustomControls.hidden = !custom;
    els.lineGlobalPreview.hidden = custom;
    const currentlyCustom = !!draft.currentlyCustom;
    els.lineStyleStatus.classList.toggle('is-custom', currentlyCustom);
    els.lineStyleStatusText.textContent = '当前使用：' + (currentlyCustom ? '独立设置' : '跟随全局');
    if (custom) {
      els.lineStyleStatusHint.textContent = currentlyCustom
        ? '修改下面的颜色与字号后，点击“应用这一行”保存。'
        : '下面已展开独立设置控件；修改并点击“应用这一行”后，这一行将改为独立设置。';
    } else {
      els.lineStyleStatusHint.textContent = currentlyCustom
        ? '点击“应用这一行”后，这一行会恢复跟随全局。'
        : '这一行正在跟随全局设置。';
    }
    const g = state.score.settings;
    els.lineGlobalPreview.textContent = '跟随全局时，这一行将使用：歌词 ' + g.lyricColor + ' · 鼓点 ' + g.beatColor +
      ' · 歌词字号 ' + g.lyricFontSize + 'px · 鼓点字号 ' + g.beatFontSize + 'px';
    setLineColorField('lyricColor', draft.lyricColor);
    setLineColorField('beatColor', draft.beatColor);
    updateLineFontRange('lyricFontSize');
    updateLineFontRange('beatFontSize');
    els.lineStyleError.hidden = true;
    els.lineStyleError.textContent = '';
  }

  function openLineStyleModal(lineId) {
    const index = findLineIndex(lineId);
    if (index < 0) return;
    cancelActiveDrag();
    const line = state.score.lines[index];
    const eff = effectiveStyleForLine(line);
    state.lineStyleDraft = {
      lineId: line.id,
      lineIndex: index,
      // 默认优先展示独立设置控件；即使当前跟随全局，也先展开可编辑的独立值。
      mode: 'custom',
      currentlyCustom: eff.isCustom,
      lyricColor: eff.lyricColor,
      beatColor: eff.beatColor,
      lyricFontSize: eff.lyricFontSize,
      beatFontSize: eff.beatFontSize,
      lyricColorInvalid: false,
      beatColorInvalid: false,
      lyricColorNorm: eff.lyricColor,
      beatColorNorm: eff.beatColor
    };
    els.lineStyleDesc.textContent = '第 ' + (index + 1) + ' 行：可以只改这一行的歌词颜色、鼓点颜色与字号；其他行继续跟随总设置。';
    syncLineStyleForm();
    openModal('line', { focusEl: els.lineStyleModal.querySelector('.modal-close') });
  }

  function handleLineStyleInput(event) {
    const draft = state.lineStyleDraft;
    if (!draft) return;
    const target = event.target;
    if (target.dataset.lineColorHex) {
      els.lineStyleError.hidden = true;
      const field = target.dataset.lineColorHex;
      const value = target.value.trim();
      const valid = core.isValidColor(value);
      const normalized = valid ? core.sanitizeColor(value, '#000000') : '';
      draft[field] = value;
      draft[field + 'Invalid'] = !valid;
      draft[field + 'Norm'] = normalized;
      target.classList.toggle('is-invalid', !valid);
      const block = target.closest('[data-line-color-block]');
      if (block) {
        block.style.setProperty('--dot-color', valid ? normalized : 'transparent');
        if (valid) {
          lineColorElements(field).picker.value = normalized;
          block.querySelectorAll('.swatch').forEach((button) => {
            button.classList.toggle('is-active', button.dataset.lineColor === normalized);
          });
        } else {
          block.querySelectorAll('.swatch').forEach((button) => button.classList.remove('is-active'));
        }
      }
    } else if (target.dataset.lineColorPicker) {
      els.lineStyleError.hidden = true;
      const field = target.dataset.lineColorPicker;
      const fieldEls = lineColorElements(field);
      fieldEls.hex.value = target.value;
      setLineColorField(field, target.value);
    } else if (target.dataset.lineFontRange) {
      els.lineStyleError.hidden = true;
      const key = target.dataset.lineFontRange;
      draft[key] = Number(target.value);
      updateLineFontRange(key);
    }
  }

  function handleLineStyleChange(event) {
    const target = event.target;
    if (state.lineStyleDraft && target.dataset.lineColorHex && core.isValidColor(target.value)) {
      setLineColorField(target.dataset.lineColorHex, target.value.trim());
    }
  }

  function handleLineStyleClick(event) {
    const draft = state.lineStyleDraft;
    if (!draft) return;
    const modeButton = event.target.closest('[data-line-mode]');
    if (modeButton) {
      const mode = modeButton.dataset.lineMode === 'custom' ? 'custom' : 'global';
      draft.mode = mode;
      syncLineStyleForm();
      return;
    }
    const swatch = event.target.closest('.swatch');
    if (swatch && swatch.dataset.lineColor) {
      const container = swatch.closest('[data-line-swatches]');
      const field = container && container.dataset.lineSwatches;
      if (field === 'lyricColor' || field === 'beatColor') {
        els.lineStyleError.hidden = true;
        lineColorElements(field).hex.value = swatch.dataset.lineColor;
        setLineColorField(field, swatch.dataset.lineColor);
      }
    }
  }

  function commitLineStyle(style) {
    const draft = state.lineStyleDraft;
    if (!draft) return;
    const index = findLineIndex(draft.lineId);
    if (index < 0) { closeModal('line'); return; }
    state.score.lines[index] = Object.assign({}, state.score.lines[index], {
      style: style ? cloneJson(style) : null
    });
    const lineNo = index + 1;
    closeModal('line');
    renderAll();
    scheduleSave();
    showToast(style ? '第 ' + lineNo + ' 行已使用独立样式' : '第 ' + lineNo + ' 行已恢复跟随全局');
  }

  function submitLineStyle(event) {
    if (event) event.preventDefault();
    const draft = state.lineStyleDraft;
    if (!draft) return;
    if (draft.mode !== 'custom') {
      commitLineStyle(null);
      return;
    }
    if (!core.isValidColor(draft.lyricColor)) {
      els.lineStyleError.textContent = '这一行的歌词颜色格式不正确，请输入 #RGB 或 #RRGGBB。';
      els.lineStyleError.hidden = false;
      els.lineLyricColorHex.focus();
      els.lineLyricColorHex.classList.add('is-invalid');
      return;
    }
    if (!core.isValidColor(draft.beatColor)) {
      els.lineStyleError.textContent = '这一行的鼓点颜色格式不正确，请输入 #RGB 或 #RRGGBB。';
      els.lineStyleError.hidden = false;
      els.lineBeatColorHex.focus();
      els.lineBeatColorHex.classList.add('is-invalid');
      return;
    }
    const style = core.normalizeLineStyle({
      lyricColor: core.sanitizeColor(draft.lyricColor, '#000000'),
      beatColor: core.sanitizeColor(draft.beatColor, '#000000'),
      lyricFontSize: draft.lyricFontSize,
      beatFontSize: draft.beatFontSize
    });
    commitLineStyle(style);
  }

  function restoreLineGlobal() {
    if (!state.lineStyleDraft) return;
    commitLineStyle(null);
  }

  /* =======================================================
     行编辑、删除与多选
     ======================================================= */

  function focusEditingLine() {
    const input = els.scoreList.querySelector('.lyric-input');
    if (!input) return;
    input.focus({ preventScroll: true });
    const end = input.value.length;
    try { input.setSelectionRange(end, end); } catch (error) { /* ignore */ }
    const card = input.closest('.score-line');
    if (card) card.scrollIntoView({ block: 'nearest', behavior: prefersReducedMotion ? 'auto' : 'smooth' });
  }

  function scrollLineIntoView(lineId) {
    const card = els.scoreList.querySelector('.score-line[data-line-id="' + (window.CSS && CSS.escape ? CSS.escape(lineId) : lineId).replace(/"/g, '\\"') + '"]');
    if (card) card.scrollIntoView({ block: 'nearest', behavior: prefersReducedMotion ? 'auto' : 'smooth' });
  }

  function addLine() {
    if (state.multiSelect) return;
    cancelActiveDrag();
    const line = core.createLine('');
    state.score.lines.push(line);
    state.editingLineId = line.id;
    state.lyricDraft = '';
    renderAll();
    scheduleSave();
    window.requestAnimationFrame(() => {
      focusEditingLine();
      if (!prefersReducedMotion) els.scoreScroll.scrollTo({ top: els.scoreScroll.scrollHeight, behavior: 'smooth' });
      else els.scoreScroll.scrollTop = els.scoreScroll.scrollHeight;
    });
  }

  function beginEditLyric(lineId) {
    if (state.multiSelect) return;
    cancelActiveDrag();
    const line = state.score.lines.find((item) => item.id === lineId);
    if (!line) return;
    state.editingLineId = line.id;
    state.lyricDraft = line.lyricText;
    renderAll();
    window.requestAnimationFrame(focusEditingLine);
  }

  function confirmLyricEdit() {
    if (!state.editingLineId) return;
    const index = findLineIndex(state.editingLineId);
    if (index < 0) { state.editingLineId = null; state.lyricDraft = ''; return; }
    const text = core.normalizeLyricText(state.lyricDraft);
    state.score.lines[index] = core.setLineLyric(state.score.lines[index], text);
    state.editingLineId = null;
    state.lyricDraft = '';
    renderAll();
    scheduleSave();
    showToast(text ? '歌词已拆成可独立拖动的单字' : '已保留空行，随时可以再写');
  }

  function cancelLyricEdit() {
    state.editingLineId = null;
    state.lyricDraft = '';
    renderEditor();
  }

  function requestDeleteLine(lineId) {
    cancelActiveDrag();
    const index = findLineIndex(lineId);
    if (index < 0) return;
    const line = state.score.lines[index];
    const preview = truncateChars(line.lyricText || '（还没有歌词）', 22);
    openConfirm({
      title: '删除第 ' + (index + 1) + ' 行？',
      message: '“' + preview + (line.lyricText.length > 22 ? '…' : '') + '”' +
        (line.beats.length ? '及它的 ' + line.beats.length + ' 组鼓点' : '') + '会一并移除，操作不可撤销。',
      confirmText: '删除这一行',
      danger: true,
      action: () => {
        const currentIndex = findLineIndex(lineId);
        if (currentIndex < 0) return;
        state.score.lines.splice(currentIndex, 1);
        if (state.editingLineId === lineId) { state.editingLineId = null; state.lyricDraft = ''; }
        state.selectedLineIds = state.selectedLineIds.filter((id) => id !== lineId);
        renderAll();
        saveNow();
        showToast('已删除这一行');
      }
    });
  }

  function toggleMultiSelect() {
    cancelActiveDrag();
    state.multiSelect = !state.multiSelect;
    state.selectedLineIds = [];
    if (state.editingLineId) { state.editingLineId = null; state.lyricDraft = ''; }
    state.paletteManaging = false;
    renderEditor();
    renderPalette();
    if (state.multiSelect) {
      window.requestAnimationFrame(() => {
        els.exitMultiBtn.focus({ preventScroll: true });
      });
    }
  }

  function exitMultiSelect() {
    if (!state.multiSelect) return;
    state.multiSelect = false;
    state.selectedLineIds = [];
    renderEditor();
    window.requestAnimationFrame(() => {
      if (els.multiSelectBtn && !els.multiSelectBtn.hidden) els.multiSelectBtn.focus({ preventScroll: true });
    });
  }

  function toggleLineSelection(lineId) {
    if (!state.multiSelect) return;
    const exists = state.score.lines.some((line) => line.id === lineId);
    if (!exists) return;
    const selected = state.selectedLineIds.includes(lineId);
    state.selectedLineIds = selected
      ? state.selectedLineIds.filter((id) => id !== lineId)
      : state.selectedLineIds.concat([lineId]);
    renderEditor();
  }

  function selectAllLines() {
    if (!state.multiSelect) return;
    state.selectedLineIds = state.score.lines.map((line) => line.id);
    renderEditor();
  }

  function clearSelection() {
    if (!state.multiSelect) return;
    state.selectedLineIds = [];
    renderEditor();
  }

  function requestDeleteSelected() {
    const ids = state.selectedLineIds.filter((id) => state.score.lines.some((line) => line.id === id));
    if (!ids.length) return;
    let chars = 0;
    let beats = 0;
    ids.forEach((id) => {
      const line = state.score.lines.find((item) => item.id === id);
      if (line) { chars += line.lyricChars.length; beats += line.beats.length; }
    });
    openConfirm({
      title: '删除选中的 ' + ids.length + ' 行？',
      message: '共选中 ' + ids.length + ' 个完整行，包含 ' + chars + ' 个歌词字符与 ' + beats + ' 组鼓点。删除后不可撤销，其余行会按顺序保留。',
      confirmText: '删除 ' + ids.length + ' 行',
      danger: true,
      action: () => {
        const idSet = new Set(ids);
        state.score.lines = state.score.lines.filter((line) => !idSet.has(line.id));
        if (state.editingLineId && idSet.has(state.editingLineId)) { state.editingLineId = null; state.lyricDraft = ''; }
        state.selectedLineIds = [];
        state.multiSelect = false;
        renderAll();
        saveNow();
        showToast('已删除选中的 ' + ids.length + ' 行');
      }
    });
  }

  function handleMultiToolbarClick(event) {
    if (event.target.closest('#selectAllBtn')) selectAllLines();
    else if (event.target.closest('#clearSelectionBtn')) clearSelection();
    else if (event.target.closest('#deleteSelectedBtn')) requestDeleteSelected();
    else if (event.target.closest('#exitMultiBtn')) exitMultiSelect();
  }

  function removeBeatById(lineIndex, beatId) {
    const line = state.score.lines[lineIndex];
    if (!line) return;
    const result = core.removeBeat(line, beatId);
    if (!result.removed) return;
    state.score.lines[lineIndex] = result.line;
    renderEditor();
    renderFooter();
    scheduleSave();
    showToast('已删除鼓点 ' + result.beat.symbol);
  }

  function handleScoreClick(event) {
    if (state.multiSelect) {
      if (event.target.closest('[data-action="toggle-select"]')) {
        const card = event.target.closest('.score-line');
        if (card) toggleLineSelection(card.dataset.lineId);
        return;
      }
      const action = event.target.closest('[data-action]');
      if (action) return;
      const card = event.target.closest('.score-line');
      if (card) toggleLineSelection(card.dataset.lineId);
      return;
    }

    const actionEl = event.target.closest('[data-action]');
    if (actionEl) {
      const action = actionEl.dataset.action;
      const card = actionEl.closest('.score-line');
      const lineId = actionEl.dataset.lineId || (card ? card.dataset.lineId : '');
      if (action === 'add-line-empty') addLine();
      else if (action === 'paste-empty') openPasteModal();
      else if (action === 'edit-lyric') beginEditLyric(lineId);
      else if (action === 'cancel-lyric') cancelLyricEdit();
      else if (action === 'confirm-lyric') confirmLyricEdit();
      else if (action === 'delete-line') requestDeleteLine(lineId);
      else if (action === 'open-line-style') openLineStyleModal(lineId);
      else if (action === 'lyric-scroll-left') scrollLyricLineByButton(lineId, -1);
      else if (action === 'lyric-scroll-right') scrollLyricLineByButton(lineId, 1);
      return;
    }
    const emptyLyric = event.target.closest('.lyric-empty');
    if (emptyLyric) beginEditLyric(emptyLyric.dataset.lineId);
  }

  function handleScoreKeydown(event) {
    const input = event.target.closest('.lyric-input');
    if (input) {
      if (event.key === 'Enter' && !event.isComposing && event.keyCode !== 229) {
        event.preventDefault(); confirmLyricEdit();
      } else if (event.key === 'Escape') {
        event.preventDefault(); event.stopPropagation(); cancelLyricEdit();
      }
      return;
    }
    if (state.multiSelect) return;
    const token = event.target.closest('.beat-token');
    if (token && (event.key === 'Delete' || event.key === 'Backspace')) {
      event.preventDefault();
      const card = token.closest('.score-line');
      if (card) removeBeatById(Number(card.dataset.lineIndex), token.dataset.beatId);
    }
  }

  /* =======================================================
     指针拖动：待选鼓点 / 歌词字距 / 已有鼓点
     ======================================================= */

  function showDragGhost(symbol, x, y, fontPx, color, fontFamily) {
    const ghost = els.dragGhost;
    ghost.hidden = false;
    ghost.textContent = symbol;
    ghost.style.left = x + 'px';
    ghost.style.top = y + 'px';
    ghost.style.fontSize = fontPx + 'px';
    ghost.style.fontFamily = fontFamily;
    ghost.style.color = color;
    ghost.classList.remove('is-remove');
  }

  function positionDragGhost(x, y) { els.dragGhost.style.left = x + 'px'; els.dragGhost.style.top = y + 'px'; }

  function showDragBadge(text, x, y, danger) {
    const badge = els.dragBadge;
    badge.hidden = false;
    badge.textContent = text;
    badge.style.left = x + 'px';
    badge.style.top = (y - 19) + 'px';
    badge.classList.toggle('is-danger', !!danger);
  }

  function beatLaneAtPoint(x, y) {
    const element = document.elementFromPoint(x, y);
    if (!element || typeof element.closest !== 'function') return null;
    return element.closest('.beat-lane');
  }

  function tryCapture(element, pointerId) {
    try { element.setPointerCapture(pointerId); } catch (error) { /* ignore */ }
  }

  function lockScrollForDrag() {
    if (state.dragScrollLock) return;
    const containers = Array.from(document.querySelectorAll('.score-scroll, .palette-scroll')).map((el) => ({
      el: el, top: el.scrollTop, left: el.scrollLeft
    }));
    state.dragScrollLock = {
      windowX: window.scrollX, windowY: window.scrollY,
      htmlOverflow: document.documentElement.style.overflow,
      bodyOverflow: document.body.style.overflow,
      containers: containers
    };
    document.documentElement.style.overflow = 'hidden';
    document.body.style.overflow = 'hidden';
    document.body.classList.add('is-drag-locking');
  }

  function unlockScrollForDrag() {
    const record = state.dragScrollLock;
    if (!record) return;
    state.dragScrollLock = null;
    document.documentElement.style.overflow = record.htmlOverflow;
    document.body.style.overflow = record.bodyOverflow;
    document.body.classList.remove('is-drag-locking');
    record.containers.forEach((item) => {
      if (item.el && item.el.isConnected) {
        try { item.el.scrollTop = item.top; item.el.scrollLeft = item.left; } catch (error) { /* ignore */ }
      }
    });
    try { window.scrollTo(record.windowX, record.windowY); } catch (error) { /* ignore */ }
  }

  // 触屏兜底：一旦进入拖拽态，阻止 touchmove 的默认滚动；只在拖拽时拦截，空白/非拖拽仍可滚动。
  function blockDragTouchMove(event) {
    if (!state.activeDrag && !state.lyricSliderDrag) return;
    if (event.cancelable) event.preventDefault();
  }

  function baseEditorBeatFontPx() {
    const value = els.beatFontProbe ? parseFloat(window.getComputedStyle(els.beatFontProbe).fontSize) : NaN;
    return Number.isFinite(value) && value > 0 ? value : 16;
  }

  function editorBeatFontPxForLine(lineId) {
    const index = findLineIndex(lineId);
    const base = baseEditorBeatFontPx();
    if (index < 0) return base;
    const eff = effectiveStyleForLine(state.score.lines[index]);
    return base * (eff.beatFontSize / Math.max(1, state.score.settings.beatFontSize));
  }

  function measureUnitsForLine(lineId, lane) {
    const fontPx = editorBeatFontPxForLine(lineId);
    const laneWidth = Math.max(1, lane.getBoundingClientRect().width);
    return (text) => measureBeatPx(text, fontPx) / laneWidth * core.ROW_UNITS;
  }

  function measureBeatPx(text, fontPx) {
    measureCtx.font = '400 ' + fontPx + 'px ' + core.FONT_STACKS.beat;
    return measureCtx.measureText(text).width;
  }

  /* ---------- 鼓点拖拽放大水泡 ---------- */

  function hideBeatBubble() {
    if (!els.beatBubble) return;
    els.beatBubble.hidden = true;
    els.beatBubble.classList.remove('is-below');
    els.beatBubble.innerHTML = '';
  }

  function showBeatBubble(event, lane, sourceLine, previewLine, changedBeatId, caption) {
    if (!lane || !sourceLine || !previewLine || !previewLine.beats) return;
    const bubble = els.beatBubble;
    const laneRect = lane.getBoundingClientRect();
    if (!(laneRect.width > 0)) return;
    const viewportWidth = window.innerWidth;
    const windowWidth = clamp(Math.floor(viewportWidth - 28), 200, 332);
    const zoom = 2;
    const contentWidth = Math.max(1, laneRect.width) * zoom;
    const pointerRatio = clamp((event.clientX - laneRect.left) / Math.max(1, laneRect.width), 0, 1);
    let offset = pointerRatio * contentWidth - windowWidth / 2;
    offset = clamp(offset, 0, Math.max(0, contentWidth - windowWidth));
    const fontPx = editorBeatFontPxForLine(sourceLine.id);
    const eff = effectiveStyleForLine(sourceLine);
    const tokens = previewLine.beats.map((beat) => (
      '<span class="beat-bubble-token' + (beat.id === changedBeatId ? ' is-preview' : '') + '"' +
      ' style="left:' + (clamp(beat.x, 0, core.ROW_UNITS) / core.ROW_UNITS * 100).toFixed(3) + '%;font-size:' + (fontPx * zoom).toFixed(1) + 'px;color:' + eff.beatColor + '">' +
      escapeHtml(beat.symbol) + '</span>'
    )).join('');
    bubble.innerHTML =
      '<div class="beat-bubble-caption">' + escapeHtml(caption) + '</div>' +
      '<div class="beat-bubble-window" style="width:' + windowWidth + 'px">' +
        '<div class="beat-bubble-lane" style="width:' + contentWidth.toFixed(1) + 'px;transform:translateX(-' + offset.toFixed(1) + 'px)">' +
          tokens +
        '</div>' +
        '<span class="beat-bubble-caret" style="left:' + clamp(pointerRatio * contentWidth - offset, 5, windowWidth - 5).toFixed(1) + 'px"></span>' +
      '</div>';
    bubble.hidden = false;
    bubble.classList.remove('is-below');
    const bubbleWidth = bubble.offsetWidth;
    const bubbleHeight = bubble.offsetHeight;
    const left = clamp(event.clientX - bubbleWidth / 2, 8, Math.max(8, viewportWidth - bubbleWidth - 8));
    let top = event.clientY - bubbleHeight - 56;
    let below = false;
    if (top < 8) {
      const belowTop = event.clientY + 56;
      if (belowTop + bubbleHeight <= window.innerHeight - 8) {
        top = belowTop;
        below = true;
      } else {
        top = 8;
      }
    }
    bubble.style.left = left.toFixed(1) + 'px';
    bubble.style.top = Math.max(8, top).toFixed(1) + 'px';
    bubble.classList.toggle('is-below', below);
  }

  function changedBeatIdForPreview(sourceLine, previewLine, action) {
    if (!previewLine || !previewLine.beats) return null;
    if (action === 'inserted') {
      const lastBeat = previewLine.beats[previewLine.beats.length - 1];
      return lastBeat ? lastBeat.id : null;
    }
    if (action === 'merged') {
      for (const beat of previewLine.beats) {
        const oldBeat = sourceLine.beats.find((item) => item.id === beat.id);
        if (oldBeat && (oldBeat.symbol !== beat.symbol || (oldBeat.parts ? oldBeat.parts.length : 0) !== (beat.parts ? beat.parts.length : 0))) {
          return beat.id;
        }
      }
    }
    return null;
  }

  function startCharDrag(pending, event) {
    const element = pending.element;
    const lineId = pending.lineId;
    const lineIndex = findLineIndex(lineId);
    const line = lineIndex >= 0 ? state.score.lines[lineIndex] : null;
    if (!line) return false;
    const charIndex = line.lyricChars.findIndex((item) => item.id === pending.charId);
    if (charIndex < 0) return false;
    const lane = element.closest('.lyric-lane');
    if (!lane) return false;
    const laneRect = lane.getBoundingClientRect();
    let glyphWidth = 0;
    lane.querySelectorAll('.lyric-char').forEach((item) => { glyphWidth += item.getBoundingClientRect().width; });
    let gapWidth = 0;
    line.lyricChars.forEach((item, index) => {
      if (index < line.lyricChars.length - 1) gapWidth += item.gapAfter / core.ROW_UNITS * laneRect.width;
    });
    const startLeadGap = Number(line.leadGap) || 0;
    const leadWidth = startLeadGap / core.ROW_UNITS * laneRect.width;
    const slack = Math.max(0, laneRect.width - glyphWidth - gapWidth - leadWidth);
    // 选中字作为整段后缀的把手：首字调整行首留白；其余字调整它与前一字之间的间距。
    // 这样向右拖时选中字与后方歌词一起右移，向左拖时一起左移，字序始终保持。
    const targetKind = charIndex === 0 ? 'lead' : 'gap';
    const startGap = charIndex === 0 ? startLeadGap : (line.lyricChars[charIndex - 1].gapAfter || core.MIN_GAP);
    const minGap = charIndex === 0 ? 0 : core.MIN_GAP;
    const targetEl = charIndex === 0
      ? (lane.querySelector('.lyric-char[data-char-index="0"]') || element)
      : lane.querySelector('.lyric-char[data-char-index="' + (charIndex - 1) + '"]');
    const maxGap = Math.max(startGap, startGap + slack / laneRect.width * core.ROW_UNITS);
    state.activeDrag = {
      type: 'char', pointerId: pending.pointerId, lineIndex, lineId, charIndex, charId: pending.charId,
      element, laneWidth: laneRect.width, startX: pending.startX, startY: pending.startY,
      targetKind, targetEl, minGap, startGap, lastGap: startGap, maxGap, moved: true,
      shell: lane.closest('.lyric-scroll-shell')
    };
    document.body.classList.add('is-dragging');
    element.classList.add('is-dragging');
    showDragBadge((targetKind === 'lead' ? '行首 +0' : '字距 +0'), event.clientX, event.clientY - 8, false);
    lockScrollForDrag();
    tryCapture(element, pending.pointerId);
    return true;
  }

  function startPaletteDrag(pending, event) {
    const element = pending.element;
    const computed = window.getComputedStyle(element);
    const fontPx = parseFloat(computed.fontSize) || 28;
    const color = core.sanitizeColor(state.score.settings.beatColor, '#000000');
    state.activeDrag = {
      type: 'palette', pointerId: pending.pointerId, symbol: pending.symbol, paletteId: pending.paletteId,
      startEl: element, color, fontPx, fontFamily: computed.fontFamily || core.FONT_STACKS.beat,
      startX: pending.startX, startY: pending.startY, moved: true, targetLane: null, targetLineId: null
    };
    document.body.classList.add('is-dragging');
    lockScrollForDrag();
    element.classList.add('is-pressed');
    showDragGhost(pending.symbol, event.clientX, event.clientY, fontPx, color, computed.fontFamily || core.FONT_STACKS.beat);
    showDragBadge('拖到左侧的鼓点行', event.clientX, event.clientY - 8, false);
    tryCapture(element, pending.pointerId);
  }

  function startBeatDrag(event, element) {
    const lineId = element.dataset.lineId;
    const beatId = element.dataset.beatId;
    const lineIndex = findLineIndex(lineId);
    if (lineIndex < 0) return;
    const line = state.score.lines[lineIndex];
    const beat = line.beats.find((item) => item.id === beatId);
    const lane = element.closest('.beat-lane');
    if (!beat || !lane) return;
    const laneRect = lane.getBoundingClientRect();
    const computed = window.getComputedStyle(element);
    const fontPx = parseFloat(computed.fontSize) || 17;
    const color = core.sanitizeColor(effectiveStyleForLine(line).beatColor, '#000000');
    state.activeDrag = {
      type: 'beat', pointerId: event.pointerId, lineIndex, lineId, beatId, beat, laneEl: lane, laneRect,
      origin: element, color, fontPx, fontFamily: computed.fontFamily || core.FONT_STACKS.beat,
      startX: event.clientX, startY: event.clientY, startBeatX: beat.x, moved: false, willRemove: false
    };
    document.body.classList.add('is-dragging');
    lockScrollForDrag();
    element.classList.add('is-origin');
    showDragGhost(beat.symbol, event.clientX, event.clientY, fontPx, color, computed.fontFamily || core.FONT_STACKS.beat);
    showDragBadge('左右拖动调整位置', event.clientX, event.clientY - 8, false);
    tryCapture(element, event.pointerId);
    if (event.pointerType === 'mouse') { try { element.focus({ preventScroll: true }); } catch (error) { /* ignore */ } }
  }

  function handleScorePointerDown(event) {
    if (state.multiSelect) return;
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    if (state.activeDrag || state.pending || state.lyricSliderDrag) return;

    const sliderTrack = event.target.closest('.lyric-slider-track');
    if (sliderTrack) {
      if (event.cancelable) event.preventDefault();
      startLyricSliderDrag(event, sliderTrack);
      return;
    }

    const beatEl = event.target.closest('.beat-token');
    if (beatEl) {
      event.preventDefault();
      startBeatDrag(event, beatEl);
      return;
    }

    let charEl = event.target.closest('.lyric-char.is-draggable');
    if (!charEl) {
      // 触屏让“字”的命中范围更宽松：点在歌词行、靠近某个可拖动字时选择最近的字。
      const lane = event.target.closest('.lyric-lane');
      if (lane) {
        let best = null;
        let bestDistance = Infinity;
        lane.querySelectorAll('.lyric-char.is-draggable').forEach((item) => {
          const rect = item.getBoundingClientRect();
          const distance = Math.abs(event.clientX - (rect.left + rect.width / 2));
          if (distance <= 30 && distance < bestDistance) { best = item; bestDistance = distance; }
        });
        if (best) charEl = best;
      }
    }
    if (charEl) {
      const lane = charEl.closest('.lyric-lane');
      if (!lane) return;
      state.pending = {
        type: 'char', pointerId: event.pointerId, pointerType: event.pointerType,
        startX: event.clientX, startY: event.clientY, element: charEl,
        lineId: charEl.dataset.lineId, charId: charEl.dataset.charId
      };
      if (event.pointerType === 'mouse') event.preventDefault();
    }
  }

  function handlePalettePointerDown(event) {
    if (state.paletteManaging || state.activeDrag || state.pending) return;
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    const itemEl = event.target.closest('.palette-item');
    if (!itemEl) return;
    state.pending = {
      type: 'palette', pointerId: event.pointerId, pointerType: event.pointerType,
      startX: event.clientX, startY: event.clientY, element: itemEl,
      symbol: itemEl.dataset.symbol, paletteId: itemEl.dataset.paletteId
    };
    if (event.pointerType === 'mouse') event.preventDefault();
  }

  function activatePending(event) {
    const pending = state.pending;
    if (!pending || pending.pointerId !== event.pointerId) return false;
    const dx = event.clientX - pending.startX;
    const dy = event.clientY - pending.startY;
    const adx = Math.abs(dx);
    const ady = Math.abs(dy);
    if (pending.type === 'char') {
      if (adx >= 7 && adx > ady * 1.15) {
        state.pending = null;
        return startCharDrag(pending, event);
      }
      if (ady >= 6 && ady > adx) state.pending = null; // 纵向手势交给浏览器滚动
      return false;
    }
    if (pending.type === 'palette') {
      const distance = Math.sqrt(dx * dx + dy * dy);
      if (distance < 5) return false;
      const horizontalIntent = pending.pointerType === 'mouse' || adx >= ady * 0.85 || dx <= -6;
      if (!horizontalIntent) {
        state.pending = null; // 纵向滑动优先滚动待选区
        return false;
      }
      state.pending = null;
      return startPaletteDrag(pending, event);
    }
    return false;
  }

  function updateActiveDrag(event) {
    const drag = state.activeDrag;
    if (!drag || event.pointerId !== drag.pointerId) return;
    if (event.cancelable) event.preventDefault();
    const dx = event.clientX - drag.startX;
    const dy = event.clientY - drag.startY;
    if (!drag.moved && Math.hypot(dx, dy) > 3) drag.moved = true;

    if (drag.type === 'char') {
      const candidate = Math.round(drag.startGap + dx / drag.laneWidth * core.ROW_UNITS);
      const newGap = core.clamp(candidate, drag.minGap, drag.maxGap);
      const line = state.score.lines[drag.lineIndex];
      if (!line) return;
      if (newGap !== drag.lastGap) {
        if (drag.targetKind === 'lead') line.leadGap = newGap;
        else {
          const previousChar = line.lyricChars[drag.charIndex - 1];
          if (previousChar) previousChar.gapAfter = newGap;
        }
        drag.lastGap = newGap;
        if (drag.targetEl) {
          if (drag.targetKind === 'lead') drag.targetEl.style.marginLeft = (newGap / core.ROW_UNITS * 100).toFixed(3) + '%';
          else drag.targetEl.style.marginRight = (newGap / core.ROW_UNITS * 100).toFixed(3) + '%';
        }
        if (drag.shell) updateLyricScrollbar(drag.shell);
      }
      const delta = newGap - drag.startGap;
      let label = (drag.targetKind === 'lead' ? '行首 ' : '字距 ') + (delta >= 0 ? '+' : '') + delta;
      if (candidate > drag.maxGap + 0.01) label += ' · 已达行宽上限';
      else if (candidate < drag.minGap - 0.01) label += drag.targetKind === 'lead' ? ' · 已回到行首' : ' · 最小间距';
      showDragBadge(label, event.clientX, event.clientY - 8, false);
      return;
    }

    positionDragGhost(event.clientX, event.clientY);

    if (drag.type === 'palette') {
      els.dragGhost.classList.remove('is-remove');
      els.dragGhost.style.color = drag.color;
      const lane = beatLaneAtPoint(event.clientX, event.clientY);
      if (lane !== drag.targetLane) {
        if (drag.targetLane) drag.targetLane.classList.remove('is-drop-target');
        drag.targetLane = lane;
        if (lane) lane.classList.add('is-drop-target');
      }
      if (lane) {
        const card = lane.closest('.score-line');
        const lineIndex = card ? Number(card.dataset.lineIndex) : -1;
        const line = state.score.lines[lineIndex];
        if (!line) { hideBeatBubble(); return; }
        const rect = lane.getBoundingClientRect();
        const centerX = clamp((event.clientX - rect.left) / Math.max(1, rect.width) * core.ROW_UNITS, 0, core.ROW_UNITS);
        const preview = core.insertBeatSymbol(cloneJson(line), drag.symbol, centerX, measureUnitsForLine(line.id, lane), { paletteId: drag.paletteId });
        const lineNo = lineIndex + 1;
        if (preview && preview.action === 'rejected') {
          hideBeatBubble();
          showDragBadge('这个位置放不下，换个地方', event.clientX, event.clientY - 8, true);
        } else if (preview && preview.line) {
          const changedBeatId = changedBeatIdForPreview(line, preview.line, preview.action);
          const merged = preview.action === 'merged';
          const caption = merged
            ? '松手连写为 ' + preview.symbol
            : '松手放入第 ' + lineNo + ' 行 · 插入「' + drag.symbol + '」';
          showDragBadge(merged ? '松手连写为 ' + preview.symbol : '松手放入第 ' + lineNo + ' 行', event.clientX, event.clientY - 8, false);
          showBeatBubble(event, lane, line, preview.line, changedBeatId, caption);
        } else {
          hideBeatBubble();
          showDragBadge('松手放入第 ' + lineNo + ' 行', event.clientX, event.clientY - 8, false);
        }
      } else {
        hideBeatBubble();
        showDragBadge('拖到左侧的鼓点行', event.clientX, event.clientY - 8, false);
      }
      return;
    }

    if (drag.type === 'beat') {
      const inside = event.clientY >= drag.laneRect.top - 10 && event.clientY <= drag.laneRect.bottom + 10;
      drag.willRemove = !inside;
      els.dragGhost.classList.toggle('is-remove', !inside);
      els.dragGhost.style.color = inside ? drag.color : '#a94131';
      showDragBadge(inside ? '松手调整位置' : '松手移出并删除', event.clientX, event.clientY - 8, !inside);
      if (inside) {
        const line = state.score.lines[drag.lineIndex];
        if (line) {
          const newX = drag.startBeatX + (event.clientX - drag.startX) / Math.max(1, drag.laneRect.width) * core.ROW_UNITS;
          const unitsPerPx = core.ROW_UNITS / Math.max(1, drag.laneRect.width);
          const measure = (text) => measureBeatPx(text, drag.fontPx) * unitsPerPx;
          const preview = core.moveBeat(cloneJson(line), drag.beatId, newX, measure);
          if (preview && preview.moved) showBeatBubble(event, drag.laneEl, line, preview.line, drag.beatId, '松手移动到此处');
          else hideBeatBubble();
        } else {
          hideBeatBubble();
        }
      } else {
        hideBeatBubble();
      }
    }
  }

  function cleanupDrag() {
    const drag = state.activeDrag;
    state.activeDrag = null;
    state.pending = null;
    if (state.lyricSliderDrag) endLyricSliderDrag();
    document.body.classList.remove('is-dragging');
    els.paletteList.classList.remove('is-dragging');
    if (drag) {
      if (drag.origin && drag.origin.isConnected) drag.origin.classList.remove('is-origin');
      if (drag.startEl && drag.startEl.isConnected) drag.startEl.classList.remove('is-pressed');
      if (drag.element && drag.element.isConnected) drag.element.classList.remove('is-dragging');
      if (drag.targetLane && drag.targetLane.isConnected) drag.targetLane.classList.remove('is-drop-target');
    }
    document.querySelectorAll('.beat-lane.is-drop-target').forEach((lane) => lane.classList.remove('is-drop-target'));
    els.dragGhost.hidden = true;
    els.dragGhost.classList.remove('is-remove');
    els.dragBadge.hidden = true;
    els.dragBadge.classList.remove('is-danger');
    hideBeatBubble();
    unlockScrollForDrag();
  }

  function cancelActiveDrag() {
    const drag = state.activeDrag;
    if (drag && drag.type === 'char') {
      const line = state.score.lines[drag.lineIndex];
      if (line) {
        if (drag.targetKind === 'lead') line.leadGap = drag.startGap;
        else {
          const previousChar = line.lyricChars[drag.charIndex - 1];
          if (previousChar) previousChar.gapAfter = drag.startGap;
        }
      }
      if (drag.targetEl && drag.targetEl.isConnected) {
        if (drag.targetKind === 'lead') drag.targetEl.style.marginLeft = (drag.startGap / core.ROW_UNITS * 100).toFixed(3) + '%';
        else drag.targetEl.style.marginRight = (drag.startGap / core.ROW_UNITS * 100).toFixed(3) + '%';
      }
      if (drag.shell) updateLyricScrollbar(drag.shell);
    }
    if (state.lyricSliderDrag) endLyricSliderDrag();
    cleanupDrag();
  }

  function handlePointerMove(event) {
    if (state.lyricSliderDrag && event.pointerId === state.lyricSliderDrag.pointerId) {
      if (event.cancelable) event.preventDefault();
      updateLyricSliderDrag(event);
      return;
    }
    if (state.activeDrag) {
      updateActiveDrag(event);
      return;
    }
    if (state.pending && state.pending.pointerId === event.pointerId) {
      if (activatePending(event)) updateActiveDrag(event);
    }
  }

  function handlePointerUp(event) {
    if (state.lyricSliderDrag && event.pointerId === state.lyricSliderDrag.pointerId) {
      const shell = state.lyricSliderDrag.shell;
      endLyricSliderDrag();
      if (shell) updateLyricScrollbar(shell);
      return;
    }
    if (state.pending && state.pending.pointerId === event.pointerId) {
      state.pending = null;
      return;
    }
    const drag = state.activeDrag;
    if (!drag || event.pointerId !== drag.pointerId) return;
    const moved = drag.moved || Math.hypot(event.clientX - drag.startX, event.clientY - drag.startY) > 3;

    if (drag.type === 'char') {
      const changed = drag.lastGap !== drag.startGap;
      const shell = drag.shell;
      cleanupDrag();
      if (shell) updateLyricScrollbar(shell);
      if (changed) scheduleSave();
      return;
    }

    if (drag.type === 'palette') {
      const lane = moved ? beatLaneAtPoint(event.clientX, event.clientY) : null;
      if (!lane) {
        cleanupDrag();
        if (moved) showToast('未放入鼓点行，已取消');
        return;
      }
      const card = lane.closest('.score-line');
      const lineIndex = card ? Number(card.dataset.lineIndex) : -1;
      const line = state.score.lines[lineIndex];
      const symbol = drag.symbol;
      const paletteId = drag.paletteId;
      if (!line) { cleanupDrag(); return; }
      const rect = lane.getBoundingClientRect();
      const centerX = (event.clientX - rect.left) / Math.max(1, rect.width) * core.ROW_UNITS;
      const result = core.insertBeatSymbol(line, symbol, centerX, measureUnitsForLine(line.id, lane), { paletteId });
      cleanupDrag();
      if (result.action === 'rejected') {
        showToast(result.message || '这个位置放不下鼓点');
        return;
      }
      state.score.lines[lineIndex] = result.line;
      renderEditor();
      renderFooter();
      scheduleSave();
      showToast(result.action === 'merged'
        ? '已连写为 ' + result.symbol
        : '已把 ' + symbol + ' 放到第 ' + (lineIndex + 1) + ' 行');
      return;
    }

    if (drag.type === 'beat') {
      if (!moved) { cleanupDrag(); return; }
      const inside = event.clientY >= drag.laneRect.top - 10 && event.clientY <= drag.laneRect.bottom + 10;
      const lineIndex = drag.lineIndex;
      const beatId = drag.beatId;
      const startBeatX = drag.startBeatX;
      const laneWidth = drag.laneRect.width;
      const laneEl = drag.laneEl;
      const fontPx = drag.fontPx;
      const beatSymbol = drag.beat.symbol;
      let changed = false;
      let removed = false;
      if (inside) {
        const newX = startBeatX + (event.clientX - drag.startX) / Math.max(1, laneWidth) * core.ROW_UNITS;
        const unitsPerPx = core.ROW_UNITS / Math.max(1, laneWidth);
        const measure = (text) => measureBeatPx(text, fontPx) * unitsPerPx;
        const result = core.moveBeat(state.score.lines[lineIndex], beatId, newX, measure);
        if (result.moved) { state.score.lines[lineIndex] = result.line; changed = true; }
      } else {
        const result = core.removeBeat(state.score.lines[lineIndex], beatId);
        if (result.removed) { state.score.lines[lineIndex] = result.line; changed = true; removed = true; }
      }
      cleanupDrag();
      if (changed) {
        renderEditor();
        renderFooter();
        scheduleSave();
        showToast(removed ? '已移出并删除鼓点 ' + beatSymbol : '已调整鼓点位置');
      }
      return;
    }
    cleanupDrag();
  }

  function handlePointerCancel(event) {
    if (state.pending && state.pending.pointerId === event.pointerId) state.pending = null;
    if (state.lyricSliderDrag && event.pointerId === state.lyricSliderDrag.pointerId) {
      const shell = state.lyricSliderDrag.shell;
      endLyricSliderDrag();
      if (shell) updateLyricScrollbar(shell);
    }
    const drag = state.activeDrag;
    if (!drag || event.pointerId !== drag.pointerId) return;
    cancelActiveDrag();
  }

  /* =======================================================
     A4 预览、多页 PNG/ZIP/PDF 导出
     ======================================================= */

  function drawLayoutToCanvas(canvas, layout) {
    canvas.width = core.EXPORT_WIDTH;
    canvas.height = core.EXPORT_HEIGHT;
    const ctx = canvas.getContext('2d');
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.restore();
    ctx.save();
    ctx.setTransform(canvas.width / core.PAGE_WIDTH, 0, 0, canvas.height / core.PAGE_HEIGHT, 0, 0);
    ctx.textBaseline = 'alphabetic';
    layout.ops.forEach((op) => {
      ctx.save();
      ctx.font = op.font;
      ctx.fillStyle = op.color;
      ctx.globalAlpha = op.alpha == null ? 1 : op.alpha;
      ctx.textAlign = op.align || 'left';
      ctx.fillText(op.text, op.x, op.y);
      ctx.restore();
    });
    ctx.restore();
    return layout;
  }

  function addMetaChip(text, variant) {
    const chip = document.createElement('span');
    chip.className = 'meta-chip' + (variant ? ' meta-chip--' + variant : '');
    chip.textContent = text;
    els.previewMeta.appendChild(chip);
  }

  function drawPreviewPage() {
    const doc = state.preview.document;
    const page = doc && doc.pages[state.preview.pageIndex];
    if (!page) return;
    drawLayoutToCanvas(els.previewCanvas, page);
  }

  function updatePreviewUI() {
    const doc = state.preview.document;
    const hasDoc = !!(doc && doc.pages && doc.pages.length);
    const page = hasDoc ? doc.pages[state.preview.pageIndex] : null;
    const count = hasDoc ? doc.pageCount : 0;
    const pageOverflow = !!(page && page.overflow);
    const globalOverflow = !hasDoc || !!doc.overflow;
    const busy = state.preview.busy;
    const active = state.preview.active;

    els.previewOverflow.hidden = !pageOverflow;
    els.previewOverflowText.textContent = page && page.overflow
      ? page.overflowMessage
      : (doc && doc.overflowMessage) || '预览生成失败，请重试。';

    els.previewMeta.innerHTML = '';
    if (hasDoc) {
      addMetaChip(doc.settings.exportLayout === 'single' ? '单栏排列' : '双栏并列');
      addMetaChip('每页 ' + doc.rowsPerPage + ' 行', 'plain');
      addMetaChip('共 ' + doc.pageCount + ' 页', 'plain');
      addMetaChip(core.EXPORT_WIDTH + ' × ' + core.EXPORT_HEIGHT + ' px', 'plain');
      if (page.overflow) addMetaChip('第 ' + page.pageNumber + ' 页超出单页', 'clay');
      else if (page.autoScaled) addMetaChip('本页自动缩放至 ' + Math.round(page.scale * 100) + '%', 'clay');
      else addMetaChip('本页原始字号', 'plain');
      if (page.gapCompressed) addMetaChip('本页字距已收紧', 'clay');
      if (doc.overflow && !page.overflow) addMetaChip('第 ' + doc.overflowPages.join('、') + ' 页需要调整', 'clay');
    }

    els.previewPager.hidden = !hasDoc || count <= 1;
    els.previewPager.parentElement.classList.toggle('has-pager', hasDoc && count > 1);
    els.pageIndicator.textContent = hasDoc ? '第 ' + (state.preview.pageIndex + 1) + ' / ' + count + ' 页' : '';
    els.prevPageBtn.disabled = busy || !hasDoc || state.preview.pageIndex <= 0;
    els.nextPageBtn.disabled = busy || !hasDoc || state.preview.pageIndex >= count - 1;

    els.saveImageLabel.textContent = count > 1 ? '导出全部 ' + count + ' 页图片' : '保存高清图片';
    els.saveImageSub.textContent = count > 1 ? 'ZIP' : 'PNG';
    els.exportPdfLabel.textContent = count > 1 ? '导出全部 ' + count + ' 页 PDF' : '导出单页 PDF';
    els.exportPdfSub.textContent = count > 1 ? count + ' 页 A4' : 'A4';
    els.saveCurrentPageBtn.hidden = count <= 1;
    els.saveCurrentPageBtn.textContent = '仅保存当前第 ' + (state.preview.pageIndex + 1) + ' 页 PNG';

    if (busy && active === els.saveImageBtn) els.saveImageSub.textContent = '处理中…';
    if (busy && active === els.exportPdfBtn) els.exportPdfSub.textContent = '处理中…';
    if (busy && active === els.saveCurrentPageBtn) els.saveCurrentPageBtn.textContent = '生成中…';

    [els.saveImageBtn, els.exportPdfBtn, els.saveCurrentPageBtn].forEach((button) => {
      button.classList.toggle('is-busy', busy && button === active);
    });
    els.saveImageBtn.disabled = busy || globalOverflow;
    els.exportPdfBtn.disabled = busy || globalOverflow;
    els.saveCurrentPageBtn.disabled = busy || globalOverflow;
    els.fullscreenPreviewBtn.disabled = !hasDoc || globalOverflow || busy;

    let hint;
    if (!hasDoc) {
      hint = (doc && doc.overflowMessage) || '预览暂时无法生成，请重试。';
    } else if (doc.overflow) {
      hint = doc.overflowMessage;
    } else if (count > 1) {
      hint = '多页图片会打包为一个 ZIP（每页一张高清 PNG）；PDF 会按分页生成 ' + count + ' 页 A4，可直接打印、转发或保存。';
    } else {
      hint = '图片为白底高清 PNG；PDF 为单页 A4，可直接转发、打印或保存。';
    }
    els.previewHint.textContent = hint;
    els.previewHint.classList.toggle('is-warning', !!doc && (doc.overflow || !hasDoc));
    els.previewEditBtn.textContent = (pageOverflow || (doc && doc.overflow)) ? '返回调整曲谱' : '返回继续修改';
  }

  function setPreviewBusy(busy, active) {
    state.preview.busy = !!busy;
    state.preview.active = busy ? (active || null) : null;
    updatePreviewUI();
  }

  function refreshPreview() {
    let doc;
    try {
      doc = core.buildDocument(state.score, measureForLayout);
    } catch (error) {
      doc = {
        pages: [], pageCount: 0, rowsPerPage: state.score.pagination.rowsPerPage, overflow: true,
        overflowPages: [], overflowMessage: '预览生成失败：' + (error && error.message ? error.message : '未知错误'), settings: state.score.settings
      };
    }
    state.preview.document = doc;
    if (doc.pageCount > 0) state.preview.pageIndex = clamp(state.preview.pageIndex, 0, doc.pageCount - 1);
    else state.preview.pageIndex = 0;
    if (doc.pages.length) drawPreviewPage();
    updatePreviewUI();
  }

  function changePreviewPage(delta) {
    const doc = state.preview.document;
    if (!doc || state.preview.busy) return;
    const next = clamp(state.preview.pageIndex + delta, 0, Math.max(0, doc.pageCount - 1));
    if (next === state.preview.pageIndex) return;
    state.preview.pageIndex = next;
    drawPreviewPage();
    updatePreviewUI();
  }

  function openPreviewModal() {
    cancelActiveDrag();
    if (!hasExportableContent()) {
      showToast('先写一句歌词，或放一个鼓点吧');
      return;
    }
    state.preview.document = null;
    state.preview.pageIndex = 0;
    openModal('preview', { focusEl: els.previewModal.querySelector('.modal-close--static') });
    refreshPreview();
  }

  function openSettingsFromPreview() {
    closeModal('preview');
    openSettingsModal();
  }

  function canvasToBlob(canvas, type, quality) {
    return new Promise((resolve, reject) => {
      try {
        canvas.toBlob((blob) => { if (blob) resolve(blob); else reject(new Error('浏览器没有返回图片数据')); }, type, quality);
      } catch (error) { reject(error); }
    });
  }

  function downloadBlob(blob, filename) {
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.rel = 'noopener';
    link.style.display = 'none';
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 5000);
  }

  async function renderPageBlob(documentLayout, pageIndex, type, quality) {
    const page = documentLayout && documentLayout.pages[pageIndex];
    if (!page) throw new Error('找不到要导出的页面');
    drawLayoutToCanvas(exportCanvas, page);
    return canvasToBlob(exportCanvas, type, quality);
  }

  async function handleSaveImage() {
    const doc = state.preview.document;
    if (state.preview.busy || !doc || doc.overflow) return;
    setPreviewBusy(true, els.saveImageBtn);
    try {
      const base = safeFileBase();
      if (doc.pageCount === 1) {
        const blob = await renderPageBlob(doc, 0, 'image/png');
        downloadBlob(blob, base + '_鼓谱_A4.png');
        showToast('高清 PNG 已开始下载');
      } else {
        const entries = [];
        for (let pageIndex = 0; pageIndex < doc.pageCount; pageIndex++) {
          const blob = await renderPageBlob(doc, pageIndex, 'image/png');
          entries.push({
            name: base + '_第' + (pageIndex + 1) + '页.png',
            data: new Uint8Array(await blob.arrayBuffer())
          });
        }
        const zipBytes = zip.buildZip(entries);
        downloadBlob(new Blob([zipBytes], { type: 'application/zip' }), base + '_鼓谱_A4_' + doc.pageCount + '页图片.zip');
        showToast('已开始下载 ' + doc.pageCount + ' 页高清 PNG 压缩包');
      }
    } catch (error) {
      showToast('图片生成失败，请重试');
    } finally {
      setPreviewBusy(false);
    }
  }

  async function handleSaveCurrentPage() {
    const doc = state.preview.document;
    if (state.preview.busy || !doc || doc.overflow || doc.pageCount <= 1) return;
    const pageIndex = state.preview.pageIndex;
    setPreviewBusy(true, els.saveCurrentPageBtn);
    try {
      const base = safeFileBase();
      const blob = await renderPageBlob(doc, pageIndex, 'image/png');
      downloadBlob(blob, base + '_鼓谱_A4_第' + (pageIndex + 1) + '页.png');
      showToast('当前第 ' + (pageIndex + 1) + ' 页高清 PNG 已开始下载');
    } catch (error) {
      showToast('图片生成失败，请重试');
    } finally {
      setPreviewBusy(false);
    }
  }

  async function handleExportPdf() {
    const doc = state.preview.document;
    if (state.preview.busy || !doc || doc.overflow) return;
    const token = {};
    state.preview.exportToken = token;
    setPreviewBusy(true, els.exportPdfBtn);
    try {
      const jpegs = [];
      for (let pageIndex = 0; pageIndex < doc.pageCount; pageIndex++) {
        const blob = await renderPageBlob(doc, pageIndex, 'image/jpeg', 0.96);
        jpegs.push(new Uint8Array(await blob.arrayBuffer()));
      }
      if (state.preview.exportToken !== token) return;
      const pdfBytes = pdf.buildJpegPdfPages(jpegs, {
        width: core.EXPORT_WIDTH, height: core.EXPORT_HEIGHT
      });
      const base = safeFileBase();
      const filename = base + '_鼓谱_A4' + (doc.pageCount > 1 ? '_' + doc.pageCount + '页' : '') + '.pdf';
      downloadBlob(new Blob([pdfBytes], { type: 'application/pdf' }), filename);
      showToast(doc.pageCount > 1 ? '已开始下载 ' + doc.pageCount + ' 页 A4 PDF' : '单页 A4 PDF 已开始下载');
    } catch (error) {
      showToast('PDF 生成失败，请重试');
    } finally {
      if (state.preview.exportToken === token) {
        state.preview.exportToken = null;
        setPreviewBusy(false);
      }
    }
  }

  /* =======================================================
     视口、输入法、手机横屏提示与全屏预览
     ======================================================= */

  function isTextEntryElement(el) {
    if (!el || !el.tagName) return false;
    if (el.tagName === 'TEXTAREA') return true;
    if (el.tagName !== 'INPUT') return false;
    return !['range', 'checkbox', 'radio', 'color', 'button', 'submit', 'reset', 'file'].includes((el.type || 'text').toLowerCase());
  }

  function syncViewportMetrics() {
    const vv = window.visualViewport;
    const height = vv ? vv.height : window.innerHeight;
    if (!isFinite(height) || height <= 0) return;
    const rounded = Math.round(height);
    if (rounded === state.viewportHeight && document.documentElement.style.getPropertyValue('--app-height')) return;
    state.viewportHeight = rounded;
    document.documentElement.style.setProperty('--app-height', rounded + 'px');
    if (state.fullscreen.open) layoutFullscreenPage();
    window.requestAnimationFrame(syncAllLyricScrollbars);
  }

  // 兜底：某些 iOS 版本仍可能因输入框自动缩放留下 >1 的 visualViewport.scale。
  // 失焦后短暂加 maximum-scale=1 并滚回顶部，再恢复原始 viewport 设置。
  function resetVisualZoomAfterBlur() {
    const vv = window.visualViewport;
    if (!vv || vv.scale <= 1.01) return;
    const meta = document.querySelector('meta[name="viewport"]');
    if (!meta) return;
    const original = meta.getAttribute('content');
    try {
      meta.setAttribute('content', original + ', maximum-scale=1');
      void document.documentElement.offsetWidth;
      window.scrollTo(0, 0);
      window.setTimeout(() => {
        meta.setAttribute('content', original);
        syncViewportMetrics();
      }, 80);
    } catch (error) {
      meta.setAttribute('content', original);
    }
  }

  function handleInputFocusIn(event) {
    if (!isTextEntryElement(event.target)) return;
    state.focusedInput = event.target;
    document.body.classList.add('is-input-focused');
    window.setTimeout(() => {
      syncViewportMetrics();
      if (state.focusedInput === event.target && event.target.isConnected) {
        try { event.target.scrollIntoView({ block: 'nearest', inline: 'nearest' }); } catch (error) { /* ignore */ }
      }
    }, 100);
  }

  function handleInputFocusOut(event) {
    if (!isTextEntryElement(event.target)) return;
    if (state.focusedInput === event.target) state.focusedInput = null;
    document.body.classList.remove('is-input-focused');
    window.setTimeout(() => {
      if (state.focusedInput) return;
      syncViewportMetrics();
      resetVisualZoomAfterBlur();
      window.scrollTo(0, 0);
      syncViewportMetrics();
      window.requestAnimationFrame(syncAllLyricScrollbars);
    }, 70);
  }

  function handleViewportWindowResize() {
    if (state.activeDrag || state.pending || state.lyricSliderDrag) cancelActiveDrag();
    updateOrientationGate();
    syncViewportMetrics();
    syncAllLyricScrollbars();
    if (state.fullscreen.open) layoutFullscreenPage();
  }

  function isPhoneSizedDevice() {
    const width = (window.screen && window.screen.width) || window.innerWidth || 0;
    const height = (window.screen && window.screen.height) || window.innerHeight || 0;
    return Math.min(width, height) <= PHONE_MAX_SHORT_SIDE;
  }

  function isStandalonePwa() {
    return !!(window.matchMedia && (window.matchMedia('(display-mode: standalone)').matches ||
      window.matchMedia('(display-mode: fullscreen)').matches)) || window.navigator.standalone === true;
  }

  let orientationLockInFlight = false;
  async function attemptLandscapeLock() {
    if (!isPhoneSizedDevice() || !isStandalonePwa()) return false;
    if (!screen.orientation || typeof screen.orientation.lock !== 'function') return false;
    if (orientationLockInFlight) return false;
    orientationLockInFlight = true;
    try {
      const result = screen.orientation.lock('landscape');
      if (result && typeof result.then === 'function') await result;
      return true;
    } catch (error) {
      return false;
    } finally {
      orientationLockInFlight = false;
    }
  }

  function tryReleaseLandscapeLockForTablet() {
    if (!isStandalonePwa() || isPhoneSizedDevice()) return;
    if (screen.orientation && typeof screen.orientation.unlock === 'function') {
      try { screen.orientation.unlock(); } catch (error) { /* ignore */ }
    }
  }

  function updateOrientationGate() {
    const shouldShow = !!(window.matchMedia && window.matchMedia(PHONE_PORTRAIT_QUERY).matches);
    if (state.orientationGateShown === shouldShow) return;
    state.orientationGateShown = shouldShow;
    els.orientationGate.hidden = !shouldShow;
    document.body.classList.toggle('orientation-gate-open', shouldShow);
    if (shouldShow) {
      if (state.activeDrag || state.pending || state.lyricSliderDrag) cancelActiveDrag();
      setAppPassive(true);
      const lockAvailable = !!(screen.orientation && typeof screen.orientation.lock === 'function');
      els.orientationLockBtn.hidden = !(isStandalonePwa() && isPhoneSizedDevice() && lockAvailable);
      window.requestAnimationFrame(() => {
        if (state.orientationGateShown) {
          const focusTarget = els.orientationLockBtn.hidden ? els.orientationGate : els.orientationLockBtn;
          try { focusTarget.focus({ preventScroll: true }); } catch (error) { /* ignore */ }
        }
      });
    } else {
      if (!state.fullscreen.open) setAppPassive(false);
    }
  }

  function setAppPassive(passive) {
    if (!els.app) return;
    if (passive) {
      els.app.setAttribute('inert', '');
      els.app.setAttribute('aria-hidden', 'true');
    } else {
      els.app.removeAttribute('inert');
      els.app.removeAttribute('aria-hidden');
    }
  }

  async function handleOrientationLockButton() {
    const button = els.orientationLockBtn;
    if (button.disabled) return;
    button.disabled = true;
    button.textContent = '正在尝试锁定横屏…';
    const ok = await attemptLandscapeLock();
    button.disabled = false;
    button.textContent = ok ? '已请求锁定横屏' : '无法自动锁定，请手动横屏';
  }

  /* ---------- 全屏预览 ---------- */

  function drawFullscreenPage() {
    const doc = state.preview.document;
    const page = doc && doc.pages[state.fullscreen.pageIndex];
    if (!page) return;
    drawLayoutToCanvas(els.fsCanvas, page);
  }

  function layoutFullscreenPage() {
    if (!state.fullscreen.open) return;
    const stageWidth = Math.max(120, els.fsStage.clientWidth - 32);
    const stageHeight = Math.max(120, els.fsStage.clientHeight - 24);
    const aspect = core.PAGE_WIDTH / core.PAGE_HEIGHT;
    const fitWidth = Math.min(stageWidth, stageHeight * aspect);
    const fitHeight = fitWidth / aspect;
    const zoom = FS_ZOOM_STEPS[state.fullscreen.zoomIndex] || 1;
    const width = fitWidth * zoom;
    const height = fitHeight * zoom;
    els.fsPageWrap.style.width = Math.max(80, Math.round(width)) + 'px';
    els.fsPageWrap.style.height = Math.max(80, Math.round(height)) + 'px';
    els.fsZoomLabel.textContent = Math.round(zoom * 100) + '%';
    els.fsPageWrap.classList.toggle('is-zoomed', zoom > 1.001);
  }

  function updateFullscreenUI() {
    const doc = state.preview.document;
    const count = doc && doc.pages ? doc.pages.length : 0;
    const index = state.fullscreen.pageIndex;
    els.fsPageIndicator.textContent = '第 ' + (index + 1) + ' / ' + Math.max(1, count) + ' 页';
    els.fsPrevBtn.disabled = index <= 0;
    els.fsNextBtn.disabled = index >= count - 1;
    els.fsZoomOutBtn.disabled = state.fullscreen.zoomIndex <= 0;
    els.fsZoomInBtn.disabled = state.fullscreen.zoomIndex >= FS_ZOOM_STEPS.length - 1;
    els.fsFitBtn.classList.toggle('is-fit', FS_ZOOM_STEPS[state.fullscreen.zoomIndex] === 1);
    els.fsFitBtn.setAttribute('aria-pressed', FS_ZOOM_STEPS[state.fullscreen.zoomIndex] === 1 ? 'true' : 'false');
  }

  function openFullscreenPreview() {
    const doc = state.preview.document;
    if (!doc || !doc.pages || !doc.pages.length || doc.overflow) {
      showToast('当前曲谱超出一页可读范围，请先调整分页或字号');
      return;
    }
    if (state.fullscreen.open) return;
    cancelActiveDrag();
    state.fullscreen.open = true;
    state.fullscreen.pageIndex = clamp(state.preview.pageIndex, 0, doc.pageCount - 1);
    state.fullscreen.zoomIndex = FS_DEFAULT_ZOOM_INDEX;
    state.fullscreen.nativeActive = false;
    els.fullscreenPreview.hidden = false;
    document.body.classList.add('is-fullscreen-preview');
    setAppPassive(true);
    els.previewModal.setAttribute('inert', '');
    drawFullscreenPage();
    layoutFullscreenPage();
    updateFullscreenUI();
    const el = els.fullscreenPreview;
    const request = el.requestFullscreen || el.webkitRequestFullscreen;
    if (request) {
      try {
        const result = request.call(el, { navigationUI: 'hide' });
        if (result && typeof result.catch === 'function') result.catch(() => { /* 全屏 API 被拒绝：保留固定全屏遮罩兜底 */ });
      } catch (error) { /* 兜底遮罩仍然显示 */ }
    }
    window.setTimeout(() => {
      if (state.fullscreen.open) {
        try { els.fsExitBtn.focus({ preventScroll: true }); } catch (error) { /* ignore */ }
        layoutFullscreenPage();
      }
    }, 40);
  }

  function exitFullscreenPreview(options) {
    if (!state.fullscreen.open) return;
    const opts = options || {};
    state.fullscreen.open = false;
    state.fullscreen.nativeActive = false;
    state.fullscreen.exitedAt = Date.now();
    els.fullscreenPreview.hidden = true;
    document.body.classList.remove('is-fullscreen-preview');
    if (state.orientationGateShown) setAppPassive(true);
    else setAppPassive(false);
    els.previewModal.removeAttribute('inert');
    els.fullscreenPreview.removeAttribute('inert');
    const nativeElement = document.fullscreenElement || document.webkitFullscreenElement;
    const exit = document.exitFullscreen || document.webkitExitFullscreen;
    if (!opts.skipExit && nativeElement === els.fullscreenPreview && exit) {
      try {
        const result = exit.call(document);
        if (result && typeof result.catch === 'function') result.catch(() => { /* ignore */ });
      } catch (error) { /* ignore */ }
    }
    if (!opts.skipFocus) {
      try { els.fullscreenPreviewBtn.focus({ preventScroll: true }); } catch (error) { /* ignore */ }
    }
  }

  function handleFullscreenChange() {
    const fullElement = document.fullscreenElement || document.webkitFullscreenElement;
    const overlayIsFull = fullElement === els.fullscreenPreview;
    if (state.fullscreen.open) {
      if (overlayIsFull) {
        state.fullscreen.nativeActive = true;
        layoutFullscreenPage();
      } else if (state.fullscreen.nativeActive) {
        // 用户用浏览器自身的 Esc / 手势退出原生全屏：同步关闭遮罩。
        exitFullscreenPreview({ skipExit: true });
      }
    } else if (!overlayIsFull) {
      state.fullscreen.nativeActive = false;
    }
  }

  function changeFullscreenPage(delta) {
    const doc = state.preview.document;
    if (!doc || !doc.pages || !doc.pages.length) return;
    const next = clamp(state.fullscreen.pageIndex + delta, 0, doc.pageCount - 1);
    if (next === state.fullscreen.pageIndex) return;
    state.fullscreen.pageIndex = next;
    state.preview.pageIndex = next;
    drawFullscreenPage();
    els.fsStage.scrollTop = 0;
    els.fsStage.scrollLeft = 0;
    layoutFullscreenPage();
    updateFullscreenUI();
    updatePreviewUI();
  }

  function changeFullscreenZoom(delta) {
    const next = clamp(state.fullscreen.zoomIndex + delta, 0, FS_ZOOM_STEPS.length - 1);
    if (next === state.fullscreen.zoomIndex) return;
    state.fullscreen.zoomIndex = next;
    layoutFullscreenPage();
    updateFullscreenUI();
    els.fsStage.scrollTop = 0;
    els.fsStage.scrollLeft = 0;
    if (next === FS_DEFAULT_ZOOM_INDEX) {
      // 点击“适应屏幕”时保持页面居中，滚动位置归零。
      els.fsStage.scrollTop = 0;
      els.fsStage.scrollLeft = 0;
    }
  }

  function fitFullscreenPreview() {
    if (state.fullscreen.zoomIndex !== FS_DEFAULT_ZOOM_INDEX) {
      state.fullscreen.zoomIndex = FS_DEFAULT_ZOOM_INDEX;
      layoutFullscreenPage();
      updateFullscreenUI();
    }
    els.fsStage.scrollTop = 0;
    els.fsStage.scrollLeft = 0;
  }

  function trapFullscreenFocus(event) {
    if (event.key !== 'Tab') return;
    const focusables = Array.from(els.fullscreenPreview.querySelectorAll('button:not([disabled])'))
      .filter((el) => el.getClientRects().length > 0);
    if (!focusables.length) return;
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    if (event.shiftKey && (document.activeElement === first || !els.fullscreenPreview.contains(document.activeElement))) {
      event.preventDefault(); last.focus();
    } else if (!event.shiftKey && (document.activeElement === last || !els.fullscreenPreview.contains(document.activeElement))) {
      event.preventDefault(); first.focus();
    }
  }
 
 /* =======================================================
     v2.1.1 Manual edit：增加曲谱编辑区返回顶部功能
     ======================================================= */
	function showBackToTopBtn(btn, scroller) {
		btn.classList.toggle('show', scroller.scrollTop > 240);
	}

	function toTop(scroller) {
		const behavior = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
		if (scroller) scroller.scrollTo({ top: 0, behavior });
		window.scrollTo({ top: 0, behavior });
	}

	function backToTop() {
		const backToTopBtn = document.getElementById('backToTopBtn');
		const scoreScroller =document.querySelector('.score-scroll');
		scoreScroller.addEventListener('scroll', (e) => showBackToTopBtn(backToTopBtn, scoreScroller), { passive: true });
		backToTopBtn.addEventListener('click', (e) => {
			e.preventDefault();
			e.stopPropagation();
			toTop(scoreScroller);
		});
	}
  /* =======================================================
     事件绑定、SW 注册与启动
     ======================================================= */

  function buildSwatches() {
    document.querySelectorAll('[data-swatches]').forEach((container) => {
      container.innerHTML = core.COLOR_PRESETS.map((color) => {
        const name = SWATCH_NAMES[color.toLowerCase()] || color;
        return '<button type="button" class="swatch" data-color="' + color + '" style="--swatch:' + color + '"' +
          ' title="' + name + ' ' + color + '" aria-label="' + name + ' ' + color + '"></button>';
      }).join('');
    });
    document.querySelectorAll('[data-line-swatches]').forEach((container) => {
      container.innerHTML = core.COLOR_PRESETS.map((color) => {
        const name = SWATCH_NAMES[color.toLowerCase()] || color;
        return '<button type="button" class="swatch" data-line-color="' + color + '" style="--swatch:' + color + '"' +
          ' title="' + name + ' ' + color + '" aria-label="' + name + ' ' + color + '"></button>';
      }).join('');
    });
  }

  function handleDocumentClick(event) {
    const closer = event.target.closest('[data-close-modal]');
    if (closer) {
      closeModal(closer.dataset.closeModal);
      return;
    }
    if (event.target.closest('[data-confirm-cancel]')) cancelConfirm();
  }

  function handleDocumentKeydown(event) {
    if (state.fullscreen.open) {
      if (event.key === 'Escape') {
        event.preventDefault();
        exitFullscreenPreview();
        return;
      }
      if (event.key === 'Tab') trapFullscreenFocus(event);
      return;
    }
    if (event.key === 'Escape' && state.fullscreen.exitedAt && Date.now() - state.fullscreen.exitedAt < 260) {
      event.preventDefault();
      return;
    }
    if (event.key === 'Escape') {
      if (state.modalStack.length) {
        event.preventDefault();
        const top = state.modalStack[state.modalStack.length - 1];
        if (top.name === 'confirm') cancelConfirm();
        else closeModal(top.name);
        return;
      }
      if (state.activeDrag || state.pending) {
        event.preventDefault(); cancelActiveDrag(); return;
      }
      if (state.multiSelect) {
        event.preventDefault(); exitMultiSelect();
      }
      return;
    }
    trapModalFocus(event);
  }

  function bindEvents() {
    els.titleButton.addEventListener('click', openTitleModal);
    els.titleForm.addEventListener('submit', submitTitle);
    els.titleInput.addEventListener('input', () => { updateTitleCount(); hideTitleError(); });
    els.titleInput.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' && !event.isComposing && event.keyCode !== 229) { event.preventDefault(); submitTitle(); }
    });

    els.addBeatBtn.addEventListener('click', openBeatModal);
    els.beatForm.addEventListener('submit', submitBeat);
    els.beatInput.addEventListener('input', hideBeatError);
    els.beatInput.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' && !event.isComposing && event.keyCode !== 229) { event.preventDefault(); submitBeat(); }
    });
    els.managePaletteBtn.addEventListener('click', togglePaletteManage);
    els.paletteList.addEventListener('click', handlePaletteClick);
    els.paletteList.addEventListener('pointerdown', handlePalettePointerDown);

    els.addLineBtn.addEventListener('click', addLine);
    els.pasteLyricsBtn.addEventListener('click', openPasteModal);
    els.multiSelectBtn.addEventListener('click', toggleMultiSelect);
    els.editorPane.addEventListener('click', (event) => {
      if (event.target.closest('#multiToolbar')) handleMultiToolbarClick(event);
    });
    els.scoreList.addEventListener('click', handleScoreClick);
    els.scoreList.addEventListener('keydown', handleScoreKeydown);
    els.scoreList.addEventListener('input', (event) => {
      if (event.target.classList.contains('lyric-input')) state.lyricDraft = event.target.value;
    });
    els.scoreList.addEventListener('pointerdown', handleScorePointerDown);
    els.scoreList.addEventListener('scroll', handleScoreListScroll, true);

    els.pasteForm.addEventListener('submit', submitPaste);
    els.pasteInput.addEventListener('input', () => {
      state.pasteDraft = els.pasteInput.value;
      els.pasteError.hidden = true;
      els.pasteInput.classList.remove('is-invalid');
      updatePasteStats();
    });
    els.pasteInput.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' && (event.ctrlKey || event.metaKey) && !event.isComposing) { event.preventDefault(); submitPaste(); }
    });

    els.lineStyleForm.addEventListener('submit', submitLineStyle);
    els.lineStyleForm.addEventListener('input', handleLineStyleInput);
    els.lineStyleForm.addEventListener('change', handleLineStyleChange);
    els.lineStyleForm.addEventListener('click', handleLineStyleClick);
    els.restoreLineGlobalBtn.addEventListener('click', restoreLineGlobal);

    [els.topSettingsBtn, els.bottomSettingsBtn].forEach((button) => button.addEventListener('click', openSettingsModal));
    els.quickPaginationBtn.addEventListener('click', () => {
      openSettingsModal();
      window.setTimeout(() => {
        els.rowsPerPageInput.focus({ preventScroll: true });
        try { els.rowsPerPageInput.select(); } catch (error) { /* ignore */ }
        const group = els.rowsPerPageInput.closest('.settings-group');
        if (group) group.scrollIntoView({ block: 'center', behavior: prefersReducedMotion ? 'auto' : 'smooth' });
      }, 90);
    });
    els.settingsForm.addEventListener('submit', submitSettings);
    els.settingsForm.addEventListener('input', handleSettingsInput);
    els.settingsForm.addEventListener('change', handleSettingsChange);
    els.settingsForm.addEventListener('click', handleSettingsClick);
    els.resetStyleBtn.addEventListener('click', resetStyleDraft);

    els.topDraftsBtn.addEventListener('click', openDraftsModal);
    els.resumeDraftsBtn.addEventListener('click', openDraftsModal);
    els.resumeContinueBtn.addEventListener('click', () => {
      state.resumeNotice = false;
      renderResumeBar();
      els.scoreScroll.focus({ preventScroll: true });
    });
    els.draftList.addEventListener('click', handleDraftListClick);
    els.saveCurrentDraftBtn.addEventListener('click', () => {
      if (state.currentDraftId) openDraftDialog('rename', state.currentDraftId);
      else openDraftDialog('new');
    });
    els.saveAsDraftBtn.addEventListener('click', () => openDraftDialog('new'));
    els.newBlankDraftBtn.addEventListener('click', requestNewBlankDraft);
    els.saveDraftForm.addEventListener('submit', submitDraftDialog);
    els.draftNameInput.addEventListener('input', () => {
      els.draftNameCount.textContent = String(Array.from(els.draftNameInput.value).length);
      els.draftNameError.hidden = true;
      els.draftNameInput.classList.remove('is-invalid');
    });

    [els.topExportBtn, els.bottomExportBtn].forEach((button) => button.addEventListener('click', openPreviewModal));
    els.saveImageBtn.addEventListener('click', handleSaveImage);
    els.saveCurrentPageBtn.addEventListener('click', handleSaveCurrentPage);
    els.exportPdfBtn.addEventListener('click', handleExportPdf);
    els.prevPageBtn.addEventListener('click', () => changePreviewPage(-1));
    els.nextPageBtn.addEventListener('click', () => changePreviewPage(1));
    els.previewEditBtn.addEventListener('click', () => closeModal('preview'));
    els.overflowSettingsBtn.addEventListener('click', openSettingsFromPreview);
    els.fullscreenPreviewBtn.addEventListener('click', openFullscreenPreview);
    els.fsPrevBtn.addEventListener('click', () => changeFullscreenPage(-1));
    els.fsNextBtn.addEventListener('click', () => changeFullscreenPage(1));
    els.fsZoomOutBtn.addEventListener('click', () => changeFullscreenZoom(-1));
    els.fsZoomInBtn.addEventListener('click', () => changeFullscreenZoom(1));
    els.fsFitBtn.addEventListener('click', fitFullscreenPreview);
    els.fsExitBtn.addEventListener('click', () => exitFullscreenPreview());
    els.orientationLockBtn.addEventListener('click', handleOrientationLockButton);

    els.confirmCancelBtn.addEventListener('click', cancelConfirm);
    els.confirmOkBtn.addEventListener('click', acceptConfirm);

    document.addEventListener('click', handleDocumentClick);
    document.addEventListener('keydown', handleDocumentKeydown);
    document.addEventListener('focusin', handleInputFocusIn);
    document.addEventListener('focusout', handleInputFocusOut);
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    document.addEventListener('webkitfullscreenchange', handleFullscreenChange);
    document.addEventListener('touchmove', blockDragTouchMove, { passive: false });
    document.addEventListener('gesturestart', (event) => {
      if (state.activeDrag || state.lyricSliderDrag) event.preventDefault();
    }, { passive: false });
    document.addEventListener('pointerdown', () => {
      if (isPhoneSizedDevice() && isStandalonePwa()) attemptLandscapeLock();
    }, { once: true, passive: true });
    window.addEventListener('pointermove', handlePointerMove, { passive: false });
    window.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('pointercancel', handlePointerCancel);
    window.addEventListener('blur', () => { if (state.activeDrag || state.pending || state.lyricSliderDrag) cancelActiveDrag(); });
    window.addEventListener('resize', handleViewportWindowResize);
    window.addEventListener('orientationchange', () => {
      window.setTimeout(handleViewportWindowResize, 160);
    });
    if (window.visualViewport) {
      window.visualViewport.addEventListener('resize', syncViewportMetrics);
      window.visualViewport.addEventListener('scroll', syncViewportMetrics);
    }
    if (window.matchMedia) {
      const portraitQuery = window.matchMedia(PHONE_PORTRAIT_QUERY);
      if (portraitQuery.addEventListener) portraitQuery.addEventListener('change', updateOrientationGate);
      else if (portraitQuery.addListener) portraitQuery.addListener(updateOrientationGate);
    }
    window.addEventListener('pagehide', () => { if (state.saveTimer) saveNow(); });
    window.addEventListener('beforeunload', () => { if (state.saveTimer) saveNow(); });
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden' && state.saveTimer) saveNow();
    });
  }

  function registerServiceWorker() {
    if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return;
    if (!/^https?:$/i.test(window.location.protocol)) return; // file:// 直接打开时无需 SW，功能照常可用
    navigator.serviceWorker.register('./sw.js').catch((error) => {
      // 注册失败不影响核心编辑与导出；例如某些隐私浏览模式会禁用 Service Worker。
      console.warn('离线缓存 Service Worker 注册失败，应用仍可使用：', error && error.message ? error.message : error);
    });
  }

  function attachManifestLink() {
    if (!/^https?:$/i.test(window.location.protocol)) return;
    if (document.querySelector('link[rel="manifest"]')) return;
    const link = document.createElement('link');
    link.rel = 'manifest';
    // 主 manifest.orientation 为 landscape（手机 PWA 横屏）；平板使用 any，保留竖屏编辑能力。
    link.href = isPhoneSizedDevice() ? 'manifest.json' : 'manifest-tablet.json';
    document.head.appendChild(link);
  }

  function init() {
    buildSwatches();
    const persisted = loadStore();
    if (persisted && persisted.workspace) {
      state.score = persisted.workspace.score;
      state.currentDraftId = persisted.currentDraftId;
      state.drafts = persisted.drafts;
      state.workspaceUpdatedAt = persisted.workspace.updatedAt;
      state.resumeNotice = core.hasScoreContent(state.score);
    } else {
      state.score = core.createBlankScore();
      state.currentDraftId = null;
      state.drafts = persisted ? persisted.drafts : [];
      state.workspaceUpdatedAt = 0;
      state.resumeNotice = false;
    }
    bindEvents();
    renderAll();
    setSaveState('saved');
    attachManifestLink();
    registerServiceWorker();
    syncViewportMetrics();
    updateOrientationGate();
    tryReleaseLandscapeLockForTablet();
    if (isPhoneSizedDevice() && isStandalonePwa()) attemptLandscapeLock();

		//v.2.1.1 Manual edit：增加曲谱编辑区返回顶部按钮
		backToTop()
    // 自动化测试与调试的只读/受控入口；日常使用不依赖它。
    window.__DRUMSCORE_DEBUG__ = {
      getScore: () => cloneJson(state.score),
      getState: () => ({
        currentDraftId: state.currentDraftId,
        drafts: cloneJson(state.drafts),
        workspaceUpdatedAt: state.workspaceUpdatedAt,
        resumeNotice: state.resumeNotice,
        multiSelect: state.multiSelect,
        selectedLineIds: state.selectedLineIds.slice(),
        paletteManaging: state.paletteManaging,
        modalStack: state.modalStack.map((entry) => entry.name),
        orientationGateVisible: !els.orientationGate.hidden,
        appInert: els.app.hasAttribute('inert'),
        dragLocked: !!state.dragScrollLock,
        lyricSliderDragging: !!state.lyricSliderDrag,
        activeDragType: state.activeDrag ? state.activeDrag.type : null,
        bubbleVisible: !els.beatBubble.hidden,
        bubbleText: els.beatBubble.hidden ? '' : els.beatBubble.textContent,
        viewportHeight: state.viewportHeight,
        fullscreen: {
          open: state.fullscreen.open, pageIndex: state.fullscreen.pageIndex,
          zoomIndex: state.fullscreen.zoomIndex, nativeActive: state.fullscreen.nativeActive
        },
        preview: {
          pageIndex: state.preview.pageIndex, busy: state.preview.busy,
          pageCount: state.preview.document ? state.preview.document.pageCount : 0,
          overflow: state.preview.document ? state.preview.document.overflow : null
        }
      }),
      getDocument: () => {
        if (!state.preview.document) return null;
        const doc = state.preview.document;
        return {
          pageCount: doc.pageCount, rowsPerPage: doc.rowsPerPage, lineCount: doc.lineCount,
          overflow: doc.overflow, overflowPages: doc.overflowPages || [],
          autoScaledPages: doc.autoScaledPages || [], gapCompressedPages: doc.gapCompressedPages || [],
          pages: (doc.pages || []).map((page) => ({
            pageNumber: page.pageNumber, pageCount: page.pageCount, lineCount: page.lineCount,
            columnCount: page.columnCount, columnRows: page.columnRows, scale: page.scale,
            autoScaled: page.autoScaled, gapCompressed: page.gapCompressed, overflow: page.overflow,
            overflowMessage: page.overflowMessage, ops: page.ops.length, laneWidth: page.laneWidth,
            laneScale: page.laneScale
          }))
        };
      }
    };
  }
	
	init();
	
})();


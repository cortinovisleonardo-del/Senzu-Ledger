var detailTab = 'overview';
var modalFlipTimer = null;
var activeBridgePairKey = null;
var swapSourceSlot = null;

function cardFromState(id) {
  var sid = String(id || '');
  return ownedById(sid) || (state.catalog || []).find(function (c) {
    return String(c.id) === sid;
  }) || null;
}

function removeCompatPopover() {
  var pop = document.getElementById('dossier-compat-popover');
  if (pop) pop.remove();
}

function showModal(title, kicker, bodyHtml, wide) {
  var root = $('#modal-root');
  if (!root) return;
  if (modalFlipTimer) { clearTimeout(modalFlipTimer); modalFlipTimer = null; }
  removeCompatPopover();
  root.innerHTML = '<div class="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="modal-title-heading">' +
    '<div class="modal-flip-stage">' +
      '<div class="modal' + (wide ? ' wide' : '') + '">' +
        '<div class="modal-head">' +
          '<div><span class="section-kicker">' + esc(kicker || '') + '</span><h2 id="modal-title-heading">' + esc(title || '') + '</h2></div>' +
          '<button type="button" class="modal-close" data-close aria-label="Close">×</button>' +
        '</div>' +
        '<div class="modal-content">' + (bodyHtml || '') + '</div>' +
      '</div>' +
    '</div>' +
  '</div>';

  var backdrop = $('.modal-backdrop', root);
  if (backdrop) {
    backdrop.addEventListener('click', function (e) {
      if (e.target === backdrop) closeModal();
    });
  }
  $$('[data-close]', root).forEach(function (btn) {
    btn.onclick = closeModal;
  });
}

function closeModal() {
  if (modalFlipTimer) { clearTimeout(modalFlipTimer); modalFlipTimer = null; }
  removeCompatPopover();
  if (typeof stopLiveScan === 'function') stopLiveScan(false);
  if (typeof stopFYIScan === 'function') stopFYIScan();
  var tv = document.getElementById('tv-preview-overlay');
  if (tv) tv.remove();
  var root = $('#modal-root');
  if (root) root.innerHTML = '';
}

function fieldInput(label, key, val, type, min, max) {
  return '<label class="edit-field"><span>' + esc(label) + '</span>' +
    '<input type="' + esc(type || 'text') + '" data-edit="' + esc(key) + '" value="' + esc(val == null ? '' : val) + '"' +
    (min != null ? ' min="' + esc(min) + '"' : '') +
    (max != null ? ' max="' + esc(max) + '"' : '') +
    '></label>';
}

function fieldSelect(label, key, val, options) {
  var cur = String(val == null ? '' : val);
  return '<label class="edit-field"><span>' + esc(label) + '</span>' +
    '<select data-edit="' + esc(key) + '">' +
    (options || []).map(function (opt) {
      var ov = String(opt[0]);
      var ol = String(opt[1] != null ? opt[1] : opt[0]);
      return '<option value="' + esc(ov) + '"' + (cur === ov ? ' selected' : '') + '>' + esc(ol) + '</option>';
    }).join('') +
    '</select></label>';
}

function saveDetail(root) {
  var c = ownedById(currentDetails);
  if (!c || !root) return;
  var getVal = function (k) {
    var el = $('[data-edit="' + k + '"]', root);
    return el ? el.value : '';
  };
  var clamp = function (v, lo, hi, fallback) {
    var n = parseInt(v, 10);
    if (!Number.isFinite(n)) return fallback;
    return Math.max(lo, Math.min(hi, n));
  };

  var nextName = getVal('name').trim();
  if (nextName) c.name = nextName;
  c.title = getVal('title').trim();
  c.level = clamp(getVal('level'), 1, maxLevel(c), c.level || 1);
  c.sa = clamp(getVal('sa'), 1, maxSA(c), c.sa || 1);
  c.targetSA = clamp(getVal('targetSA'), 1, maxSA(c), c.targetSA || maxSA(c));
  c.copies = clamp(getVal('copies'), 1, 99, c.copies || 1);
  c.potential = clamp(getVal('potential'), 0, 100, c.potential || 0);
  c.linkLevel = clamp(getVal('linkLevel'), 1, 10, c.linkLevel || 1);
  c.ezaStage = getVal('ezaStage') || 'none';
  c.hasEza = c.ezaStage === 'EZA' || c.ezaStage === 'SEZA';
  c.additional = clamp(getVal('additional'), 0, 30, c.additional || 0);
  c.critical = clamp(getVal('critical'), 0, 30, c.critical || 0);
  c.dodge = clamp(getVal('dodge'), 0, 30, c.dodge || 0);
  c.stats = Object.assign({}, c.stats || {}, {
    hp: getVal('hp').trim(),
    atk: getVal('atk').trim(),
    def: getVal('def').trim()
  });
  c.personalNote = getVal('personalNote').trim();

  save();
  renderBox();
  renderTeam();
  if (activeView === 'training' && typeof renderTraining === 'function') renderTraining();
  renderDetails();
  toast('Card progress saved.', 'ok');
}

var TV_CLIP_STORAGE = 'senzu-tv-clips-v1';

function getTvClipMap() {
  try {
    return JSON.parse(localStorage.getItem(TV_CLIP_STORAGE) || '{}') || {};
  } catch (_) {
    return {};
  }
}

function saveTvClip(cardId, animType, url) {
  try {
    var map = getTvClipMap();
    var key = String(cardId || '') + ':' + String(animType || 'super');
    if (url) map[key] = url;
    else delete map[key];
    localStorage.setItem(TV_CLIP_STORAGE, JSON.stringify(map));
  } catch (_) {}
}

function safeExternalUrl(url) {
  var u = String(url || '').trim();
  if (/^https?:\/\//i.test(u)) return u;
  return '';
}

function youtubeEmbed(url) {
  var u = safeExternalUrl(url);
  if (!u) return '';
  var m = u.match(/(?:youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/)|youtube-nocookie\.com\/embed\/|youtu\.be\/)([a-zA-Z0-9_-]{6,})/);
  return m ? 'https://www.youtube.com/embed/' + encodeURIComponent(m[1]) + '?autoplay=1&rel=0' : '';
}

var DOKKAN_ANIMATION_REGISTRY = {
  // Bulma (Youth) 1026611 - LR STR
  '1026611:intro': 'https://www.youtube.com/watch?v=AAs_mOB-_mg',
  '1026611:super': 'https://www.youtube.com/watch?v=AAs_mOB-_mg',
  '1026611:ultra': 'https://www.youtube.com/watch?v=AAs_mOB-_mg',
  '1026611:active': 'https://www.youtube.com/watch?v=AAs_mOB-_mg',
  '1026611': 'https://www.youtube.com/watch?v=AAs_mOB-_mg',
  // Goku (Ultra Instinct) 1022631 - LR AGL
  '1022631:super': 'https://www.youtube.com/watch?v=1r0Q706wT7c',
  '1022631:ultra': 'https://www.youtube.com/watch?v=1r0Q706wT7c',
  '1022631:active': 'https://www.youtube.com/watch?v=1r0Q706wT7c',
  '1022631:revival': 'https://www.youtube.com/watch?v=1r0Q706wT7c',
  '1022631': 'https://www.youtube.com/watch?v=1r0Q706wT7c',
  // Super Saiyan God SS Goku & Vegeta / Vegito 1027371 - LR AGL/TEQ
  '1027371:intro': 'https://www.youtube.com/watch?v=68M-x8J5w9U',
  '1027371:super': 'https://www.youtube.com/watch?v=68M-x8J5w9U',
  '1027371:active': 'https://www.youtube.com/watch?v=68M-x8J5w9U',
  '1027371': 'https://www.youtube.com/watch?v=68M-x8J5w9U',
  // Ultimate Gohan (Beast) 1028741 - LR STR
  '1028741:intro': 'https://www.youtube.com/watch?v=Vl31b0uE0pY',
  '1028741:active': 'https://www.youtube.com/watch?v=Vl31b0uE0pY',
  '1028741:super': 'https://www.youtube.com/watch?v=Vl31b0uE0pY',
  '1028741': 'https://www.youtube.com/watch?v=Vl31b0uE0pY'
};

function resolveCardAnimationUrl(c, animType, matched) {
  var customMap = getTvClipMap();
  var clipKey = String(c.id || '') + ':' + String(animType || 'super');
  var customUrl = safeExternalUrl(customMap[clipKey] || '');
  if (customUrl) return { url: customUrl, isCustom: true };
  if (matched && safeExternalUrl(matched.url)) return { url: safeExternalUrl(matched.url), isCustom: false };
  var regKey = String(c.id || '') + ':' + String(animType || 'super');
  if (DOKKAN_ANIMATION_REGISTRY[regKey]) return { url: DOKKAN_ANIMATION_REGISTRY[regKey], isCustom: false };
  if (DOKKAN_ANIMATION_REGISTRY[String(c.id || '')]) return { url: DOKKAN_ANIMATION_REGISTRY[String(c.id || '')], isCustom: false };
  return { url: '', isCustom: false };
}

function openTvPreview(c, animType, animLabel) {
  if (!c) return;
  var existing = document.getElementById('tv-preview-overlay');
  if (existing) existing.remove();

  var labelLower = String(animLabel || animType || '').toLowerCase();
  var anims = Array.isArray(c.animations) ? c.animations : [];
  var matched = anims.find(function (a) {
    return String(a.label || '').toLowerCase().indexOf(labelLower) >= 0 ||
      (animType === 'intro' && /intro|entrance/i.test(a.label || '')) ||
      (animType === 'super' && /super/i.test(a.label || '') && !/ultra/i.test(a.label || '')) ||
      (animType === 'ultra' && /ultra/i.test(a.label || '')) ||
      (animType === 'active' && /active/i.test(a.label || '')) ||
      (animType === 'standby' && /standby/i.test(a.label || '')) ||
      (animType === 'finish' && /finish/i.test(a.label || ''));
  }) || anims[0] || null;

  var excerptMap = {
    super: c.ezaSuperAttack || c.superAttack || '',
    ultra: c.ezaUltraSuperAttack || c.ultraSuperAttack || '',
    unit: c.unitSuperAttack || '',
    intro: c.introSkill || '',
    active: c.ezaActiveSkill || c.activeSkill || '',
    standby: c.standbySkill || '',
    finish: c.finishSkill || '',
    domain: c.domainSkill || '',
    revival: c.revivalSkill || '',
    ko: 'Triggers exclusive victory cinematic frame when landing the finishing blow.'
  };
  var excerpt = excerptMap[animType] || '';
  var aid = typeof cardAssetId === 'function' ? cardAssetId(c.id) : String(c.id || '');
  var hasNumericAid = /^\d{6,8}$/.test(aid);
  var bgImg = hasNumericAid && typeof cardBgUrl === 'function' ? cardBgUrl(c.id) : '';
  var fxImg = hasNumericAid && typeof cardEffectUrl === 'function' ? cardEffectUrl(c.id) : '';
  var charImg = hasNumericAid && typeof cardCharacterArtUrl === 'function' ? cardCharacterArtUrl(c.id) : (typeof fixCardImageUrl === 'function' ? fixCardImageUrl(c.imageURL, c.id) : (c.imageURL || ''));
  var cutinImg = hasNumericAid && typeof cardCutinUrl === 'function' ? cardCutinUrl(c.id) : '';

  var fyiLink = safeExternalUrl(c.sourceUrl) ||
    (/^\d+$/.test(String(c.id || '')) ? 'https://dokkan.fyi/characters/' + encodeURIComponent(c.id) : 'https://dokkan.fyi/characters');

  var resolvedAnim = resolveCardAnimationUrl(c, animType, matched);
  var ytDirectVideo = resolvedAnim.url && /(?:youtube\.com|youtu\.be)/i.test(resolvedAnim.url);
  var ytSearchLink = ytDirectVideo
    ? resolvedAnim.url
    : ('https://www.youtube.com/results?search_query=' + encodeURIComponent('Dokkan Battle ' + c.name + ' ' + animLabel + ' animation'));

  var currentMode = resolvedAnim.url ? 'video' : 'stage';
  var stagePlaying = true;
  var stageSeconds = 2;
  var stageTotalSeconds = 11;
  var stageSpeed = 1;
  var stageTimerInterval = null;

  var getSkillHeaderTitle = function () {
    if (animType === 'intro') return 'PASSIVE SKILL ANIMATION';
    if (animType === 'ultra') return 'ULTRA SUPER ATTACK ANIMATION';
    if (animType === 'super' || animType === 'unit') return 'SUPER ATTACK ANIMATION';
    if (animType === 'active') return 'ACTIVE SKILL ANIMATION';
    if (animType === 'standby' || animType === 'finish') return 'STANDBY SKILL ANIMATION';
    return String(animLabel || 'DOKKAN BATTLE ANIMATION').toUpperCase();
  };

  var buildScreenMarkup = function () {
    resolvedAnim = resolveCardAnimationUrl(c, animType, matched);
    var rawUrl = resolvedAnim.url;
    var yt = rawUrl ? youtubeEmbed(rawUrl) : '';
    var isVideo = rawUrl && /\.(mp4|webm|mov|ogg)(\?|$)/i.test(rawUrl);

    if (currentMode === 'video' && isVideo) {
      return {
        hasVideo: true,
        hasCustom: resolvedAnim.isCustom,
        customValue: resolvedAnim.isCustom ? rawUrl : '',
        html: '<video class="tv-video" src="' + esc(rawUrl) + '" controls autoplay loop playsinline></video>'
      };
    }
    if (currentMode === 'video' && yt) {
      return {
        hasVideo: true,
        hasCustom: resolvedAnim.isCustom,
        customValue: resolvedAnim.isCustom ? rawUrl : '',
        html: '<iframe class="tv-iframe" src="' + esc(yt) + '" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen playsinline title="' + esc(c.name + ' — ' + animLabel) + '"></iframe>'
      };
    }

    // Default: Dynamic Dokkan Stage with DOKKAN.FYI-style video playback controls
    var padSec = function (n) { var v = Number(n) || 0; return v < 10 ? '0' + v : String(v); };
    var safeSec = Number(stageSeconds) || 0;
    var safeTot = Number(stageTotalSeconds) || 11;
    var timeDisplay = '0:' + padSec(safeSec) + ' / 0:' + padSec(safeTot);
    var progressPct = Math.min(100, Math.max(0, Math.round((safeSec / safeTot) * 100)));

    return {
      hasVideo: Boolean(rawUrl),
      hasCustom: resolvedAnim.isCustom,
      customValue: resolvedAnim.isCustom ? rawUrl : '',
      html: '<div class="tv-anim-stage ' + (stagePlaying ? 'is-playing' : 'is-paused') + '" id="tv-anim-stage">' +
        (bgImg ? '<img class="tv-stage-bg" src="' + esc(bgImg) + '" alt="" referrerpolicy="no-referrer" onerror="this.remove()">' : '') +
        (fxImg ? '<img class="tv-stage-fx" src="' + esc(fxImg) + '" alt="" referrerpolicy="no-referrer" onerror="this.remove()">' : '') +
        (charImg ? '<img id="tv-anim-artwork" class="tv-stage-art" src="' + esc(charImg) + '"' + (c.imageURL ? ' data-fallback-url="' + esc(c.imageURL) + '"' : '') + ' alt="' + esc(c.name) + '" referrerpolicy="no-referrer" onerror="window.senzuDossierFallback&&window.senzuDossierFallback(this,\'' + esc(aid) + '\')">' : '') +
        (cutinImg ? '<img id="tv-anim-cutin" class="tv-stage-cutin" src="' + esc(cutinImg) + '" alt="" referrerpolicy="no-referrer" onerror="this.remove()">' : '') +
        '<div class="tv-stage-flash"></div>' +
        '<div class="tv-watermark">SENZU · DOKKAN STAGE</div>' +
        '<div class="tv-stage-header-title">' + esc(getSkillHeaderTitle()) + '</div>' +
        '<div class="tv-stage-scrim">' +
          '<div class="tv-stage-toprow">' +
            '<span class="tv-stage-badge" id="tv-stage-badge">● DOKKAN IN-GAME ANIMATION</span>' +
            '<div class="tv-quick-links">' +
              '<a class="tv-chip-link" href="' + esc(ytSearchLink) + '" target="_blank" rel="noopener noreferrer" title="Watch gameplay video on YouTube">▶ YouTube ↗</a>' +
              (fyiLink ? '<a class="tv-chip-link tv-chip-fyi" href="' + esc(fyiLink) + '" target="_blank" rel="noopener noreferrer" title="View interactive player on DOKKAN.FYI">🌐 FYI ↗</a>' : '') +
            '</div>' +
          '</div>' +
          '<b>' + esc(c.name) + ' — ' + esc(animLabel) + '</b>' +
          '<span>' + esc(excerpt || 'High-fidelity cinematic battle animations synthesized directly from game assets.') + '</span>' +
          '<div class="tv-player-control-bar" id="tv-player-control-bar">' +
            '<button type="button" class="tv-ctrl-btn" id="tv-ctrl-speed" title="Toggle playback speed">' + stageSpeed + 'x</button>' +
            '<button type="button" class="tv-ctrl-btn" id="tv-ctrl-prev" title="Step back">|◄</button>' +
            '<button type="button" class="tv-ctrl-playpause" id="tv-ctrl-playpause" title="' + (stagePlaying ? 'Pause' : 'Play') + '">' + (stagePlaying ? '⏸' : '▶') + '</button>' +
            '<button type="button" class="tv-ctrl-btn" id="tv-ctrl-next" title="Step forward">►|</button>' +
            '<button type="button" class="tv-ctrl-btn" id="tv-ctrl-replay" title="Replay animation">↺</button>' +
            '<div class="tv-time-track" id="tv-time-track" title="Animation timeline">' +
              '<div class="tv-time-bar" id="tv-time-bar" style="width:' + progressPct + '%;"></div>' +
            '</div>' +
            '<span class="tv-time-label" id="tv-time-label">' + timeDisplay + '</span>' +
          '</div>' +
        '</div>' +
      '</div>'
    };
  };

  var screenState = buildScreenMarkup();

  var overlay = document.createElement('div');
  overlay.id = 'tv-preview-overlay';
  overlay.className = 'tv-preview-overlay visible';
  overlay.setAttribute('role', 'dialog');
  overlay.setAttribute('aria-modal', 'true');
  overlay.setAttribute('aria-label', animLabel + ' preview');
  overlay.innerHTML = '<div class="tv-bezel-frame">' +
    '<div class="tv-top-status-bar">' +
      '<span class="tv-status-led"><span></span> CH-01 · ' + esc(getSkillHeaderTitle()) + '</span>' +
      '<div class="tv-view-modes">' +
        (screenState.hasVideo ? '<button type="button" class="tv-mode-btn ' + (currentMode === 'video' ? 'active' : '') + '" id="tv-mode-video">▶ Video</button>' : '') +
        '<button type="button" class="tv-mode-btn ' + (currentMode === 'stage' ? 'active' : '') + '" id="tv-mode-stage">📺 Stage</button>' +
      '</div>' +
    '</div>' +
      '<div class="tv-crt-scanlines"></div>' +
      '<div class="tv-crt-glare"></div>' +
      '<div class="tv-screen-content" id="tv-screen-content">' + screenState.html + '</div>' +
    '</div>' +
    '<div class="tv-clip-drawer" id="tv-clip-drawer" style="display:none;">' +
      '<form class="tv-clip-bar" id="tv-clip-form">' +
        '<input type="url" id="tv-clip-input" class="tv-clip-input" value="' + esc(screenState.customValue) + '" placeholder="Paste YouTube or direct .mp4/.webm clip URL...">' +
        '<button type="submit" class="btn btn-primary tv-clip-apply">Play in TV</button>' +
        '<button type="button" class="btn tv-clip-clear" id="tv-clip-clear"' + (screenState.hasCustom ? '' : ' hidden') + '>Reset</button>' +
      '</form>' +
    '</div>' +
    '<div class="tv-monitor-bottom">' +
      '<div class="tv-dock-left">' +
        '<a class="btn btn-tv-yt" href="' + esc(ytSearchLink) + '" target="_blank" rel="noopener noreferrer" title="Watch full animation showcase on YouTube">▶ YouTube ↗</a>' +
        (fyiLink ? '<a class="btn btn-tv-fyi" href="' + esc(fyiLink) + '" target="_blank" rel="noopener noreferrer" title="Open character animations on DOKKAN.FYI">🌐 FYI ↗</a>' : '') +
        '<button type="button" class="btn btn-tv-toggle-clip" id="tv-toggle-clip-btn" title="Paste or edit custom video clip">' + (screenState.hasCustom ? '★ Custom clip active' : '＋ Set clip URL') + '</button>' +
      '</div>' +
      '<button type="button" class="tv-btn-close" id="tv-close-btn">CLOSE TV</button>' +
    '</div>' +
  '</div>';

  document.body.appendChild(overlay);

  var stopTimer = function () {
    if (stageTimerInterval) {
      clearInterval(stageTimerInterval);
      stageTimerInterval = null;
    }
  };

  var startTimer = function () {
    stopTimer();
    if (!stagePlaying || currentMode !== 'stage') return;
    stageTimerInterval = setInterval(function () {
      stageSeconds += stageSpeed;
      if (stageSeconds > stageTotalSeconds) {
        stageSeconds = 0;
      }
      var padSec = function (n) { return n < 10 ? '0' + n : String(n); };
      var timeEl = document.getElementById('tv-time-label');
      var barEl = document.getElementById('tv-time-bar');
      if (timeEl) timeEl.textContent = '0:' + padSec(stageSeconds) + ' / 0:' + padSec(stageTotalSeconds);
      if (barEl) barEl.style.width = Math.min(100, Math.round((stageSeconds / stageTotalSeconds) * 100)) + '%';
    }, 1000);
  };

  var closeTv = function () {
    stopTimer();
    overlay.remove();
  };
  overlay.addEventListener('click', function (e) {
    if (e.target === overlay) closeTv();
  });
  var closeBtn = document.getElementById('tv-close-btn');
  if (closeBtn) closeBtn.onclick = closeTv;

  var bindStageControls = function () {
    var stage = document.getElementById('tv-anim-stage');
    var playpause = document.getElementById('tv-ctrl-playpause');
    var replay = document.getElementById('tv-ctrl-replay');
    var speed = document.getElementById('tv-ctrl-speed');
    var prev = document.getElementById('tv-ctrl-prev');
    var next = document.getElementById('tv-ctrl-next');

    if (playpause && stage) {
      playpause.onclick = function () {
        stagePlaying = !stagePlaying;
        stage.classList.toggle('is-playing', stagePlaying);
        stage.classList.toggle('is-paused', !stagePlaying);
        playpause.textContent = stagePlaying ? '⏸' : '▶';
        playpause.title = stagePlaying ? 'Pause' : 'Play';
        if (stagePlaying) startTimer();
        else stopTimer();
      };
    }

    if (replay && stage) {
      replay.onclick = function () {
        stageSeconds = 0;
        stagePlaying = true;
        stage.classList.remove('is-playing');
        void stage.offsetWidth;
        stage.classList.add('is-playing');
        stage.classList.remove('is-paused');
        if (playpause) {
          playpause.textContent = '⏸';
          playpause.title = 'Pause';
        }
        var barEl = document.getElementById('tv-time-bar');
        var timeEl = document.getElementById('tv-time-label');
        if (barEl) barEl.style.width = '0%';
        if (timeEl) timeEl.textContent = '0:00 / 0:' + (stageTotalSeconds < 10 ? '0' : '') + stageTotalSeconds;
        startTimer();
      };
    }

    if (speed) {
      speed.onclick = function () {
        if (stageSpeed === 1) stageSpeed = 1.5;
        else if (stageSpeed === 1.5) stageSpeed = 2;
        else stageSpeed = 1;
        speed.textContent = stageSpeed + 'x';
        if (stagePlaying) startTimer();
      };
    }

    if (prev) {
      prev.onclick = function () {
        stageSeconds = Math.max(0, stageSeconds - 3);
        var padSec = function (n) { return n < 10 ? '0' + n : String(n); };
        var timeEl = document.getElementById('tv-time-label');
        var barEl = document.getElementById('tv-time-bar');
        if (timeEl) timeEl.textContent = '0:' + padSec(stageSeconds) + ' / 0:' + padSec(stageTotalSeconds);
        if (barEl) barEl.style.width = Math.min(100, Math.round((stageSeconds / stageTotalSeconds) * 100)) + '%';
      };
    }

    if (next) {
      next.onclick = function () {
        stageSeconds = Math.min(stageTotalSeconds, stageSeconds + 3);
        var padSec = function (n) { return n < 10 ? '0' + n : String(n); };
        var timeEl = document.getElementById('tv-time-label');
        var barEl = document.getElementById('tv-time-bar');
        if (timeEl) timeEl.textContent = '0:' + padSec(stageSeconds) + ' / 0:' + padSec(stageTotalSeconds);
        if (barEl) barEl.style.width = Math.min(100, Math.round((stageSeconds / stageTotalSeconds) * 100)) + '%';
      };
    }

    startTimer();
  };

  var refreshScreen = function () {
    var next = buildScreenMarkup();
    var scr = document.getElementById('tv-screen-content');
    var clr = document.getElementById('tv-clip-clear');
    var clipToggle = document.getElementById('tv-toggle-clip-btn');
    var vidBtn = document.getElementById('tv-mode-video');
    var stgBtn = document.getElementById('tv-mode-stage');
    var fyiBtn = document.getElementById('tv-mode-fyi');

    if (scr) scr.innerHTML = next.html;
    if (clr) clr.hidden = !next.hasCustom;
    if (clipToggle) clipToggle.textContent = next.hasCustom ? '★ Custom clip active' : '＋ Set clip URL';
    if (vidBtn) vidBtn.classList.toggle('active', currentMode === 'video');
    if (stgBtn) stgBtn.classList.toggle('active', currentMode === 'stage');
    if (fyiBtn) fyiBtn.classList.toggle('active', currentMode === 'fyi');

    if (currentMode === 'stage') bindStageControls();
    else stopTimer();
  };

  var modeVideoBtn = document.getElementById('tv-mode-video');
  var modeStageBtn = document.getElementById('tv-mode-stage');
  var modeFyiBtn = document.getElementById('tv-mode-fyi');
  if (modeVideoBtn) {
    modeVideoBtn.onclick = function () {
      currentMode = 'video';
      refreshScreen();
    };
  }
  if (modeStageBtn) {
    modeStageBtn.onclick = function () {
      currentMode = 'stage';
      refreshScreen();
    };
  }
  if (modeFyiBtn) {
    modeFyiBtn.onclick = function () {
      currentMode = 'fyi';
      refreshScreen();
    };
  }

  var toggleClipBtn = document.getElementById('tv-toggle-clip-btn');
  var clipDrawer = document.getElementById('tv-clip-drawer');
  if (toggleClipBtn && clipDrawer) {
    toggleClipBtn.onclick = function () {
      var isOpen = clipDrawer.style.display !== 'none';
      clipDrawer.style.display = isOpen ? 'none' : 'block';
    };
  }

  var clipForm = document.getElementById('tv-clip-form');
  var clipInput = document.getElementById('tv-clip-input');
  var clearBtn = document.getElementById('tv-clip-clear');
  if (clipForm && clipInput) {
    clipForm.onsubmit = function (e) {
      e.preventDefault();
      var val = safeExternalUrl(clipInput.value);
      if (!val) {
        toast('Paste a valid YouTube or direct .mp4/.webm video link.', 'error');
        return;
      }
      if (!youtubeEmbed(val) && !/\.(mp4|webm|mov|ogg)(\?|$)/i.test(val)) {
        toast('Use a YouTube URL or direct .mp4/.webm clip link.', 'error');
        return;
      }
      saveTvClip(c.id, animType, val);
      currentMode = 'video';
      refreshScreen();
      toast('Custom animation clip applied.', 'ok');
    };
  }
  if (clearBtn) {
    clearBtn.onclick = function () {
      saveTvClip(c.id, animType, '');
      if (clipInput) clipInput.value = '';
      currentMode = 'stage';
      refreshScreen();
      toast('Custom clip reset to default.', 'ok');
    };
  }

  if (currentMode === 'stage') {
    bindStageControls();
  }
}

function detectCardChances(c) {
  var text = [c.passive, c.ezaPassive, c.superAttack, c.ezaSuperAttack, c.ultraSuperAttack, c.ezaUltraSuperAttack, c.leaderSkill].join(' . ').toLowerCase();
  var tiers = [
    { name: 'Great chance', pct: '70%' },
    { name: 'High chance', pct: '50%' },
    { name: 'Medium chance', pct: '30%' },
    { name: 'Rare chance', pct: '20%' },
    { name: 'Very rare chance', pct: '5%' }
  ];
  var activeMatches = [];
  tiers.forEach(function (tier) {
    var reg = new RegExp(tier.name.toLowerCase() + '\\s+(?:of\\s+)?([a-z\\s]+)', 'i');
    var m = text.match(reg);
    if (m || text.indexOf(tier.name.toLowerCase()) >= 0) {
      var details = m ? m[1].trim() : 'Active effect';
      if (/evad/i.test(details)) details = 'Dodge';
      else if (/launch|addit/i.test(details)) details = 'Additional';
      else details = details.charAt(0).toUpperCase() + details.slice(1);
      activeMatches.push({
        tier: tier.name,
        pct: tier.pct,
        details: details
      });
    }
  });
  return { tiers: tiers, activeMatches: activeMatches };
}

async function enrichCardFromLocalHelper(c) {
  if (!c || !/^\d{5,8}$/.test(String(c.id || '')) || typeof parsePublicFYICard !== 'function') return;
  if (typeof window === 'undefined' || !window.location || window.location.protocol !== 'file:') return;
  try {
    var q = String(c.name || '').trim();
    if (!q) return;
    var res = await fetch('http://127.0.0.1:43871/api/search?q=' + encodeURIComponent(q), { method: 'GET', mode: 'cors', credentials: 'omit' });
    if (!res.ok) return;
    var data = await res.json();
    var match = (Array.isArray(data.cards) ? data.cards : []).find(function (item) {
      return String(item.id) === String(c.id);
    });
    if (!match || !match.markdown) return;
    var parsed = parsePublicFYICard(c.id, match.markdown, match.imageURL || c.imageURL);
    if (!parsed) return;
    var dirty = false;
    if (Array.isArray(parsed.awakeningPath) && parsed.awakeningPath.length) {
      c.awakeningPath = parsed.awakeningPath;
      c._selectedArtIdx = Math.max(0, parsed.awakeningPath.length - 1);
      dirty = true;
    }
    if (Array.isArray(parsed.transformations) && parsed.transformations.length) {
      c.transformations = parsed.transformations;
      dirty = true;
    }
    if (Array.isArray(parsed.animations) && parsed.animations.length && (!c.animations || !c.animations.length)) {
      c.animations = parsed.animations;
      dirty = true;
    }
    ['leaderSkill', 'ezaLeaderSkill', 'superAttack', 'ezaSuperAttack', 'ultraSuperAttack', 'ezaUltraSuperAttack', 'unitSuperAttack', 'passive', 'ezaPassive', 'introSkill', 'activeSkill', 'ezaActiveSkill', 'standbySkill', 'finishSkill', 'domainSkill', 'revivalSkill'].forEach(function (k) {
      if (!c[k] && parsed[k]) { c[k] = parsed[k]; dirty = true; }
    });
    if ((!c.links || !c.links.length) && Array.isArray(parsed.links) && parsed.links.length) { c.links = parsed.links; dirty = true; }
    if ((!c.categories || !c.categories.length) && Array.isArray(parsed.categories) && parsed.categories.length) { c.categories = parsed.categories; dirty = true; }
    if (dirty && typeof save === 'function') save();
    if (dirty && currentDetails === String(c.id) && $('#detail-content')) renderDetails();
  } catch (_) {}
}

function dossierStageLayersHtml(stageAsset, fallbackUrl, name, isInferred, baseFallbackUrl) {
  var inferredAttr = isInferred ? ' data-inferred-stage="1"' : '';
  var fb = String(fallbackUrl || '').trim();
  var baseFb = String(baseFallbackUrl || '').trim();
  var fbAttr = fb ? ' data-fallback-url="' + esc(fb) + '"' : '';
  var baseFbAttr = (baseFb && baseFb !== fb) ? ' data-base-fallback-url="' + esc(baseFb) + '"' : '';
  var onLoadAttr = ' onload="this.parentElement&&this.parentElement.classList.add(\'has-art\')"';
  var placeholder = '<span class="art-initial" aria-hidden="true"><svg viewBox="0 0 24 24" width="34" height="34" fill="none" stroke="currentColor" stroke-width="1.6" opacity="0.4"><circle cx="12" cy="8" r="4"/><path d="M6 20v-2a6 6 0 0 1 12 0v2"/></svg></span>';
  if (/^\d{6,8}$/.test(String(stageAsset || '')) && typeof cardCharacterArtUrl === 'function') {
    return placeholder +
      '<img id="modal-art-bg" class="dokkan-card-layer layer-bg" src="' + esc(cardBgUrl(stageAsset)) + '" alt="" referrerpolicy="no-referrer" onerror="this.remove()">' +
      '<img id="modal-art-fx" class="dokkan-card-layer layer-fx" src="' + esc(cardEffectUrl(stageAsset)) + '" alt="" referrerpolicy="no-referrer" onerror="this.remove()">' +
      '<img id="modal-art-img" class="dokkan-card-layer layer-char" src="' + esc(cardCharacterArtUrl(stageAsset)) + '" alt="' + esc(name) + '"' + inferredAttr + fbAttr + baseFbAttr + onLoadAttr + ' referrerpolicy="no-referrer" onerror="window.senzuDossierFallback?window.senzuDossierFallback(this,\'' + esc(stageAsset) + '\'):this.remove()">';
  }
  var initialSrc = fb || baseFb;
  if (!initialSrc) return placeholder;
  var isFullLayer = /_character\.(?:png|avif|webp)|_cutin\.(?:png|avif|webp)/i.test(initialSrc);
  return placeholder +
    '<img id="modal-art-img" class="dokkan-card-layer layer-char' + (isFullLayer ? '' : ' is-thumb-fallback') + '" src="' + esc(initialSrc) + '" alt="' + esc(name) + '"' + fbAttr + baseFbAttr + onLoadAttr + ' referrerpolicy="no-referrer" onerror="window.senzuDossierFallback?window.senzuDossierFallback(this,\'' + esc(stageAsset || '') + '\'):this.remove()">';
}

function formatKitHtml(raw, isPassive) {
  if (!raw) return '';
  var str = String(raw).replace(/\r\n/g, '\n');
  var lines = str.split('\n');
  var html = '';
  var inList = false;
  var hasOnce = false;
  var hasForever = false;
  var hasBoost = false;
  var hasDebuff = false;

  var assetSrc = function (p) {
    return typeof resolveLocalAsset === 'function' ? resolveLocalAsset(p) : p;
  };
  var renderSymbols = function (text) {
    return text
      .replace(/\[(?:Once|once)\]|!\[once\]\([^)]*\)|\[!1\]|\[!\s*1\]/g, function () {
        hasOnce = true;
        return '<span class="dokkan-pill-badge dokkan-pill-once" title="Only once / 1 time only"><img src="' + esc(assetSrc('assets/dokkan-icons/badge-once.png')) + '" alt="! 1"></span>';
      })
      .replace(/\[(?:Permanent|forever)\]|!\[forever\]\([^)]*\)|\[clock\s*∞\]|\[∞\]/g, function () {
        hasForever = true;
        return '<span class="dokkan-pill-badge dokkan-pill-forever" title="Permanent / active for the rest of battle"><img src="' + esc(assetSrc('assets/dokkan-icons/badge-forever.png')) + '" alt="clock ∞"></span>';
      })
      .replace(/[\u2191↑]|!\[up_[a-z]+\]\([^)]*\)/g, function () {
        hasBoost = true;
        return '<span class="dokkan-stat-arrow up" title="Stat boost"><img src="' + esc(assetSrc('assets/dokkan-icons/arrow-up-green.png')) + '" alt="↑"></span>';
      })
      .replace(/[\u2193↓]|!\[down_[a-z]+\]\([^)]*\)/g, function () {
        hasDebuff = true;
        return '<span class="dokkan-stat-arrow down" title="Debuff"><img src="' + esc(assetSrc('assets/dokkan-icons/arrow-down-yellow.png')) + '" alt="↓"></span>';
      });
  };

  var nonBlankLines = lines.map(function (l) { return l.trim(); }).filter(Boolean);
  var isFirstLineTitle = nonBlankLines.length > 1 &&
    !/^[-*•]\s+/.test(nonBlankLines[0]) &&
    !/^When\b|^Per\b|^Activates?\b|^\*Basic\b|^Basic\b|:$/i.test(nonBlankLines[0]) &&
    nonBlankLines[0].length < 60 &&
    nonBlankLines[0].indexOf('.') < 0;

  lines.forEach(function (line, idx) {
    var trimmed = line.trim();
    if (!trimmed) return;
    var isBullet = /^[-*•]\s+/.test(trimmed);
    if (isBullet) {
      if (!inList) {
        html += '<ul class="kit-bullets-list">';
        inList = true;
      }
      var bulletBody = trimmed.replace(/^[-*•]\s+/, '');
      html += '<li class="kit-bullet-item"><span class="kit-bullet-dot">◆</span><span class="kit-bullet-text">' + renderSymbols(esc(bulletBody)) + '</span></li>';
    } else {
      if (inList) {
        html += '</ul>';
        inList = false;
      }
      var cleanHdr = trimmed.replace(/^\*+|\*+$/g, '').trim();
      var isSubhead = (!isFirstLineTitle || idx > 0)
        ? (/^When\b|^Per\b|^Activates?\b|^\*Basic\b|^Basic\b|:$/i.test(cleanHdr) || (trimmed.charAt(0) === '*' && trimmed.charAt(trimmed.length - 1) === '*'))
        : false;

      if (idx === 0 && isFirstLineTitle) {
        html += '<div class="kit-named-title">' + renderSymbols(esc(cleanHdr)) + '</div>';
      } else if (isSubhead) {
        html += '<div class="kit-condition-subhead">' + renderSymbols(esc(cleanHdr)) + '</div>';
      } else {
        html += '<p class="kit-desc-p">' + renderSymbols(esc(cleanHdr)) + '</p>';
      }
    }
  });
  if (inList) html += '</ul>';

  var legendHtml = '';
  if (isPassive && (hasOnce || hasForever || hasBoost || hasDebuff)) {
    legendHtml = '<div class="kit-pill-legend">' +
      '<span class="legend-title">BATTLE BADGES:</span>' +
      (hasOnce ? '<span class="legend-chip" title="Activates only once per battle"><img src="' + esc(assetSrc('assets/dokkan-icons/badge-once.png')) + '" alt="! 1"> <b>Once only</b></span>' : '') +
      (hasForever ? '<span class="legend-chip" title="Active for the rest of battle with no turn limit"><img src="' + esc(assetSrc('assets/dokkan-icons/badge-forever.png')) + '" alt="clock ∞"> <b>Permanent</b></span>' : '') +
      (hasBoost ? '<span class="legend-chip" title="Stat boost"><img src="' + esc(assetSrc('assets/dokkan-icons/arrow-up-green.png')) + '" alt="↑"> <b>Boost</b></span>' : '') +
      (hasDebuff ? '<span class="legend-chip" title="Stat debuff"><img src="' + esc(assetSrc('assets/dokkan-icons/arrow-down-yellow.png')) + '" alt="↓"> <b>Debuff</b></span>' : '') +
    '</div>';
  }

  return legendHtml + (html || ('<p class="kit-desc-p">' + renderSymbols(esc(raw)) + '</p>'));
}

async function fetchStageKitForCard(c, stage) {
  if (!c || !stage || !stage.id) return;
  var stageId = String(stage.id);
  if (!/^\d{5,8}$/.test(stageId) || stageId === String(c.id)) return;
  c._fetchingStageIds = c._fetchingStageIds || {};
  c._failedStageIds = c._failedStageIds || {};
  if (c._fetchingStageIds[stageId]) return;
  c._fetchingStageIds[stageId] = true;
  delete c._failedStageIds[stageId];

  var mdText = '';
  try {
    var urls = [];
    if (typeof window !== 'undefined' && window.location && /^https?:$/i.test(window.location.protocol)) {
      urls.push('/api/fyi-md/' + encodeURIComponent(stageId));
    }
    urls.push('https://dokkan.fyi/characters/' + encodeURIComponent(stageId) + '.md');

    for (var i = 0; i < urls.length; i++) {
      try {
        var res = await fetch(urls[i], {
          method: 'GET',
          headers: { 'Accept': 'text/markdown, text/plain, */*' },
          signal: typeof AbortSignal !== 'undefined' && AbortSignal.timeout ? AbortSignal.timeout(12000) : undefined
        });
        if (res && res.ok) {
          var txt = await res.text();
          if (txt && /^#\s*\[/m.test(txt)) {
            mdText = txt;
            break;
          }
        }
      } catch (_) {}
    }

    if (mdText && typeof parsePublicFYICard === 'function') {
      var parsed = typed(parsePublicFYICard(stageId, mdText, stage.imageURL || c.imageURL));
      c.stageKits = c.stageKits || {};
      c.stageKits[stageId] = parsed;
      if (typeof save === 'function') save();
    } else {
      c._failedStageIds[stageId] = true;
    }
  } catch (_) {
    c._failedStageIds[stageId] = true;
  } finally {
    if (c._fetchingStageIds) delete c._fetchingStageIds[stageId];
    if (currentDetails === String(c.id) && $('#detail-content')) {
      renderDetails({ preserveScroll: true });
    }
  }
}

function flipToDetailTab(nextTab) {
  if (!nextTab || nextTab === detailTab) return;
  removeCompatPopover();
  var modal = $('.modal');
  var reduceMotion = typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var order = ['overview', 'kit', 'progress', 'categories'];
  var oldIdx = order.indexOf(detailTab);
  var newIdx = order.indexOf(nextTab);
  var isReverse = newIdx >= 0 && oldIdx >= 0 && newIdx < oldIdx;

  if (!modal || reduceMotion) {
    detailTab = nextTab;
    renderDetails();
    return;
  }

  if (modalFlipTimer) { clearTimeout(modalFlipTimer); modalFlipTimer = null; }
  modal.classList.remove('is-flipping-in', 'is-flipping-out', 'flip-reverse');
  void modal.offsetWidth;
  if (isReverse) modal.classList.add('flip-reverse');
  modal.classList.add('is-flipping-out');

  modalFlipTimer = setTimeout(function () {
    detailTab = nextTab;
    renderDetails();
    var m = $('.modal');
    if (m) {
      m.scrollTop = 0;
      m.classList.remove('is-flipping-out');
      if (isReverse) m.classList.add('flip-reverse');
      else m.classList.remove('flip-reverse');
      m.classList.add('is-flipping-in');
      modalFlipTimer = setTimeout(function () {
        var m2 = $('.modal');
        if (m2) m2.classList.remove('is-flipping-in', 'flip-reverse');
        modalFlipTimer = null;
      }, 210);
    } else {
      modalFlipTimer = null;
    }
  }, 150);
}

function openDetails(id) {
  var c = cardFromState(id);
  if (!c) return;
  currentDetails = String(c.id);
  detailTab = 'overview';
  var stages = typeof getCardAwakeningArts === 'function' ? getCardAwakeningArts(c) : [];
  if (stages.length) {
    var finIdx = stages.findIndex(function (st) { return Boolean(st.isFinalStage); });
    c._selectedArtIdx = finIdx >= 0 ? finIdx : Math.max(0, stages.length - 1);
  }
  if (!c._selectedEzaTier) {
    c._selectedEzaTier = c.ezaStage === 'SEZA' || c.seza
      ? 'SEZA'
      : ((c.ezaStage === 'EZA' || c.hasEza) ? 'EZA' : 'base');
  }
  showModal(c.name, 'CHARACTER DOSSIER / ' + esc(c.rarity || 'UR') + ' ' + esc(c.type || ''), '<div id="detail-content" class="polished-modal-wrap"></div>', true);
  renderDetails();
  if (/^\d{5,8}$/.test(String(c.id || '')) && (!Array.isArray(c.awakeningPath) || !c.awakeningPath.length) && !c._mdFetched) {
    c._mdFetched = true;
    enrichCardFromLocalHelper(c);
  }
}

function renderStageAndTierBar(awakeningStages, selectedIdx, ezaTiers, activeTier, isCompact, cardObj) {
  var stageButtonsHtml = awakeningStages.map(function (st, idx) {
    var isSel = idx === selectedIdx;
    var stageLabel = st.stage || (st.isTransformation ? st.label : st.rarity) || 'UR';
    return '<button type="button" class="stage-pill-btn ' + (isSel ? 'active' : '') + '" data-art-idx="' + idx + '" title="Switch to ' + esc(st.label || stageLabel) + '">' + esc(stageLabel) + '</button>';
  }).join('');

  var tierButtonsHtml = '';
  if (ezaTiers.length > 1) {
    tierButtonsHtml = '<div class="tier-switch-block">' +
      '<span class="strip-kicker">KIT TIER</span>' +
      '<div class="strip-pill-group eza-tier-group">' +
        ezaTiers.map(function (t) {
          var isSel = t.key === activeTier;
          var cls = 'eza-tier-btn' + (isSel ? ' active' : '') + (t.key === 'SEZA' ? ' is-seza' : (t.key === 'EZA' ? ' is-eza' : ''));
          return '<button type="button" class="' + cls + '" data-eza-tier="' + esc(t.key) + '" aria-pressed="' + (isSel ? 'true' : 'false') + '">' + esc(t.label) + '</button>';
        }).join('') +
      '</div>' +
    '</div>';
  } else {
    tierButtonsHtml = '<div class="tier-switch-block">' +
      '<span class="strip-kicker">KIT TIER</span>' +
      '<span class="tier-base-only">Base only</span>' +
    '</div>';
  }

  var altArtHtml = (cardObj && cardObj.altArt && cardObj.altArt.id)
    ? '<div class="alt-art-switch-block">' +
        '<span class="strip-kicker">ALTERNATE ART</span>' +
        '<button type="button" class="alt-art-toggle-btn' + (cardObj.useAltArt ? ' active' : '') + '" data-toggle-alt-art aria-pressed="' + (cardObj.useAltArt ? 'true' : 'false') + '" title="Toggle between Standard and Alternate Card Art (ID ' + esc(cardObj.altArt.id) + ')">' +
          (cardObj.useAltArt ? '★ Alt Art: ON' : 'Alt Art: OFF') +
        '</button>' +
      '</div>'
    : '';

  return '<div class="card-awakening-strip' + (isCompact ? ' is-kit-toolbar' : '') + '">' +
    '<div class="stage-switch-block">' +
      '<span class="strip-kicker">RARITY STAGE</span>' +
      '<div class="strip-pill-group">' + stageButtonsHtml + '</div>' +
    '</div>' +
    tierButtonsHtml +
    altArtHtml +
  '</div>';
}

function renderCompatPopover(c, anchorBtn, kind, value) {
  removeCompatPopover();
  var modal = $('.modal');
  if (!c || !anchorBtn || !kind || !value) return;
  var matches = typeof findCompatibleBoxUnits === 'function'
    ? findCompatibleBoxUnits(c, kind, value, state.box)
    : [];

  var pop = document.createElement('div');
  pop.id = 'dossier-compat-popover';
  pop.className = 'dossier-compat-popover';
  pop.setAttribute('role', 'dialog');
  pop.setAttribute('aria-label', 'Compatible box units');

  var kindLabel = kind === 'link' ? 'LINK PARTNER' : 'CATEGORY ALLY';
  var bodyHtml = matches.length
    ? '<div class="compat-unit-list">' + matches.slice(0, 12).map(function (m) {
        var u = m.unit;
        var ratio = m.sharedCount + '/' + m.totalSourceLinks + ' Links';
        var linkNames = m.sharedLinks.slice(0, 3).join(', ') + (m.sharedLinks.length > 3 ? ' +' + (m.sharedLinks.length - 3) : '');
        return '<button type="button" class="compat-unit-row" data-jump-card="' + esc(u.id) + '">' +
          art(u, 'picker-thumb') +
          '<span class="compat-unit-copy">' +
            '<b>' + esc(u.name) + '</b>' +
            '<small>' + esc(u.rarity || 'UR') + ' ' + esc(u.type || '') + (linkNames ? ' · ' + esc(linkNames) : '') + '</small>' +
          '</span>' +
          '<span class="compat-link-ratio tabular ' + (m.sharedCount >= 4 ? 'is-high' : (m.sharedCount >= 2 ? 'is-mid' : '')) + '">' + esc(ratio) + '</span>' +
        '</button>';
      }).join('') + (matches.length > 12 ? '<div class="compat-more-note">+' + (matches.length - 12) + ' more in your box</div>' : '') + '</div>'
    : '<div class="compat-empty">No other units in your box share <b>' + esc(value) + '</b> yet.</div>';

  pop.innerHTML = '<div class="compat-pop-head">' +
    '<div><span class="compat-kicker">' + kindLabel + '</span><b>' + esc(value) + '</b></div>' +
    '<span class="compat-count tabular">' + matches.length + ' in box</span>' +
  '</div>' + bodyHtml;

  document.body.appendChild(pop);

  var rect = anchorBtn.getBoundingClientRect();
  var popRect = pop.getBoundingClientRect();
  var vw = window.innerWidth || 1280;
  var vh = window.innerHeight || 800;
  var left = Math.min(Math.max(12, rect.left), Math.max(12, vw - popRect.width - 12));
  var top = rect.bottom + 8;
  if (top + popRect.height > vh - 12) {
    top = Math.max(12, rect.top - popRect.height - 8);
  }
  pop.style.left = Math.round(left) + 'px';
  pop.style.top = Math.round(top) + 'px';

  var closeTimer = null;
  var keepOpen = function () {
    if (closeTimer) { clearTimeout(closeTimer); closeTimer = null; }
  };
  var scheduleClose = function () {
    if (closeTimer) clearTimeout(closeTimer);
    closeTimer = setTimeout(removeCompatPopover, 180);
  };
  pop.addEventListener('mouseenter', keepOpen);
  pop.addEventListener('mouseleave', scheduleClose);
  pop._scheduleClose = scheduleClose;
  pop._keepOpen = keepOpen;

  $$('[data-jump-card]', pop).forEach(function (row) {
    row.onclick = function (e) {
      e.stopPropagation();
      var targetId = row.dataset.jumpCard;
      removeCompatPopover();
      if (targetId) openDetails(targetId);
    };
  });
  if (modal && !modal._compatScrollBound) {
    modal._compatScrollBound = true;
    modal.addEventListener('scroll', removeCompatPopover, { passive: true });
  }
}

function renderDetails(opts) {
  var c = cardFromState(currentDetails);
  if (!c) return;
  detailTab = detailTab || 'overview';
  var content = $('#detail-content');
  if (!content) return;
  var modalEl = $('.modal');
  var prevScroll = (opts && opts.preserveScroll && modalEl) ? modalEl.scrollTop : 0;

  var awakeningStages = typeof getCardAwakeningArts === 'function' ? getCardAwakeningArts(c) : [
    { rarity: c.rarity || 'UR', id: c.id, imageURL: c.imageURL || '', isFinalStage: true }
  ];
  if (c._selectedArtIdx == null || c._selectedArtIdx < 0 || c._selectedArtIdx >= awakeningStages.length) {
    var finIdx = awakeningStages.findIndex(function (st) { return Boolean(st.isFinalStage); });
    c._selectedArtIdx = finIdx >= 0 ? finIdx : Math.max(0, awakeningStages.length - 1);
  }
  var activeStage = awakeningStages[c._selectedArtIdx] || awakeningStages[0];
  var ezaTiers = typeof getAvailableEzaTiers === 'function'
    ? getAvailableEzaTiers(c, activeStage)
    : [{ key: 'base', label: 'Base' }];
  var activeTier = c._selectedEzaTier || (c.ezaStage === 'SEZA' || c.seza ? 'SEZA' : ((c.ezaStage === 'EZA' || c.hasEza) ? 'EZA' : 'base'));
  if (!ezaTiers.some(function (t) { return t.key === activeTier; })) {
    activeTier = 'base';
    c._selectedEzaTier = 'base';
  }

  var stageKit = typeof resolveStageKit === 'function'
    ? resolveStageKit(c, activeStage, activeTier)
    : c;

  if (stageKit && stageKit._needsFetch && !stageKit._fetching && !stageKit._failed) {
    fetchStageKitForCard(c, activeStage);
  }

  var stageSrc = typeof getStageSourceRecord === 'function' ? getStageSourceRecord(c, activeStage.id) : c;
  var isMainStage = String(activeStage.id || '') === String(c.id || '');
  var effectiveCard = stageKit._needsFetch
    ? c
    : {
        id: activeStage.id || c.id,
        name: (stageSrc && stageSrc.name) || activeStage.name || c.name,
        title: (stageSrc && stageSrc.title) || activeStage.title || c.title,
        rarity: activeStage.rarity || c.rarity,
        type: (stageSrc && stageSrc.type) || c.type,
        unitClass: (stageSrc && stageSrc.unitClass) || c.unitClass,
        leaderSkill: stageKit.leaderSkill || '',
        superAttack: stageKit.superAttack || '',
        ultraSuperAttack: stageKit.ultraSuperAttack || '',
        unitSuperAttack: stageKit.unitSuperAttack || '',
        passive: stageKit.passive || '',
        introSkill: stageKit.introSkill || '',
        activeSkill: stageKit.activeSkill || '',
        activeSkillCondition: stageKit.activeSkillCondition || '',
        standbySkill: stageKit.standbySkill || '',
        standbyCondition: stageKit.standbyCondition || '',
        finishSkill: stageKit.finishSkill || '',
        domainSkill: stageKit.domainSkill || '',
        revivalSkill: stageKit.revivalSkill || '',
        hasKoScreen: Boolean(stageKit.hasKoScreen),
        transformationCondition: (stageSrc && stageSrc.transformationCondition) || '',
        hasTarget: Boolean(stageSrc && stageSrc.hasTarget),
        hasGuard: Boolean(stageSrc && stageSrc.hasGuard),
        hasDamageReduction: Boolean(stageSrc && stageSrc.hasDamageReduction),
        hasNullify: Boolean(stageSrc && stageSrc.hasNullify),
        hasScouter: Boolean(stageSrc && stageSrc.hasScouter),
        hasActionBreak: Boolean(stageSrc && stageSrc.hasActionBreak),
        hasSurviveKo: Boolean(stageSrc && stageSrc.hasSurviveKo),
        stacksAtk: Boolean(stageSrc && stageSrc.stacksAtk),
        stacksDef: Boolean(stageSrc && stageSrc.stacksDef),
        isOrbChanger: Boolean(stageSrc && stageSrc.isOrbChanger),
        hasStun: Boolean(stageSrc && stageSrc.hasStun),
        hasSeal: Boolean(stageSrc && stageSrc.hasSeal),
        stats: (stageSrc && stageSrc.stats) || c.stats,
        imageURL: activeStage.imageURL || c.imageURL
      };

  if ((!c.altArt || !c.altArt.id) && typeof altArtSignature === 'function' && typeof mergeAltArtPair === 'function') {
    var sig = altArtSignature(c);
    var altCandidate = sig && (state.catalog || []).concat(state.box || []).find(function (cand) {
      return cand && String(cand.id) !== String(c.id) && altArtSignature(cand) === sig;
    });
    if (altCandidate) {
      c.altArt = {
        id: String(altCandidate.id),
        assetId: typeof cardAssetId === 'function' ? cardAssetId(altCandidate.id) : String(altCandidate.id),
        imageURL: typeof cardCharacterArtUrl === 'function' ? (cardCharacterArtUrl(altCandidate.id) || altCandidate.imageURL) : altCandidate.imageURL,
        thumbURL: typeof cardThumbUrl === 'function' ? (cardThumbUrl(altCandidate.id) || altCandidate.imageURL) : altCandidate.imageURL,
        transformations: Array.isArray(altCandidate.transformations) ? altCandidate.transformations : []
      };
    }
  }

  var visualRefArt = (typeof visualRefs !== 'undefined' && visualRefs)
    ? ((visualRefs[String(activeStage.id || '')] && visualRefs[String(activeStage.id || '')].image) || (visualRefs[String(c.id || '')] && visualRefs[String(c.id || '')].image) || '')
    : '';
  var currentArt = activeStage.imageURL || c.imageURL || c.fallbackThumb || visualRefArt || '';
  var baseCardFallback = c.imageURL || c.fallbackThumb || visualRefArt || '';
  var stageAsset = activeStage.assetId || (typeof cardAssetId === 'function' ? cardAssetId(activeStage.id || c.id) : '');
  var altActiveOnStage = false;
  if (c.useAltArt && c.altArt && c.altArt.id) {
    if (isMainStage || activeStage.isFinalStage) {
      stageAsset = c.altArt.assetId || (typeof cardAssetId === 'function' ? cardAssetId(c.altArt.id) : c.altArt.id);
      currentArt = c.altArt.imageURL || c.altArt.thumbURL || currentArt;
      altActiveOnStage = true;
    } else if (activeStage.isTransformation && Array.isArray(c.altArt.transformations) && c.altArt.transformations.length) {
      var trList = Array.isArray(c.transformations) ? c.transformations : [];
      var trIdx = trList.findIndex(function (t) { return String(t.id) === String(activeStage.id); });
      var altTr = trIdx >= 0 ? c.altArt.transformations[trIdx] : c.altArt.transformations[0];
      if (altTr && altTr.id) {
        stageAsset = typeof cardAssetId === 'function' ? cardAssetId(altTr.id) : String(altTr.id);
        currentArt = altTr.imageURL || currentArt;
        altActiveOnStage = true;
      }
    }
  }
  var displayMaxLv = isMainStage ? maxLevel(c) : (Number((stageSrc && stageSrc.maxLevel) || (activeStage.rarity === 'SSR' ? 100 : (activeStage.rarity === 'UR' ? 120 : maxLevel(c)))));
  var displayMaxSA = isMainStage ? maxSA(c) : (Number((stageSrc && stageSrc.maxSALevel) || (activeStage.rarity === 'LR' ? 20 : 10)));
  var displayTitle = (stageSrc && stageSrc.title) || activeStage.title || c.title || 'Character Card';
  var displayName = (stageSrc && stageSrc.name) || activeStage.name || c.name;

  var tvBtn = function (type, label) {
    return '<button type="button" class="tv-preview-btn" data-tv-type="' + esc(type) + '" data-tv-label="' + esc(label) + '" title="Preview ' + esc(label) + ' animation">' +
      '<svg viewBox="0 0 24 24" width="13" height="13" fill="currentColor" aria-hidden="true"><path d="M21 3H3c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h5v2h8v-2h5c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm0 14H3V5h18v12zm-11-2l6-4-6-4v8z"/></svg>' +
      '<span>PREVIEW</span>' +
    '</button>';
  };

  var kitBlocks = [];
  if (stageKit && stageKit._needsFetch) {
    if (stageKit._failed) {
      kitBlocks.push(
        '<div class="kit-block kit-stage-notice">' +
          '<h3>' + esc(activeStage.rarity || 'STAGE') + ' KIT UNAVAILABLE</h3>' +
          '<p>Could not load the individual ' + esc(activeStage.rarity || '') + ' Markdown record (ID ' + esc(stageKit._stageId) + ') from DOKKAN.FYI right now.</p>' +
          '<div style="margin-top:10px"><button type="button" class="btn btn-quiet" data-retry-stage="' + esc(stageKit._stageId) + '">↻ Retry fetch</button></div>' +
        '</div>'
      );
    } else {
      kitBlocks.push(
        '<div class="kit-block kit-stage-notice is-loading">' +
          '<h3>LOADING ' + esc(activeStage.rarity || 'STAGE') + ' KIT</h3>' +
          '<p>Fetching unique Leader Skill, Super Attack, and Passive for ' + esc(activeStage.rarity || 'stage') + ' (ID ' + esc(stageKit._stageId) + ') from DOKKAN.FYI…</p>' +
        '</div>'
      );
    }
  } else {
    if (stageKit.leaderSkill) {
      kitBlocks.push('<div class="kit-block"><h3>LEADER SKILL' + (activeTier !== 'base' ? ' <span class="kit-tier-tag">' + esc(activeTier) + '</span>' : '') + '</h3><div class="kit-block-body">' + formatKitHtml(stageKit.leaderSkill) + '</div></div>');
    }
    if (stageKit.superAttack) {
      kitBlocks.push('<div class="kit-block"><h3>SUPER ATTACK ' + tvBtn('super', 'Super Attack') + '</h3><div class="kit-block-body">' + formatKitHtml(stageKit.superAttack) + '</div></div>');
    }
    if (stageKit.ultraSuperAttack) {
      kitBlocks.push('<div class="kit-block"><h3>ULTRA SUPER ATTACK ' + tvBtn('ultra', 'Ultra Super Attack') + '</h3><div class="kit-block-body">' + formatKitHtml(stageKit.ultraSuperAttack) + '</div></div>');
    }
    if (stageKit.unitSuperAttack) {
      kitBlocks.push('<div class="kit-block"><h3>UNIT SUPER ATTACK ' + tvBtn('unit', 'Unit Super Attack') + '</h3><div class="kit-block-body">' + formatKitHtml(stageKit.unitSuperAttack) + '</div></div>');
    }
    if (stageKit.passive) {
      kitBlocks.push('<div class="kit-block"><h3>PASSIVE SKILL' + (activeTier !== 'base' ? ' <span class="kit-tier-tag">' + esc(activeTier) + '</span>' : '') + '</h3><div class="kit-block-body">' + formatKitHtml(stageKit.passive, true) + '</div></div>');
    }
    if (stageKit.introSkill) {
      kitBlocks.push('<div class="kit-block"><h3>ENTRANCE ANIMATION ' + tvBtn('intro', 'Entrance Animation') + '</h3><div class="kit-block-body">' + formatKitHtml(stageKit.introSkill) + '</div></div>');
    }
    if (stageKit.activeSkill) {
      kitBlocks.push('<div class="kit-block"><h3>ACTIVE SKILL ' + tvBtn('active', 'Active Skill') + '</h3><div class="kit-block-body">' + formatKitHtml(stageKit.activeSkill) + '</div>' + (stageKit.activeSkillCondition ? '<small class="card-back-cond">Condition: ' + esc(stageKit.activeSkillCondition) + '</small>' : '') + '</div>');
    }
    if (stageKit.standbySkill) {
      kitBlocks.push('<div class="kit-block"><h3>STANDBY SKILL ' + tvBtn('standby', 'Standby Skill') + '</h3><div class="kit-block-body">' + formatKitHtml(stageKit.standbySkill) + '</div>' + (stageKit.standbyCondition ? '<small class="card-back-cond">Condition: ' + esc(stageKit.standbyCondition) + '</small>' : '') + '</div>');
    }
    if (stageKit.finishSkill) {
      kitBlocks.push('<div class="kit-block"><h3>FINISH EFFECT ' + tvBtn('finish', 'Finish Attack') + '</h3><div class="kit-block-body">' + formatKitHtml(stageKit.finishSkill) + '</div></div>');
    }
    if (stageKit.domainSkill) {
      kitBlocks.push('<div class="kit-block"><h3>DOMAIN ' + tvBtn('domain', 'Domain Expansion') + '</h3><div class="kit-block-body">' + formatKitHtml(stageKit.domainSkill) + '</div></div>');
    }
    if (stageKit.revivalSkill) {
      kitBlocks.push('<div class="kit-block"><h3>REVIVAL ' + tvBtn('revival', 'Revival Counter') + '</h3><div class="kit-block-body">' + formatKitHtml(stageKit.revivalSkill) + '</div></div>');
    }
    if (stageKit.hasKoScreen) {
      kitBlocks.push('<div class="kit-block"><h3>K.O. SCREEN ' + tvBtn('ko', 'K.O. Screen') + '</h3><p>Triggers exclusive victory cinematic frame when landing the finishing blow.</p></div>');
    }
  }

  var animTags = (!stageKit._needsFetch && typeof getCardAnimationTags === 'function') ? getCardAnimationTags(effectiveCard) : [];
  var animTagsHtml = animTags.length
    ? '<div class="card-back-tags">' + animTags.map(function (t) {
        var iconUrl = typeof dokkanStatusIconUrl === 'function' ? dokkanStatusIconUrl(t) : '';
        return '<span class="' + (iconUrl ? 'has-status-ico' : '') + '">' +
          (iconUrl ? '<img class="status-ico-inline" src="' + esc(iconUrl) + '" alt="">' : '') +
          esc(t) + '</span>';
      }).join('') + '</div>'
    : '';

  var matchIconForDetail = function (details) {
    if (typeof dokkanStatusIconUrl !== 'function') return '';
    var d = String(details || '').toLowerCase();
    if (/dodge|evad/.test(d)) return dokkanStatusIconUrl('EVASION');
    if (/crit/.test(d)) return dokkanStatusIconUrl('CRITICAL');
    if (/addit|launch/.test(d)) return dokkanStatusIconUrl('ADDITIONAL');
    if (/stun/.test(d)) return dokkanStatusIconUrl('STUN');
    if (/seal/.test(d)) return dokkanStatusIconUrl('SEAL');
    if (/effective/.test(d)) return dokkanStatusIconUrl('EFFECTIVE');
    if (/counter/.test(d)) return dokkanStatusIconUrl('COUNTER');
    if (/guard/.test(d)) return dokkanStatusIconUrl('GUARD');
    if (/recover/.test(d)) return dokkanStatusIconUrl('RECOVERY');
    return '';
  };

  var chances = detectCardChances(effectiveCard);
  var chanceRowsHtml = chances.tiers.map(function (t) {
    var match = chances.activeMatches.find(function (m) { return m.tier === t.name; });
    var isActive = Boolean(match);
    return '<div class="chance-tier-row ' + (isActive ? 'active-tier' : '') + '">' +
      '<span class="chance-tier-label">' + esc(t.name) + '</span>' +
      '<span class="chance-tier-rate">' + esc(t.pct) + '</span>' +
      '<span class="chance-tier-state">' + (isActive ? '★ ' + esc(match.details) : '—') + '</span>' +
    '</div>';
  }).join('');

  var detectedSummaryHtml = chances.activeMatches.length
    ? '<div class="cheat-summary-pillbox"><b>★ Detected on ' + esc(activeStage.rarity || c.rarity) + (activeTier !== 'base' ? ' (' + esc(activeTier) + ')' : '') + ':</b> ' + chances.activeMatches.map(function (m) {
        var mIco = matchIconForDetail(m.details);
        return '<span class="summary-chip">' +
          (mIco ? '<img class="status-ico-inline" src="' + esc(mIco) + '" alt="">' : '') +
          esc(m.tier) + ' (' + esc(m.pct) + ' ' + esc(m.details) + ')</span>';
      }).join(' ') + '</div>'
    : '<div class="cheat-summary-pillbox subtle">No percentage passive text on this stage. Evasion/Crit/Additional roll chances rely on Hidden Potential.</div>';

  var statusIcons = (!stageKit._needsFetch && typeof getCardStatusIcons === 'function') ? getCardStatusIcons(effectiveCard) : [];
  var statusWindowHtml = '<div class="cheat-window status-cheat-window">' +
    '<div class="cheat-window-header"><span class="window-title">BATTLE STATUS ICONS</span><span class="window-tag">' + statusIcons.length + ' ACTIVE</span></div>' +
    '<div class="cheat-window-body">' +
      (statusIcons.length
        ? '<div class="dokkan-status-strip">' + statusIcons.map(function (st) {
            return '<span class="dokkan-status-badge" title="' + esc(st.label) + '"><img src="' + esc(st.icon) + '" alt="' + esc(st.label) + '"><span>' + esc(st.label) + '</span></span>';
          }).join('') + '</div>'
        : '<p class="window-desc">No special passive battle status icons detected on this stage.</p>') +
    '</div>' +
  '</div>';

  var tabsNav = '<div class="detail-tabs modal-detail-tabs" role="tablist">' +
    '<button type="button" role="tab" aria-selected="' + (detailTab === 'overview') + '" class="' + (detailTab === 'overview' ? 'active' : '') + '" data-detail-tab="overview">Overview &amp; Cheat Sheet</button>' +
    '<button type="button" role="tab" aria-selected="' + (detailTab === 'kit') + '" class="' + (detailTab === 'kit' ? 'active' : '') + '" data-detail-tab="kit">Full Kit &amp; Animations</button>' +
    '<button type="button" role="tab" aria-selected="' + (detailTab === 'progress') + '" class="' + (detailTab === 'progress' ? 'active' : '') + '" data-detail-tab="progress">My Progress</button>' +
    '<button type="button" role="tab" aria-selected="' + (detailTab === 'categories') + '" class="' + (detailTab === 'categories' ? 'active' : '') + '" data-detail-tab="categories">Links &amp; Categories</button>' +
  '</div>';

  var overviewSwitcher = renderStageAndTierBar(awakeningStages, c._selectedArtIdx, ezaTiers, activeTier, false, c);
  var kitSwitcher = renderStageAndTierBar(awakeningStages, c._selectedArtIdx, ezaTiers, activeTier, true, c);

  var activeCrestText = (activeStage.rarity || c.rarity || 'UR') + (activeTier !== 'base' ? ' · ' + activeTier : '') + (altActiveOnStage ? ' · ALT' : '');

  var overviewPanel = '<div class="detail-tab-content ' + (detailTab === 'overview' ? 'active' : '') + '" data-detail-panel="overview">' +
    '<div class="inspector-grid-2col">' +
      '<div class="inspector-card-column">' +
        '<div class="inspector-card-art-box" id="inspector-card-frame" data-rarity="' + esc(String(activeStage.rarity || c.rarity || 'UR').toUpperCase()) + '"' + palette(c) + '>' +
          '<div class="card-foil-border"></div>' +
          '<div class="card-front-top-orbs">' +
            '<div class="card-type-orb ' + esc(String(c.type || '').toLowerCase()) + '">' +
              '<span class="type-class">' + esc(c.unitClass === 'Extreme' ? 'EXT' : 'SUPER') + '</span>' +
              '<span class="type-name">' + esc(c.type || 'AGL') + '</span>' +
            '</div>' +
            '<div class="card-rarity-crest" id="card-front-rarity">' + esc(activeCrestText) + '</div>' +
          '</div>' +
          dossierStageLayersHtml(stageAsset, currentArt, displayName, activeStage.inferred, baseCardFallback) +
        '</div>' +
        overviewSwitcher +
        '<div class="inspector-nameplate">' +
          '<div class="card-front-title-text">' + esc(displayTitle) + '</div>' +
          '<div class="card-front-name-text">' + esc(displayName) + '</div>' +
          '<div class="card-front-stats-grid">' +
            '<div class="stat-pill"><span>LV</span> <b>' + esc(isMainStage ? c.level : displayMaxLv) + '/' + displayMaxLv + '</b></div>' +
            '<div class="stat-pill"><span>SA</span> <b>' + esc(isMainStage ? c.sa : displayMaxSA) + '/' + esc(isMainStage ? (c.targetSA || displayMaxSA) : displayMaxSA) + '</b></div>' +
            '<div class="stat-pill"><span>HP</span> <b>' + esc((effectiveCard.stats && effectiveCard.stats.hp) || '—') + '</b></div>' +
            '<div class="stat-pill"><span>ATK</span> <b>' + esc((effectiveCard.stats && effectiveCard.stats.atk) || '—') + '</b></div>' +
            '<div class="stat-pill"><span>DEF</span> <b>' + esc((effectiveCard.stats && effectiveCard.stats.def) || '—') + '</b></div>' +
          '</div>' +
        '</div>' +
        statusWindowHtml +
      '</div>' +
      '<div class="inspector-cheat-column">' +
        '<div class="cheat-window">' +
          '<div class="cheat-window-header">' +
            '<span class="window-title">DOKKAN CHANCE TIERS</span>' +
            '<span class="window-tag">' + esc(activeStage.rarity || c.rarity || 'UR') + (activeTier !== 'base' ? ' · ' + esc(activeTier) : '') + '</span>' +
          '</div>' +
          '<div class="cheat-window-body">' +
            '<p class="window-desc">Dokkan probability tiers. Highlighted rows are active on this stage:</p>' +
            '<div class="chance-tiers-list">' + chanceRowsHtml + '</div>' +
            detectedSummaryHtml +
          '</div>' +
        '</div>' +
        '<div class="cheat-window">' +
          '<div class="cheat-window-header">' +
            '<span class="window-title">BATTLE MECHANICS &amp; DEFENSE</span>' +
            '<span class="window-tag">RULES</span>' +
          '</div>' +
          '<div class="cheat-window-body">' +
            '<div class="cheat-mech-grid">' +
              '<div class="mech-cell ' + (effectiveCard.hasGuard || /guards?\s+all\s+attacks/i.test(effectiveCard.passive || '') ? 'active-mech' : '') + '">' +
                '<div class="mech-head"><span class="mech-head-title"><img class="mech-status-ico" src="assets/dokkan-icons/guard.png" alt=""><b>GUARD</b></span>' + ((effectiveCard.hasGuard || /guards?\s+all\s+attacks/i.test(effectiveCard.passive || '')) ? '<span class="mech-active-badge">★ ACTIVE</span>' : '') + '</div>' +
                '<p>Converts incoming attacks to Type Disadvantage (0.5x damage) and blocks critical hits.</p>' +
              '</div>' +
              '<div class="mech-cell ' + (effectiveCard.hasDamageReduction || /damage\s+reduction\s+rate|reduces?\s+damage\s+received/i.test(effectiveCard.passive || '') ? 'active-mech' : '') + '">' +
                '<div class="mech-head"><span class="mech-head-title"><img class="mech-status-ico" src="assets/dokkan-icons/damage-reduction.png" alt=""><b>DAMAGE REDUCTION</b></span>' + ((effectiveCard.hasDamageReduction || /damage\s+reduction\s+rate|reduces?\s+damage\s+received/i.test(effectiveCard.passive || '')) ? '<span class="mech-active-badge">★ ACTIVE</span>' : '') + '</div>' +
                '<p>Percentage deduction before defense calculation. Stacks additively with items.</p>' +
              '</div>' +
              '<div class="mech-cell ' + (effectiveCard.hasTarget || /\btaunt\b|directs?\s+(?:all\s+)?(?:attacks|enemy\s+attacks)\s+to/i.test(effectiveCard.passive || effectiveCard.activeSkill || '') ? 'active-mech' : '') + '">' +
                '<div class="mech-head"><span class="mech-head-title"><img class="mech-status-ico" src="assets/dokkan-icons/target.png" alt=""><b>TARGET / TAUNT</b></span>' + ((effectiveCard.hasTarget || /\btaunt\b|directs?\s+(?:all\s+)?(?:attacks|enemy\s+attacks)\s+to/i.test(effectiveCard.passive || effectiveCard.activeSkill || '')) ? '<span class="mech-active-badge">★ ACTIVE</span>' : '') + '</div>' +
                '<p>Forces single-target enemy attacks onto this unit.</p>' +
              '</div>' +
            '</div>' +
          '</div>' +
        '</div>' +
        '<div class="cheat-window">' +
          '<div class="cheat-window-header">' +
            '<span class="window-title">HIDDEN POTENTIAL ROLL RATES</span>' +
            '<span class="window-tag">POTENTIAL</span>' +
          '</div>' +
          '<div class="cheat-window-body">' +
            '<div class="pot-rates-grid">' +
              '<div class="pot-rate-box"><img class="pot-status-ico" src="assets/dokkan-icons/additional.png" alt=""><span class="pot-label">ADDITIONAL (LV ' + (c.additional || 0) + ')</span><span class="pot-pct">' + ((c.additional || 0) * 2) + '%</span><small>2% per pt</small></div>' +
              '<div class="pot-rate-box"><img class="pot-status-ico" src="assets/dokkan-icons/critical.png" alt=""><span class="pot-label">CRITICAL (LV ' + (c.critical || 0) + ')</span><span class="pot-pct">' + ((c.critical || 0) * 2) + '%</span><small>2% per pt</small></div>' +
              '<div class="pot-rate-box"><img class="pot-status-ico" src="assets/dokkan-icons/evasion.png" alt=""><span class="pot-label">DODGE (LV ' + (c.dodge || 0) + ')</span><span class="pot-pct">' + (c.dodge || 0) + '%</span><small>1% per pt</small></div>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</div>' +
    '</div>' +
  '</div>';

  var kitPanel = '<div class="detail-tab-content ' + (detailTab === 'kit' ? 'active' : '') + '" data-detail-panel="kit">' +
    '<div class="kit-stage-header">' +
      kitSwitcher +
      '<div class="kit-stage-context">' +
        '<span class="kit-stage-badge">' + esc(activeStage.rarity || c.rarity || 'UR') + '</span>' +
        (activeTier !== 'base' ? '<span class="kit-tier-tag">' + esc(activeTier) + '</span>' : '') +
        '<span class="kit-stage-title">' + esc(displayTitle ? '[' + displayTitle + '] ' + displayName : displayName) + '</span>' +
      '</div>' +
    '</div>' +
    animTagsHtml +
    '<div class="kit-blocks-stack">' + (kitBlocks.length ? kitBlocks.join('') : '<div class="kit-block"><p class="kit-empty">No kit data loaded on this stage yet.</p></div>') + '</div>' +
  '</div>';

  var progressPanel = '<div class="detail-tab-content ' + (detailTab === 'progress' ? 'active' : '') + '" data-detail-panel="progress">' +
    '<div class="stat-editor-grid">' +
      fieldInput('Character name', 'name', c.name, 'text') +
      fieldInput('Card title', 'title', c.title, 'text') +
      fieldInput('Current level', 'level', c.level, 'number', 1, maxLevel(c)) +
      fieldInput('Current SA level', 'sa', c.sa, 'number', 1, maxSA(c)) +
      fieldInput('Target SA level', 'targetSA', c.targetSA || maxSA(c), 'number', 1, maxSA(c)) +
      fieldInput('Copies owned', 'copies', c.copies, 'number', 1, 99) +
      fieldSelect('Hidden Potential', 'potential', c.potential, [['0', 'Not unlocked'], ['55', '55%'], ['69', '69%'], ['79', '79%'], ['90', '90%'], ['100', 'Rainbow']]) +
      fieldInput('Average link level', 'linkLevel', c.linkLevel, 'number', 1, 10) +
      fieldSelect('Awakening', 'ezaStage', c.ezaStage || 'none', [['none', 'No EZA'], ['EZA', 'EZA complete'], ['SEZA', 'Super EZA complete']]) +
      fieldInput('Additional attack', 'additional', c.additional || 0, 'number', 0, 30) +
      fieldInput('Critical hit', 'critical', c.critical || 0, 'number', 0, 30) +
      fieldInput('Dodge', 'dodge', c.dodge || 0, 'number', 0, 30) +
      fieldInput('HP (max)', 'hp', c.stats && c.stats.hp || '', 'text') +
      fieldInput('ATK (max)', 'atk', c.stats && c.stats.atk || '', 'text') +
      fieldInput('DEF (max)', 'def', c.stats && c.stats.def || '', 'text') +
    '</div>' +
    '<div class="edit-field" style="margin-top:10px"><span>MY NOTES</span><input data-edit="personalNote" value="' + esc(c.personalNote || '') + '" placeholder="Farm route, team role, awakening target&hellip;"></div>' +
    '<div class="modal-actions" style="margin-top:14px"><button type="button" class="btn btn-primary" data-save-detail>Save progress</button><button type="button" class="danger-btn" data-remove-card>Remove from box</button></div>' +
  '</div>';

  var buildCompatTags = function (items, kind) {
    if (!items || !items.length) {
      return '<span class="kit-empty">No ' + (kind === 'link' ? 'link-skill' : 'category') + ' data on this record.</span>';
    }
    return items.map(function (item) {
      var partners = typeof findCompatibleBoxUnits === 'function'
        ? findCompatibleBoxUnits(c, kind, item, state.box)
        : [];
      var bonus = kind === 'link' && typeof getLinkSkillBonus === 'function' ? getLinkSkillBonus(item) : null;
      var countChip = partners.length ? '<b class="tag-partner-count tabular">' + partners.length + '</b>' : '';
      return '<button type="button" class="tag tag-compat-trigger' + (partners.length ? ' has-partners' : '') + '" data-compat-kind="' + esc(kind) + '" data-compat-val="' + esc(item) + '"' + (bonus && bonus.label ? ' title="' + esc(bonus.label) + ' — hover to view box partners"' : ' title="Hover to view compatible box units"') + '>' +
        '<span>' + esc(item) + '</span>' + countChip +
      '</button>';
    }).join('');
  };

  var categoriesPanel = '<div class="detail-tab-content ' + (detailTab === 'categories' ? 'active' : '') + '" data-detail-panel="categories">' +
    '<div class="compat-hint-banner">Hover or focus any <b>Link Skill</b> or <b>Category</b> to inspect compatible cards in your box and shared link ratios.</div>' +
    '<div class="kit-block"><h3>LINK SKILLS</h3><div class="tag-cloud">' + buildCompatTags(c.links || [], 'link') + '</div></div>' +
    '<div class="kit-block" style="margin-top:12px"><h3>CATEGORIES</h3><div class="tag-cloud">' + buildCompatTags(c.categories || [], 'category') + '</div></div>' +
  '</div>';

  content.innerHTML = tabsNav + overviewPanel + kitPanel + progressPanel + categoriesPanel;
  if (modalEl && prevScroll) modalEl.scrollTop = prevScroll;

  $$('[data-detail-tab]', content).forEach(function (btn) {
    btn.onclick = function () {
      flipToDetailTab(btn.dataset.detailTab);
    };
  });

  $$('[data-art-idx]', content).forEach(function (btn) {
    btn.onclick = function (e) {
      e.stopPropagation();
      var idx = Number(btn.dataset.artIdx || '0');
      c._selectedArtIdx = idx;
      var chosen = awakeningStages[idx] || awakeningStages[0];
      var tiersForChosen = typeof getAvailableEzaTiers === 'function' ? getAvailableEzaTiers(c, chosen) : [{ key: 'base', label: 'Base' }];
      if (!tiersForChosen.some(function (t) { return t.key === c._selectedEzaTier; })) {
        c._selectedEzaTier = 'base';
      }
      renderDetails({ preserveScroll: true });
    };
  });

  $$('[data-eza-tier]', content).forEach(function (btn) {
    btn.onclick = function (e) {
      e.stopPropagation();
      c._selectedEzaTier = btn.dataset.ezaTier || 'base';
      renderDetails({ preserveScroll: true });
    };
  });

  $$('[data-toggle-alt-art]', content).forEach(function (btn) {
    btn.onclick = function (e) {
      e.stopPropagation();
      c.useAltArt = !c.useAltArt;
      if (typeof save === 'function') save();
      if (typeof renderBox === 'function') renderBox();
      if (typeof renderTeam === 'function') renderTeam();
      if (typeof activeView !== 'undefined' && activeView === 'training' && typeof renderTraining === 'function') renderTraining();
      renderDetails({ preserveScroll: true });
      if (typeof toast === 'function') toast(c.useAltArt ? 'Switched to Alternate Art.' : 'Switched to Standard Art.', 'ok');
    };
  });

  $$('[data-retry-stage]', content).forEach(function (btn) {
    btn.onclick = function (e) {
      e.stopPropagation();
      if (c._failedStageIds) delete c._failedStageIds[String(btn.dataset.retryStage || '')];
      fetchStageKitForCard(c, activeStage);
      renderDetails({ preserveScroll: true });
    };
  });

  $$('.tag-compat-trigger', content).forEach(function (btn) {
    var openForBtn = function () {
      renderCompatPopover(c, btn, btn.dataset.compatKind, btn.dataset.compatVal);
    };
    btn.addEventListener('mouseenter', openForBtn);
    btn.addEventListener('focus', openForBtn);
    btn.addEventListener('click', function (e) {
      e.stopPropagation();
      openForBtn();
    });
    btn.addEventListener('mouseleave', function () {
      var pop = document.getElementById('dossier-compat-popover');
      if (pop && pop._scheduleClose) pop._scheduleClose();
    });
    btn.addEventListener('blur', function () {
      var pop = document.getElementById('dossier-compat-popover');
      if (pop && pop._scheduleClose) pop._scheduleClose();
    });
  });

  $$('.tv-preview-btn', content).forEach(function (btn) {
    btn.onclick = function (e) {
      e.stopPropagation();
      var animType = btn.dataset.tvType || 'battle';
      var animLabel = btn.dataset.tvLabel || 'Animation';
      openTvPreview(effectiveCard, animType, animLabel);
    };
  });

  var saveBtn = $('[data-save-detail]', content);
  if (saveBtn) {
    saveBtn.onclick = function () {
      saveDetail(content);
    };
  }
  var rmBtn = $('[data-remove-card]', content);
  if (rmBtn) {
    rmBtn.onclick = function () {
      removeOwned(c.id);
      closeModal();
    };
  }
}

var activeInspectorTab = 'overview';
var showRotationBonuses = false;
var leaderAccordionOpen = { leader: false, second: false };
var activeLinkTooltipEdge = null;
var hoverLinkTooltipEdge = null;

function slotIdByKey(slotKey) {
  if (slotKey === 'lead2') {
    return typeof getEffectiveSecondLeaderId === 'function'
      ? getEffectiveSecondLeaderId(state)
      : (state.teamMode === 'clash' ? (state.subLeader || null) : (state.friend || null));
  }
  var idx = Number(slotKey);
  return Number.isFinite(idx) && idx >= 0 && idx < 6 ? (state.team[idx] || null) : null;
}

function setSlotIdByKey(slotKey, id) {
  var val = id ? String(id) : null;
  if (slotKey === 'lead2') {
    if (state.teamMode === 'clash') state.subLeader = val;
    else state.friend = val;
    return;
  }
  var idx = Number(slotKey);
  if (Number.isFinite(idx) && idx >= 0 && idx < 6) {
    state.team[idx] = val;
  }
}

function isMovableSlotKey(slotKey) {
  var kStr = String(slotKey || '');
  if (kStr === 'lead2') return state.teamMode === 'clash';
  var idx = Number(kStr);
  return Number.isFinite(idx) && idx >= 0 && idx < 6;
}

function swapTeamSlots(srcKey, dstKey) {
  var a = String(srcKey || '');
  var b = String(dstKey || '');
  if (!a || !b || a === b) return false;
  if (!isMovableSlotKey(a) || !isMovableSlotKey(b)) return false;
  var aId = slotIdByKey(a);
  var bId = slotIdByKey(b);
  if (!aId && !bId) return false;
  setSlotIdByKey(a, bId);
  setSlotIdByKey(b, aId);
  return true;
}

function getBoardSlotsMap() {
  var secondId = slotIdByKey('lead2');
  return {
    r1s1: state.team[0] ? cardFromState(state.team[0]) : null,
    r1s2: state.team[1] ? cardFromState(state.team[1]) : null,
    f1: state.team[4] ? cardFromState(state.team[4]) : null,
    f2: state.team[5] ? cardFromState(state.team[5]) : null,
    r2s1: secondId ? cardFromState(secondId) : null,
    r2s2: state.team[2] ? cardFromState(state.team[2]) : null,
    f3: state.team[3] ? cardFromState(state.team[3]) : null
  };
}

function getSlotComparisonPartner(slotKey) {
  var partnerMap = { '0': '1', '1': '0', 'lead2': '2', '2': 'lead2', '4': '1', '5': '1', '3': '2' };
  var pKey = partnerMap[String(slotKey)];
  if (!pKey) return state.team[0] ? cardFromState(state.team[0]) : null;
  var pid = slotIdByKey(pKey);
  if (pid) return cardFromState(pid);
  if (state.team[0] && String(slotKey) !== '0') return cardFromState(state.team[0]);
  return null;
}

function getSlotDisplayMeta(slotKey) {
  var isClash = state.teamMode === 'clash';
  var map = {
    '0': { label: 'LEADER', title: 'Leader (Rotation 1 · Slot 1)', tone: 'leader' },
    '1': { label: 'SLOT 2', title: 'Rotation 1 · Slot 2', tone: 'rot1' },
    '4': { label: 'SLOT 3', title: 'Floater 1 (Rotation 1 · Slot 3)', tone: 'floater' },
    '5': { label: 'SLOT 3', title: 'Floater 2 (Center Floater)', tone: 'floater' },
    'lead2': {
      label: isClash ? 'SUB LEADER' : 'FRIEND',
      title: isClash ? 'Sub-Leader (Rotation 2 · Slot 1)' : 'Friend Leader (Rotation 2 · Slot 1)',
      tone: isClash ? 'sublead' : 'friend'
    },
    '2': { label: 'SLOT 2', title: 'Rotation 2 · Slot 2', tone: 'rot2' },
    '3': { label: 'SLOT 3', title: 'Floater 3 (Rotation 2 · Slot 3)', tone: 'floater' }
  };
  return map[String(slotKey)] || { label: 'SLOT', title: 'Team Slot', tone: 'rot1' };
}

function formatBuffPct(n) {
  var val = Number(n || 0);
  return '+' + val + '%';
}

function slotTileHtml(slotKey, card, leaderCard, secondLeadCard) {
  var meta = getSlotDisplayMeta(slotKey);
  var kStr = String(slotKey);
  var movable = isMovableSlotKey(kStr);
  var canDrag = Boolean(card && movable);
  var isSwapSrc = swapSourceSlot !== null && String(swapSourceSlot) === kStr;
  var swapReady = swapSourceSlot !== null && !isSwapSrc && movable;
  var rarity = card ? String(card.rarity || 'UR').toUpperCase() : '';
  var type = card ? String(card.type || '').toUpperCase() : '';
  var cls = card ? String(card.unitClass || '').toUpperCase() : '';
  var ezaLabel = card ? (card.seza || card.ezaStage === 'SEZA' ? 'SEZA' : (card.hasEza || card.ezaStage === 'EZA' ? 'EZA' : '')) : '';

  var buffs = card && typeof evaluateSlotLeaderBuffs === 'function'
    ? evaluateSlotLeaderBuffs(leaderCard, secondLeadCard, card)
    : { ki: 0, hp: 0, atk: 0, def: 0, coverage: 'none' };

  var actionBtns = '';
  if (card) {
    actionBtns = '<div class="tb-slot-actions" draggable="false">' +
      '<button type="button" class="tb-slot-ico" draggable="false" data-inspect-key="' + esc(kStr) + '" title="Inspect character dossier" aria-label="Inspect ' + esc(card.name) + '">ⓘ</button>' +
      (movable
        ? '<button type="button" class="tb-slot-ico' + (isSwapSrc ? ' active' : '') + '" draggable="false" data-swap-key="' + esc(kStr) + '" title="Swap slot position" aria-label="Swap ' + esc(card.name) + '">⇄</button>'
        : '') +
      '<button type="button" class="tb-slot-ico is-danger" draggable="false" data-remove-key="' + esc(kStr) + '" title="Remove from slot" aria-label="Remove ' + esc(card.name) + '">' +
        '<svg viewBox="0 0 16 16" width="11" height="11" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M2.5 4.2h11M6 4.2V2.7h4v1.5M4.4 4.2l.7 9h5.8l.7-9"/></svg>' +
      '</button>' +
    '</div>';
  }

  var bodyHtml = '';
  if (!card) {
    bodyHtml = '<div role="button" tabindex="0" class="tb-slot-pick tb-slot-empty" data-pick-slot="' + esc(kStr) + '" aria-label="Choose unit for ' + esc(meta.title) + '">' +
      '<span class="tb-empty-plus">＋</span>' +
      '<span class="tb-empty-copy">' + (swapReady ? 'Drop here' : 'Choose unit') + '</span>' +
    '</div>';
  } else {
    bodyHtml = '<div role="button" tabindex="0" class="tb-slot-pick tb-slot-card-btn" data-pick-slot="' + esc(kStr) + '" aria-label="' + esc(card.name) + ' in ' + esc(meta.title) + '" title="' + esc(card.name) + (canDrag ? ' — drag to move slot or click to change' : ' — click to change unit') + '">' +
      '<div class="tb-card-frame type-' + esc(type.toLowerCase() || 'int') + ' rarity-' + esc(rarity.toLowerCase()) + '">' +
        art(card, 'tb-unit-art') +
        '<span class="tb-crest-top-right">' +
          (cls ? '<small class="tb-class-lbl">' + esc(cls) + '</small>' : '') +
          (type ? '<b class="tb-type-tag type-' + esc(type.toLowerCase()) + '">' + esc(type) + '</b>' : '') +
        '</span>' +
        '<span class="tb-crest-rarity rarity-' + esc(rarity.toLowerCase()) + '">' + esc(rarity) + '</span>' +
        (ezaLabel ? '<span class="tb-crest-eza' + (ezaLabel === 'SEZA' ? ' is-seza' : '') + '">' + esc(ezaLabel) + '</span>' : '') +
        (card.useAltArt && card.altArt && card.altArt.id ? '<span class="tb-crest-alt">ALT</span>' : '') +
      '</div>' +
      '<div class="tb-buff-strip cov-' + esc(buffs.coverage) + '">' +
        '<div><span>KI</span><b class="tabular">+' + buffs.ki + '</b></div>' +
        '<div><span>HP</span><b class="tabular">' + formatBuffPct(buffs.hp) + '</b></div>' +
        '<div><span>ATK</span><b class="tabular">' + formatBuffPct(buffs.atk) + '</b></div>' +
        '<div><span>DEF</span><b class="tabular">' + formatBuffPct(buffs.def) + '</b></div>' +
      '</div>' +
    '</div>';
  }

  return '<div class="tb-slot tone-' + esc(meta.tone) + (card ? ' has-unit' : '') + (canDrag ? ' is-draggable' : '') + (isSwapSrc ? ' is-swap-source' : '') + (swapReady ? ' is-swap-target' : '') + '" data-slot-key="' + esc(kStr) + '"' + (canDrag ? ' draggable="true"' : '') + (movable ? ' data-droppable="1"' : '') + '>' +
    '<div class="tb-slot-head">' +
      '<span class="tb-slot-role">' + esc(meta.label) + '</span>' +
      actionBtns +
    '</div>' +
    bodyHtml +
  '</div>';
}

function supportMemoryTileHtml() {
  var mem = state.supportMemory && state.supportMemory.name ? state.supportMemory : null;
  if (!mem) {
    return '<div class="tb-slot tone-memory tb-memory-tile">' +
      '<div class="tb-slot-head"><span class="tb-slot-role">SUPPORT MEMORY</span></div>' +
      '<button type="button" class="tb-memory-empty" id="tb-memory-slot-btn">' +
        '<span class="tb-film-icon" aria-hidden="true">' +
          '<svg viewBox="0 0 28 24" width="28" height="24" fill="none" stroke="currentColor" stroke-width="1.6">' +
            '<rect x="2" y="3" width="24" height="18" rx="2.5"/>' +
            '<path d="M7 3v18M21 3v18M2 9h5M2 15h5M21 9h5M21 15h5M7 12h14"/>' +
          '</svg>' +
        '</span>' +
        '<span class="tb-memory-choose">Choose memory</span>' +
      '</button>' +
    '</div>';
  }
  var color = String(mem.filmColor || 'yellow').toLowerCase();
  return '<div class="tb-slot tone-memory tb-memory-tile has-memory film-' + esc(color) + '">' +
    '<div class="tb-slot-head">' +
      '<span class="tb-slot-role">SUPPORT MEMORY</span>' +
      '<div class="tb-slot-actions">' +
        '<button type="button" class="tb-slot-ico is-danger" id="tb-memory-clear-btn" title="Remove Support Memory" aria-label="Remove Support Memory">×</button>' +
      '</div>' +
    '</div>' +
    '<button type="button" class="tb-memory-card" id="tb-memory-slot-btn" title="' + esc(mem.effect || '') + '">' +
      '<div class="tb-memory-film-row">' +
        '<span class="tb-film-tag film-' + esc(color) + '">' + esc(color.toUpperCase()) + ' FILM</span>' +
        '<span class="tb-film-cost tabular">' + esc(mem.filmCost || 100) + ' Film</span>' +
      '</div>' +
      '<b class="tb-memory-name">' + esc(mem.name) + '</b>' +
      '<small class="tb-memory-effect">' + esc(mem.effect || mem.condition || '') + '</small>' +
    '</button>' +
  '</div>';
}

var ROTATION_WEB_EDGES = [
  { key: '0-1', a: '0', b: '1', lane: 'rot1', from: 'right', to: 'left', badgeT: 0.5 },
  { key: '1-4', a: '1', b: '4', lane: 'rot1', from: 'right', to: 'left', badgeT: 0.5 },
  { key: '1-5', a: '1', b: '5', lane: 'rot1', from: 'bottomRight', to: 'leftMid', badgeT: 0.38 },
  { key: '1-3', a: '1', b: '3', lane: 'rot1', from: 'bottomCenter', to: 'topLeft', badgeT: 0.34 },
  { key: 'lead2-2', a: 'lead2', b: '2', lane: 'rot2', from: 'right', to: 'left', badgeT: 0.5 },
  { key: '2-3', a: '2', b: '3', lane: 'rot2', from: 'right', to: 'left', badgeT: 0.5 },
  { key: '2-4', a: '2', b: '4', lane: 'rot2', from: 'topCenter', to: 'bottomLeft', badgeT: 0.34 },
  { key: '2-5', a: '2', b: '5', lane: 'rot2', from: 'topRight', to: 'leftLow', badgeT: 0.44 }
];

function anchorPointOnRect(r, anchor) {
  var w = r.right - r.left;
  var h = r.bottom - r.top;
  switch (anchor) {
    case 'right': return { x: r.right, y: r.cy };
    case 'left': return { x: r.left, y: r.cy };
    case 'bottomRight': return { x: r.left + w * 0.78, y: r.bottom };
    case 'bottomCenter': return { x: r.cx + w * 0.08, y: r.bottom };
    case 'topRight': return { x: r.left + w * 0.78, y: r.top };
    case 'topCenter': return { x: r.cx + w * 0.08, y: r.top };
    case 'leftMid': return { x: r.left, y: r.top + h * 0.38 };
    case 'leftLow': return { x: r.left, y: r.top + h * 0.66 };
    case 'topLeft': return { x: r.left + w * 0.22, y: r.top };
    case 'bottomLeft': return { x: r.left + w * 0.22, y: r.bottom };
    default: return { x: r.cx, y: r.cy };
  }
}

function buildLinkTooltipHtml(edgeKey) {
  var edge = ROTATION_WEB_EDGES.find(function (e) { return e.key === edgeKey; });
  if (!edge) return '';
  var idA = slotIdByKey(edge.a);
  var idB = slotIdByKey(edge.b);
  var unitA = idA ? cardFromState(idA) : null;
  var unitB = idB ? cardFromState(idB) : null;
  if (!unitA || !unitB || typeof computePairSynergy !== 'function') return '';
  var syn = computePairSynergy(unitA, unitB);

  var namesHtml = syn.sharedLinks.length
    ? syn.sharedLinks.map(function (ln) {
        return '<div class="tb-tt-link-row">' + esc(ln) + '</div>';
      }).join('')
    : '<div class="tb-tt-link-empty">No shared link skills</div>';

  var chips = [];
  if (syn.atk) chips.push('<span class="tb-tt-stat atk"><i>ATK</i><b>+' + syn.atk + '%</b></span>');
  if (syn.def) chips.push('<span class="tb-tt-stat def"><i>DEF</i><b>+' + syn.def + '%</b></span>');
  if (syn.ki) chips.push('<span class="tb-tt-stat ki"><i>Ki</i><b>+' + syn.ki + '</b></span>');
  if (syn.hp) chips.push('<span class="tb-tt-stat hp"><i>HP</i><b>+' + syn.hp + '%</b></span>');
  if (syn.crit) chips.push('<span class="tb-tt-stat crit"><i>CRIT</i><b>+' + syn.crit + '%</b></span>');
  if (syn.evasion) chips.push('<span class="tb-tt-stat dodge"><i>DODGE</i><b>+' + syn.evasion + '%</b></span>');
  if (syn.dr) chips.push('<span class="tb-tt-stat dr"><i>DR</i><b>+' + syn.dr + '%</b></span>');

  return '<div class="tb-tt-head">' + esc(unitA.name) + ' ↔ ' + esc(unitB.name) + '</div>' +
    '<div class="tb-tt-links">' + namesHtml + '</div>' +
    (chips.length ? '<div class="tb-tt-stats">' + chips.join('') + '</div>' : '');
}

function renderLinkTooltip() {
  var arena = $('#team-slots');
  if (!arena) return;
  var tip = $('#tb-link-tooltip', arena);
  if (!tip) return;
  var activeEdge = hoverLinkTooltipEdge || activeLinkTooltipEdge;
  if (!activeEdge) {
    tip.hidden = true;
    tip.innerHTML = '';
    return;
  }
  var badge = $('.tb-link-badge[data-link-edge="' + activeEdge + '"]', arena);
  var html = buildLinkTooltipHtml(activeEdge);
  if (!badge || !html) {
    tip.hidden = true;
    tip.innerHTML = '';
    return;
  }
  tip.innerHTML = html;
  tip.hidden = false;

  var aRect = arena.getBoundingClientRect();
  var bx = parseFloat(badge.style.left || '0');
  var by = parseFloat(badge.style.top || '0');
  var tw = tip.offsetWidth || 236;
  var th = tip.offsetHeight || 132;
  var left = Math.max(10, Math.min(aRect.width - tw - 10, bx - tw / 2));
  var top = by - th - 18;
  if (top < 8) top = by + 20;
  tip.style.left = Math.round(left) + 'px';
  tip.style.top = Math.round(top) + 'px';
}

function drawRotationSvgLines() {
  var arena = $('#team-slots');
  var svg = $('#rotation-link-svg', arena);
  var nodesLayer = $('#tb-link-nodes', arena);
  if (!arena || !svg || !nodesLayer) return;
  var box = arena.getBoundingClientRect();
  if (!box.width || !box.height) return;

  svg.setAttribute('viewBox', '0 0 ' + Math.round(box.width) + ' ' + Math.round(box.height));
  svg.setAttribute('width', Math.round(box.width));
  svg.setAttribute('height', Math.round(box.height));

  var rectOf = function (slotKey) {
    var el = $('.tb-slot[data-slot-key="' + slotKey + '"]', arena);
    if (!el) return null;
    var r = el.getBoundingClientRect();
    return {
      left: r.left - box.left,
      right: r.right - box.left,
      top: r.top - box.top,
      bottom: r.bottom - box.top,
      cx: r.left - box.left + r.width / 2,
      cy: r.top - box.top + r.height / 2
    };
  };

  var linesHtml = '';
  var nodesHtml = '';
  var activeEdge = hoverLinkTooltipEdge || activeLinkTooltipEdge;

  ROTATION_WEB_EDGES.forEach(function (edge) {
    var idA = slotIdByKey(edge.a);
    var idB = slotIdByKey(edge.b);
    var uA = idA ? cardFromState(idA) : null;
    var uB = idB ? cardFromState(idB) : null;
    if (!uA || !uB || typeof computePairSynergy !== 'function') return;

    var rA = rectOf(edge.a);
    var rB = rectOf(edge.b);
    if (!rA || !rB) return;

    var p1 = anchorPointOnRect(rA, edge.from);
    var p2 = anchorPointOnRect(rB, edge.to);
    var syn = computePairSynergy(uA, uB);
    var isFocus = activeEdge === edge.key;

    var stroke = edge.lane === 'rot1' ? '#63a8ff' : '#b48cff';
    if (isFocus) stroke = '#ffd86b';
    var sw = isFocus ? 2.8 : (syn.totalLinks >= 5 ? 2.2 : 1.7);
    var opacity = isFocus ? '1' : (syn.totalLinks === 0 ? '0.35' : '0.82');

    linesHtml += '<line x1="' + Math.round(p1.x) + '" y1="' + Math.round(p1.y) + '" x2="' + Math.round(p2.x) + '" y2="' + Math.round(p2.y) + '" stroke="' + stroke + '" stroke-width="' + sw + '" opacity="' + opacity + '"/>';

    var bx = Math.round(p1.x + (p2.x - p1.x) * edge.badgeT);
    var by = Math.round(p1.y + (p2.y - p1.y) * edge.badgeT);
    var tierCls = syn.totalLinks >= 5 ? 'is-high' : (syn.totalLinks >= 3 ? 'is-mid' : '');
    nodesHtml += '<button type="button" class="tb-link-badge lane-' + edge.lane + ' ' + tierCls + (isFocus ? ' active' : '') + '" data-link-edge="' + edge.key + '" style="left:' + bx + 'px;top:' + by + 'px" title="' + esc(uA.name) + ' ↔ ' + esc(uB.name) + ': ' + syn.totalLinks + ' shared links">' +
      '<span class="tabular">' + syn.totalLinks + '</span>' +
    '</button>';
  });

  svg.innerHTML = linesHtml;
  nodesLayer.innerHTML = nodesHtml;
  renderLinkTooltip();
}

if (typeof window !== 'undefined' && !window._senzuRotationResizeBound) {
  window._senzuRotationResizeBound = true;
  window.addEventListener('resize', function () {
    if (typeof requestAnimationFrame === 'function') requestAnimationFrame(drawRotationSvgLines);
  });
}

function renderInspectorOverview(slotsMap, breakdown) {
  var isClash = state.teamMode === 'clash';
  var secondRoleLabel = isClash ? 'Sub Leader' : 'Friend';
  var ordered = [slotsMap.r1s1, slotsMap.r1s2, slotsMap.f1, slotsMap.f2, slotsMap.r2s1, slotsMap.r2s2, slotsMap.f3].filter(Boolean);
  var totalCost = ordered.reduce(function (sum, u) { return sum + Number(u.cost || 0); }, 0);
  var filledCount = ordered.length;
  var pctCards = Math.round((filledCount / 7) * 100);

  var rarityOrder = ['LR', 'UR', 'SSR', 'SR', 'R', 'N'];
  var rarityMap = {};
  ordered.forEach(function (u) {
    var r = String(u.rarity || 'UR').toUpperCase();
    rarityMap[r] = (rarityMap[r] || 0) + 1;
  });
  var rarityChips = Object.keys(rarityMap).sort(function (a, b) {
    return (rarityOrder.indexOf(a) === -1 ? 99 : rarityOrder.indexOf(a)) - (rarityOrder.indexOf(b) === -1 ? 99 : rarityOrder.indexOf(b));
  }).map(function (r) {
    return '<div class="tb-stat-chip"><span class="tb-chip-tag rarity-' + esc(r.toLowerCase()) + '">' + esc(r) + '</span><b class="tabular">×' + rarityMap[r] + '</b></div>';
  }).join('');

  var typeMap = {};
  ordered.forEach(function (u) {
    var tp = String(u.type || '').toUpperCase();
    var cl = String(u.unitClass || '').toUpperCase();
    var k = (cl ? cl + ' ' : '') + (tp || 'UNIT');
    typeMap[k] = { label: k, type: tp, unitClass: cl, count: (typeMap[k] ? typeMap[k].count : 0) + 1 };
  });
  var typeChips = Object.keys(typeMap).sort().map(function (k) {
    var item = typeMap[k];
    return '<div class="tb-stat-chip"><span class="tb-type-pill type-' + esc(item.type.toLowerCase()) + '">' + esc(item.label) + '</span><b class="tabular">×' + item.count + '</b></div>';
  }).join('');

  var leaderRowHtml = function (key, label, card, coveredCount, uncoveredUnits) {
    if (!card) {
      return '<div class="tb-lead-card is-empty">' +
        '<div class="tb-lead-row"><span class="tb-lead-empty-dot">—</span><div><small>' + esc(label) + '</small><b>No unit selected</b></div><span class="tb-lead-frac tabular">0/0</span></div>' +
      '</div>';
    }
    var isOpen = Boolean(leaderAccordionOpen[key]);
    var skillTxt = typeof activeLeaderSkillText === 'function' ? activeLeaderSkillText(card) : (card.ezaLeaderSkill || card.leaderSkill || '');
    var uncoveredHtml = uncoveredUnits.length
      ? '<div class="tb-lead-uncovered"><span>Uncovered:</span> ' + uncoveredUnits.map(function (u) { return esc(u.name); }).join(' · ') + '</div>'
      : '';
    return '<div class="tb-lead-card' + (isOpen ? ' is-open' : '') + '">' +
      '<button type="button" class="tb-lead-toggle" data-lead-accordion="' + esc(key) + '" aria-expanded="' + (isOpen ? 'true' : 'false') + '">' +
        art(card, 'tb-lead-thumb') +
        '<div class="tb-lead-copy"><small>' + esc(label) + '</small><b>' + esc(card.name) + '</b></div>' +
        '<span class="tb-lead-frac tabular' + (coveredCount < filledCount ? ' is-warn' : ' is-full') + '">' + coveredCount + '/' + filledCount + ' ▾</span>' +
      '</button>' +
      (isOpen ? '<div class="tb-lead-body"><p>' + esc(skillTxt || 'No leader skill text stored on this record.') + '</p>' + uncoveredHtml + '</div>' : '') +
    '</div>';
  };

  var memHtml = '';
  if (state.supportMemory && state.supportMemory.name) {
    memHtml = '<div class="tb-mem-summary">' +
      '<span>SUPPORT MEMORY</span>' +
      '<div><b>' + esc(state.supportMemory.name) + '</b><small>' + esc(state.supportMemory.effect || '') + '</small></div>' +
    '</div>';
  }

  var leaderPct = Math.round((breakdown.leaderScore / 70) * 100);
  var linkPct = Math.round((breakdown.linkScore / 30) * 100);

  return '<div class="tb-ov-stack">' +
    '<section class="tb-ov-section">' +
      '<h3>Team Summary</h3>' +
      '<div class="tb-summary-pair">' +
        '<div class="tb-metric-box">' +
          '<small>Team cost</small>' +
          '<strong class="tabular">' + totalCost + '</strong>' +
          '<span>' + (isClash ? 'Includes Sub-Leader' : 'Includes Friend') + '</span>' +
        '</div>' +
        '<div class="tb-metric-box">' +
          '<small>Cards</small>' +
          '<strong class="tabular">' + filledCount + ' <span class="tb-dim">/ 7</span></strong>' +
          '<div class="tb-progress-track"><i style="width:' + pctCards + '%"></i></div>' +
        '</div>' +
      '</div>' +
      (rarityChips ? '<div class="tb-sub-block"><span class="tb-micro-kicker">RARITY</span><div class="tb-chips-row">' + rarityChips + '</div></div>' : '') +
      (typeChips ? '<div class="tb-sub-block"><span class="tb-micro-kicker">TYPE</span><div class="tb-chips-row">' + typeChips + '</div></div>' : '') +
      memHtml +
    '</section>' +
    '<section class="tb-ov-section">' +
      '<h3>Leader Skills</h3>' +
      '<div class="tb-lead-list">' +
        leaderRowHtml('leader', 'Leader', slotsMap.r1s1, breakdown.leaderCoveredCount, breakdown.uncoveredByLeader) +
        leaderRowHtml('second', secondRoleLabel, slotsMap.r2s1, breakdown.secondCoveredCount, breakdown.uncoveredBySecond) +
      '</div>' +
    '</section>' +
    '<section class="tb-ov-section">' +
      '<h3>Synergy</h3>' +
      '<div class="tb-synergy-card">' +
        '<div class="tb-syn-main">' +
          '<small>Team synergy</small>' +
          '<strong class="tabular">' + breakdown.totalScore + ' <span class="tb-dim">/ 100</span></strong>' +
          '<div class="tb-progress-track is-gold"><i style="width:' + breakdown.totalScore + '%"></i></div>' +
        '</div>' +
        '<div class="tb-syn-sub">' +
          '<div><span>Leader Skills</span><b class="tabular">' + breakdown.leaderScore + '/70</b></div>' +
          '<div class="tb-mini-bar"><i style="width:' + leaderPct + '%"></i></div>' +
          '<div><span>Rotation links</span><b class="tabular">' + breakdown.linkScore + '/30</b></div>' +
          '<div class="tb-mini-bar is-blue"><i style="width:' + linkPct + '%"></i></div>' +
        '</div>' +
      '</div>' +
      '<div class="tb-cov-strip">' +
        '<span class="cov-item is-full">Full <b class="tabular">' + breakdown.fullCount + '</b></span>' +
        '<span class="cov-item is-part">Partial <b class="tabular">' + breakdown.partialCount + '</b></span>' +
        '<span class="cov-item is-none">None <b class="tabular">' + breakdown.noneCount + '</b></span>' +
      '</div>' +
      '<div class="tb-usable-row">' +
        '<span>Usable links</span>' +
        '<b class="tabular">' + breakdown.usableLinks + '/' + breakdown.maxLinks + '</b>' +
      '</div>' +
    '</section>' +
  '</div>';
}

function miniRotationUnitHtml(card) {
  if (!card) {
    return '<div class="tb-rot-unit is-empty"><span>—</span></div>';
  }
  var r = String(card.rarity || 'UR').toUpperCase();
  var t = String(card.type || '').toUpperCase();
  return '<button type="button" class="tb-rot-unit type-' + esc(t.toLowerCase()) + '" data-inspect-id="' + esc(card.id) + '" title="' + esc(card.name) + '">' +
    art(card, 'tb-rot-art') +
    '<span class="tb-rot-rar">' + esc(r) + '</span>' +
    (t ? '<span class="tb-rot-type">' + esc(t) + '</span>' : '') +
  '</button>';
}

function miniBridgeHtml(syn, pairTitle) {
  if (!syn) {
    return '<div class="tb-rot-bridge is-empty"><span class="tb-rot-line"></span><span class="tb-rot-num">—</span><span class="tb-rot-line"></span></div>';
  }
  var statParts = [];
  if (syn.atk) statParts.push('+' + syn.atk + '% ATK');
  if (syn.def) statParts.push('+' + syn.def + '% DEF');
  if (syn.ki) statParts.push('+' + syn.ki + ' Ki');
  var bonusTip = syn.linkDetails.map(function (d) { return d.name + ' (' + d.label + ')'; }).join('\n');
  return '<div class="tb-rot-bridge' + (syn.totalLinks >= 5 ? ' is-high' : '') + '" title="' + esc(pairTitle + ':\n' + (bonusTip || 'No shared links')) + '">' +
    '<div class="tb-rot-bridge-top"><span class="tb-rot-line"></span><span class="tb-rot-num tabular">' + syn.totalLinks + '</span><span class="tb-rot-line"></span></div>' +
    (showRotationBonuses ? '<div class="tb-rot-bonus tabular">' + esc(statParts.length ? statParts.join(' · ') : '0 stats') + '</div>' : '') +
  '</div>';
}

function renderInspectorRotations(slotsMap) {
  var turns = typeof computeAllRotationTurns === 'function' ? computeAllRotationTurns(slotsMap) : [];
  var hasAny = turns.some(function (t) { return t.slots.some(Boolean); });
  var toggleBtn = '<div class="tb-rot-toolbar">' +
    '<button type="button" class="tb-bonus-toggle' + (showRotationBonuses ? ' active' : '') + '" id="tb-toggle-rot-bonuses" aria-pressed="' + (showRotationBonuses ? 'true' : 'false') + '">' +
      '<span class="tb-radio-dot" aria-hidden="true"></span><span>Link bonuses</span>' +
    '</button>' +
  '</div>';

  if (!hasAny) {
    return toggleBtn + '<div class="synergy-empty">Add units to the 3×3 board to preview all 6 rotation turn combinations.</div>';
  }

  return toggleBtn + '<div class="tb-rot-list">' + turns.map(function (turn) {
    var rotTone = turn.rotation === 'ROTATION 1' ? 'is-rot1' : 'is-rot2';
    var u0 = turn.slots[0], u1 = turn.slots[1], u2 = turn.slots[2];
    return '<div class="tb-rot-card">' +
      '<div class="tb-rot-head"><span class="' + rotTone + '">' + esc(turn.rotation) + '</span><span class="tb-rot-floater">' + esc(turn.floaterLabel) + '</span></div>' +
      '<div class="tb-rot-row">' +
        miniRotationUnitHtml(u0) +
        miniBridgeHtml(turn.pair12, (u0 ? u0.name : 'Slot 1') + ' ↔ ' + (u1 ? u1.name : 'Slot 2')) +
        miniRotationUnitHtml(u1) +
        miniBridgeHtml(turn.pair23, (u1 ? u1.name : 'Slot 2') + ' ↔ ' + (u2 ? u2.name : 'Floater')) +
        miniRotationUnitHtml(u2) +
      '</div>' +
    '</div>';
  }).join('') + '</div>';
}

function renderInspectorLinks(slotsMap) {
  var ordered = [slotsMap.r1s1, slotsMap.r1s2, slotsMap.f1, slotsMap.f2, slotsMap.r2s1, slotsMap.r2s2, slotsMap.f3].filter(Boolean);
  if (!ordered.length) {
    return '<div class="synergy-empty">Add units to inspect shared Link Skills across your squad.</div>';
  }
  var groups = {};
  ordered.forEach(function (u) {
    var seen = {};
    (u.links || []).forEach(function (ln) {
      var clean = String(ln || '').trim();
      var key = clean.toLowerCase();
      if (!clean || seen[key]) return;
      seen[key] = true;
      if (!groups[key]) groups[key] = { name: clean, units: [] };
      groups[key].units.push(u);
    });
  });

  var activeList = Object.keys(groups).map(function (k) { return groups[k]; })
    .filter(function (g) { return g.units.length >= 2; })
    .sort(function (a, b) { return (b.units.length - a.units.length) || a.name.localeCompare(b.name); });

  if (!activeList.length) {
    return '<div class="synergy-empty">No Link Skills are shared by 2 or more units on this team yet.</div>';
  }

  return '<div class="tb-group-list">' + activeList.map(function (g) {
    var b = typeof getLinkSkillBonus === 'function' ? getLinkSkillBonus(g.name) : {};
    var bChips = [];
    if (b.atk) bChips.push('<span class="tb-tt-stat atk"><i>ATK</i><b>+' + b.atk + '%</b></span>');
    if (b.def) bChips.push('<span class="tb-tt-stat def"><i>DEF</i><b>+' + b.def + '%</b></span>');
    if (b.ki) bChips.push('<span class="tb-tt-stat ki"><i>Ki</i><b>+' + b.ki + '</b></span>');
    if (b.hp) bChips.push('<span class="tb-tt-stat hp"><i>HP</i><b>+' + b.hp + '%</b></span>');
    if (b.crit) bChips.push('<span class="tb-tt-stat crit"><i>CRIT</i><b>+' + b.crit + '%</b></span>');
    if (b.evasion) bChips.push('<span class="tb-tt-stat dodge"><i>DODGE</i><b>+' + b.evasion + '%</b></span>');
    if (b.dr) bChips.push('<span class="tb-tt-stat dr"><i>DR</i><b>+' + b.dr + '%</b></span>');
    if (!bChips.length && b.label) bChips.push('<span class="tb-tt-stat"><b>' + esc(b.label) + '</b></span>');

    return '<div class="tb-group-card">' +
      '<div class="tb-group-head"><b>' + esc(g.name) + '</b><span class="tb-group-count tabular">' + g.units.length + '</span></div>' +
      (bChips.length ? '<div class="tb-group-bonuses">' + bChips.join('') + '</div>' : '') +
      '<div class="tb-group-thumbs">' + g.units.map(function (u) {
        return miniRotationUnitHtml(u);
      }).join('') + '</div>' +
    '</div>';
  }).join('') + '</div>';
}

function renderInspectorCategories(slotsMap) {
  var ordered = [slotsMap.r1s1, slotsMap.r1s2, slotsMap.f1, slotsMap.f2, slotsMap.r2s1, slotsMap.r2s2, slotsMap.f3].filter(Boolean);
  if (!ordered.length) {
    return '<div class="synergy-empty">Add units to inspect shared Category overlap across your team.</div>';
  }
  var groups = {};
  ordered.forEach(function (u) {
    var seen = {};
    (u.categories || []).forEach(function (cat) {
      var clean = String(cat || '').trim();
      var key = clean.toLowerCase();
      if (!clean || seen[key]) return;
      seen[key] = true;
      if (!groups[key]) groups[key] = { name: clean, units: [] };
      groups[key].units.push(u);
    });
  });

  var list = Object.keys(groups).map(function (k) { return groups[k]; })
    .sort(function (a, b) { return (b.units.length - a.units.length) || a.name.localeCompare(b.name); });

  if (!list.length) {
    return '<div class="synergy-empty">No Category tags found on the current team cards.</div>';
  }

  return '<div class="tb-group-list">' + list.map(function (g) {
    return '<div class="tb-group-card">' +
      '<div class="tb-group-head"><b>' + esc(g.name) + '</b><span class="tb-group-count tabular">' + g.units.length + '</span></div>' +
      '<div class="tb-group-thumbs">' + g.units.map(function (u) {
        return miniRotationUnitHtml(u);
      }).join('') + '</div>' +
    '</div>';
  }).join('') + '</div>';
}

function renderInspectorPanel(slotsMap) {
  var body = $('#tb-inspector-body');
  if (!body) return;
  $$('[data-inspector-tab]').forEach(function (btn) {
    var on = btn.dataset.inspectorTab === activeInspectorTab;
    btn.classList.toggle('active', on);
    btn.setAttribute('aria-selected', on ? 'true' : 'false');
  });

  var breakdown = typeof computeTeamSynergyBreakdown === 'function'
    ? computeTeamSynergyBreakdown(slotsMap)
    : { totalScore: 0, leaderScore: 0, linkScore: 0, fullCount: 0, partialCount: 0, noneCount: 0, leaderCoveredCount: 0, secondCoveredCount: 0, uncoveredByLeader: [], uncoveredBySecond: [], usableLinks: 0, maxLinks: 0 };

  if (activeInspectorTab === 'rotations') {
    body.innerHTML = renderInspectorRotations(slotsMap);
  } else if (activeInspectorTab === 'links') {
    body.innerHTML = renderInspectorLinks(slotsMap);
  } else if (activeInspectorTab === 'categories') {
    body.innerHTML = renderInspectorCategories(slotsMap);
  } else {
    body.innerHTML = renderInspectorOverview(slotsMap, breakdown);
  }
}

function openSlotPickerModal(slotKey) {
  var kStr = String(slotKey);
  var meta = getSlotDisplayMeta(kStr);
  var isStandardFriend = kStr === 'lead2' && state.teamMode !== 'clash';
  var partner = getSlotComparisonPartner(kStr);
  var q = '';
  var typeFilter = '';
  var catFilter = '';
  var leadersOnly = (kStr === '0' || kStr === 'lead2') && false;
  var sourceScope = isStandardFriend ? 'all' : 'box';

  var catSet = {};
  var poolForCats = isStandardFriend ? state.box.concat(state.catalog || []) : state.box;
  poolForCats.forEach(function (c) {
    (c.categories || []).forEach(function (x) { if (x) catSet[x] = 1; });
  });
  var allCats = Object.keys(catSet).sort();

  var bodyHtml = '<div class="tb-picker-modal">' +
    (partner
      ? '<div class="tb-picker-partner">' + art(partner, 'tb-picker-partner-art') + '<div><small>LINK PARTNER PREVIEW</small><b>' + esc(partner.name) + '</b></div><span class="tb-picker-partner-note">Units sorted by shared links</span></div>'
      : '') +
    '<div class="tb-picker-controls">' +
      '<input id="tb-modal-picker-search" type="search" placeholder="' + (isStandardFriend ? 'Search your box or catalog…' : 'Search your Character Box…') + '" aria-label="Search units">' +
      '<select id="tb-modal-picker-type" aria-label="Filter by type"><option value="">All types</option><option>AGL</option><option>TEQ</option><option>INT</option><option>STR</option><option>PHY</option></select>' +
      '<select id="tb-modal-picker-cat" aria-label="Filter by category"><option value="">Any category</option>' + allCats.map(function (c) { return '<option value="' + esc(c) + '">' + esc(c) + '</option>'; }).join('') + '</select>' +
    '</div>' +
    (isStandardFriend
      ? '<div class="tb-picker-scope-row"><button type="button" class="filter-chip active" data-picker-scope="all">Box + Catalog</button><button type="button" class="filter-chip" data-picker-scope="box">Your Box Only</button></div>'
      : '<div class="tb-picker-scope-row"><button type="button" class="filter-chip" id="tb-picker-leaders-only">Has Leader Skill</button><span class="tb-picker-count tabular" id="tb-modal-picker-count"></span></div>') +
    '<div class="tb-picker-results" id="tb-modal-picker-list"></div>' +
    '<div class="modal-actions">' +
      (slotIdByKey(kStr) ? '<button type="button" class="btn btn-quiet" id="tb-modal-clear-slot">Clear slot</button>' : '') +
      '<button type="button" class="btn btn-quiet" data-close>Cancel</button>' +
    '</div>' +
  '</div>';

  showModal(meta.title, 'TEAM BUILDER / SLOT SELECTOR', bodyHtml, true);

  function paint() {
    var listEl = $('#tb-modal-picker-list');
    if (!listEl) return;
    var pool = [];
    if (isStandardFriend && sourceScope === 'all') {
      var seenIds = {};
      state.box.concat(state.catalog || []).forEach(function (c) {
        if (!c || !c.id || seenIds[String(c.id)]) return;
        seenIds[String(c.id)] = true;
        pool.push(c);
      });
    } else {
      pool = state.box.slice();
    }

    var shown = pool.filter(function (c) {
      if (typeFilter && String(c.type || '').toUpperCase() !== typeFilter) return false;
      if (catFilter && !(c.categories || []).includes(catFilter)) return false;
      if (leadersOnly && !((typeof activeLeaderSkillText === 'function' ? activeLeaderSkillText(c) : (c.leaderSkill || c.ezaLeaderSkill)))) return false;
      if (q && typeof matchesNameOrTitle === 'function' && !matchesNameOrTitle(c, q)) return false;
      return true;
    });

    if (partner && typeof computePairSynergy === 'function') {
      shown.sort(function (a, b) {
        var sa = String(a.id) === String(partner.id) ? -1 : computePairSynergy(a, partner).totalLinks;
        var sb = String(b.id) === String(partner.id) ? -1 : computePairSynergy(b, partner).totalLinks;
        return (sb - sa) || String(a.name || '').localeCompare(String(b.name || ''));
      });
    } else {
      shown.sort(function (a, b) {
        return Number(b.cost || 0) - Number(a.cost || 0) || String(a.name || '').localeCompare(String(b.name || ''));
      });
    }

    var countEl = $('#tb-modal-picker-count');
    if (countEl) countEl.textContent = shown.length + ' unit' + (shown.length === 1 ? '' : 's');

    var currentSlotId = slotIdByKey(kStr);
    var assignedMap = {};
    for (var i = 0; i < 6; i++) {
      if (String(i) !== kStr && state.team[i]) assignedMap[String(state.team[i])] = true;
    }
    if (state.teamMode === 'clash' && kStr !== 'lead2' && state.subLeader) {
      assignedMap[String(state.subLeader)] = true;
    }

    listEl.innerHTML = shown.slice(0, 120).map(function (c) {
      var cid = String(c.id);
      var isCurrent = currentSlotId && String(currentSlotId) === cid;
      var inOtherSlot = !isStandardFriend && Boolean(assignedMap[cid]);
      var synHtml = '';
      if (partner && cid !== String(partner.id) && typeof computePairSynergy === 'function') {
        var syn = computePairSynergy(c, partner);
        var synCls = syn.totalLinks >= 4 ? 'is-high' : (syn.totalLinks >= 2 ? 'is-mid' : '');
        synHtml = '<span class="picker-link-badge tabular ' + synCls + '" title="' + syn.totalLinks + ' shared links with ' + esc(partner.name) + '">' + syn.totalLinks + 'L</span>';
      }
      var statusLabel = isCurrent ? 'Current' : (inOtherSlot ? 'In team' : 'Select');
      return '<button type="button" class="search-result picker-unit' + (isCurrent ? ' is-current' : '') + (inOtherSlot ? ' in-team' : '') + '" data-pick-card="' + esc(cid) + '"' + (inOtherSlot ? ' disabled' : '') + '>' +
        art(c, 'picker-thumb') +
        '<span class="picker-copy"><b>' + esc(c.name) + '</b><small>' + esc(c.title || '') + ' · ' + esc(c.rarity || 'UR') + ' ' + esc(c.type || '') + (c.cost ? ' · Cost ' + c.cost : '') + '</small></span>' +
        synHtml +
        '<span class="picker-plus">' + statusLabel + '</span>' +
      '</button>';
    }).join('') || '<div class="synergy-empty">' + (state.box.length ? 'No matching units found.' : 'Your Character Box is empty. Add characters in Character Box first.') + '</div>';

    $$('[data-pick-card]', listEl).forEach(function (btn) {
      btn.onclick = function () {
        var cid = String(btn.dataset.pickCard);
        setSlotIdByKey(kStr, cid);
        activeSlot = null;
        swapSourceSlot = null;
        save();
        renderTeam();
        renderBox();
        closeModal();
        toast('Unit assigned to ' + meta.label + '.', 'ok');
      };
    });
  }

  var searchEl = $('#tb-modal-picker-search');
  if (searchEl) {
    searchEl.oninput = function () { q = this.value; paint(); };
    setTimeout(function () { searchEl.focus(); }, 30);
  }
  if ($('#tb-modal-picker-type')) {
    $('#tb-modal-picker-type').onchange = function () { typeFilter = this.value; paint(); };
  }
  if ($('#tb-modal-picker-cat')) {
    $('#tb-modal-picker-cat').onchange = function () { catFilter = this.value; paint(); };
  }
  $$('[data-picker-scope]').forEach(function (btn) {
    btn.onclick = function () {
      sourceScope = btn.dataset.pickerScope || 'all';
      $$('[data-picker-scope]').forEach(function (b) { b.classList.toggle('active', b === btn); });
      paint();
    };
  });
  var leadOnlyBtn = $('#tb-picker-leaders-only');
  if (leadOnlyBtn) {
    leadOnlyBtn.onclick = function () {
      leadersOnly = !leadersOnly;
      leadOnlyBtn.classList.toggle('active', leadersOnly);
      paint();
    };
  }
  var clearSlotBtn = $('#tb-modal-clear-slot');
  if (clearSlotBtn) {
    clearSlotBtn.onclick = function () {
      setSlotIdByKey(kStr, null);
      save();
      renderTeam();
      renderBox();
      closeModal();
    };
  }
  paint();
}

function openSupportMemoryModal() {
  var q = '';
  var filmFilter = '';
  var memories = typeof DOKKAN_SUPPORT_MEMORIES !== 'undefined' && Array.isArray(DOKKAN_SUPPORT_MEMORIES)
    ? DOKKAN_SUPPORT_MEMORIES
    : [];

  var bodyHtml = '<div class="tb-memory-modal">' +
    '<div class="tb-picker-controls">' +
      '<input id="tb-mem-search" type="search" placeholder="Search Support Memories or categories…">' +
      '<div class="tb-film-filters">' +
        '<button type="button" class="filter-chip active" data-film-filter="">All</button>' +
        '<button type="button" class="filter-chip" data-film-filter="yellow">Yellow</button>' +
        '<button type="button" class="filter-chip" data-film-filter="red">Red</button>' +
        '<button type="button" class="filter-chip" data-film-filter="blue">Blue</button>' +
        '<button type="button" class="filter-chip" data-film-filter="green">Green</button>' +
        '<button type="button" class="filter-chip" data-film-filter="orange">Orange</button>' +
      '</div>' +
    '</div>' +
    '<div class="tb-mem-list" id="tb-mem-list"></div>' +
    '<details class="tb-custom-mem-details"><summary>+ Create custom Support Memory</summary>' +
      '<div class="tb-custom-mem-form">' +
        '<input id="tb-cm-name" placeholder="Memory name (e.g. Father-Son Kamehameha)">' +
        '<select id="tb-cm-film"><option value="yellow">Yellow Film</option><option value="red">Red Film</option><option value="blue">Blue Film</option><option value="green">Green Film</option><option value="orange">Orange Film</option></select>' +
        '<input id="tb-cm-cost" type="number" min="50" max="500" value="150" placeholder="Film cost">' +
        '<input id="tb-cm-effect" placeholder="Effect text (e.g. Allies ATK & DEF +15% for 2 turns)">' +
        '<button type="button" class="btn btn-primary" id="tb-cm-save">Equip custom memory</button>' +
      '</div>' +
    '</details>' +
    '<div class="modal-actions">' +
      (state.supportMemory ? '<button type="button" class="btn btn-quiet" id="tb-mem-clear">Clear Support Memory</button>' : '') +
      '<button type="button" class="btn btn-quiet" data-close>Close</button>' +
    '</div>' +
  '</div>';

  showModal('Choose Support Memory', 'TEAM BUILDER / SUPPORT MEMORY', bodyHtml, true);

  function paint() {
    var listEl = $('#tb-mem-list');
    if (!listEl) return;
    var nq = norm(q);
    var shown = memories.filter(function (m) {
      if (filmFilter && String(m.filmColor || '').toLowerCase() !== filmFilter) return false;
      if (nq && norm([m.name, m.effect, m.condition].join(' ')).indexOf(nq) < 0) return false;
      return true;
    });
    listEl.innerHTML = shown.map(function (m) {
      var active = state.supportMemory && state.supportMemory.id === m.id;
      return '<button type="button" class="tb-mem-option film-' + esc(m.filmColor) + (active ? ' active' : '') + '" data-choose-mem="' + esc(m.id) + '">' +
        '<div class="tb-mem-opt-head"><span class="tb-film-tag film-' + esc(m.filmColor) + '">' + esc(String(m.filmColor).toUpperCase()) + ' FILM</span><span class="tb-film-cost tabular">' + esc(m.filmCost) + ' Film</span></div>' +
        '<b>' + esc(m.name) + '</b>' +
        '<small class="tb-mem-cond">' + esc(m.condition) + '</small>' +
        '<p>' + esc(m.effect) + '</p>' +
      '</button>';
    }).join('') || '<div class="synergy-empty">No matching Support Memories found. Try creating a custom entry below.</div>';

    $$('[data-choose-mem]', listEl).forEach(function (btn) {
      btn.onclick = function () {
        var chosen = memories.find(function (m) { return m.id === btn.dataset.chooseMem; });
        if (!chosen) return;
        state.supportMemory = Object.assign({}, chosen);
        save();
        renderTeam();
        closeModal();
        toast('Equipped Support Memory: ' + chosen.name, 'ok');
      };
    });
  }

  $('#tb-mem-search').oninput = function () { q = this.value; paint(); };
  $$('[data-film-filter]').forEach(function (btn) {
    btn.onclick = function () {
      filmFilter = btn.dataset.filmFilter || '';
      $$('[data-film-filter]').forEach(function (b) { b.classList.toggle('active', b === btn); });
      paint();
    };
  });
  if ($('#tb-cm-save')) {
    $('#tb-cm-save').onclick = function () {
      var name = ($('#tb-cm-name').value || '').trim();
      var effect = ($('#tb-cm-effect').value || '').trim();
      if (!name) { toast('Enter a Support Memory name first.', 'error'); return; }
      state.supportMemory = {
        id: 'custom-' + Date.now(),
        name: name,
        filmColor: $('#tb-cm-film').value || 'yellow',
        filmCost: Number($('#tb-cm-cost').value || 150),
        condition: 'Custom Support Memory',
        effect: effect || 'Custom team support buff',
        custom: true
      };
      save();
      renderTeam();
      closeModal();
      toast('Equipped custom Support Memory.', 'ok');
    };
  }
  if ($('#tb-mem-clear')) {
    $('#tb-mem-clear').onclick = function () {
      state.supportMemory = null;
      save();
      renderTeam();
      closeModal();
    };
  }
  paint();
}

function openMyTeamsModal() {
  function buildHtml() {
    var saved = Array.isArray(state.savedTeams) ? state.savedTeams : [];
    if (!saved.length) {
      return '<div class="synergy-empty">No saved teams yet. Build your squad on the 3×3 board and click <b>Save</b>.</div>' +
        '<div class="modal-actions"><button type="button" class="btn btn-quiet" data-close>Close</button></div>';
    }
    var rows = saved.map(function (t, idx) {
      var modeLabel = t.teamMode === 'clash' ? 'ULTIMATE CLASH' : 'STANDARD';
      var ids = (t.team || []).slice(0, 6);
      var secondId = t.teamMode === 'clash' ? t.subLeader : t.friend;
      var portraitIds = [ids[0], ids[1], ids[4], ids[5], secondId, ids[2], ids[3]];
      var thumbsHtml = portraitIds.map(function (uid) {
        var u = uid ? cardFromState(uid) : null;
        return u ? art(u, 'tb-saved-thumb') : '<span class="tb-saved-empty">·</span>';
      }).join('');
      return '<div class="tb-saved-row">' +
        '<div class="tb-saved-meta">' +
          '<div class="tb-saved-title-row"><b>' + esc(t.name || 'Untitled team') + '</b><span class="tb-saved-mode">' + esc(modeLabel) + '</span>' + (t.supportMemory ? '<span class="tb-saved-mem">' + esc(t.supportMemory.name) + '</span>' : '') + '</div>' +
          '<div class="tb-saved-thumbs">' + thumbsHtml + '</div>' +
        '</div>' +
        '<div class="tb-saved-actions">' +
          '<button type="button" class="btn btn-primary" data-modal-load-team="' + idx + '">Load</button>' +
          '<button type="button" class="btn btn-quiet" data-modal-dup-team="' + idx + '">Duplicate</button>' +
          '<button type="button" class="danger-btn" data-modal-del-team="' + idx + '">Delete</button>' +
        '</div>' +
      '</div>';
    }).join('');
    return '<div class="tb-saved-list">' + rows + '</div>' +
      '<div class="modal-actions"><button type="button" class="btn btn-quiet" data-close>Close</button></div>';
  }

  function paint() {
    showModal('My Saved Teams', 'TEAM BUILDER / SAVED FORMATIONS', buildHtml(), true);
    var root = $('#modal-root');
    $$('[data-modal-load-team]', root).forEach(function (btn) {
      btn.onclick = function () {
        var t = state.savedTeams[Number(btn.dataset.modalLoadTeam)];
        if (!t) return;
        state.team = (t.team || []).slice(0, 6);
        while (state.team.length < 6) state.team.push(null);
        state.friend = t.friend || null;
        state.subLeader = t.subLeader || null;
        state.teamMode = t.teamMode === 'clash' ? 'clash' : 'standard';
        state.supportMemory = t.supportMemory || null;
        state.teamName = t.name || 'Untitled team';
        save();
        renderTeam();
        closeModal();
        toast('Loaded team: ' + state.teamName, 'ok');
      };
    });
    $$('[data-modal-dup-team]', root).forEach(function (btn) {
      btn.onclick = function () {
        var t = state.savedTeams[Number(btn.dataset.modalDupTeam)];
        if (!t) return;
        var clone = JSON.parse(JSON.stringify(t));
        clone.name = (clone.name || 'Untitled team') + ' (Copy)';
        clone.savedAt = new Date().toISOString();
        state.savedTeams.push(clone);
        save();
        renderSavedTeams();
        paint();
        toast('Team duplicated.', 'ok');
      };
    });
    $$('[data-modal-del-team]', root).forEach(function (btn) {
      btn.onclick = function () {
        state.savedTeams.splice(Number(btn.dataset.modalDelTeam), 1);
        save();
        renderSavedTeams();
        paint();
      };
    });
  }
  paint();
}

function renderSavedTeams() {
  var btn = $('#team-my-teams');
  var saved = Array.isArray(state.savedTeams) ? state.savedTeams : [];
  if (btn) {
    btn.textContent = saved.length ? 'My Teams (' + saved.length + ')' : 'My Teams';
  }
}

function renderTeam() {
  var nameInput = $('#team-name-input');
  if (nameInput && document.activeElement !== nameInput) {
    nameInput.value = state.teamName === 'Untitled team' ? '' : (state.teamName || '');
  }
  var mode = state.teamMode === 'clash' ? 'clash' : 'standard';
  $$('[data-team-mode]').forEach(function (btn) {
    var on = btn.dataset.teamMode === mode;
    btn.classList.toggle('active', on);
    btn.setAttribute('aria-pressed', on ? 'true' : 'false');
  });

  var slotsMap = getBoardSlotsMap();
  var leader = slotsMap.r1s1;
  var secondLead = slotsMap.r2s1;
  var slots = $('#team-slots');

  if (slots) {
    slots.classList.add('tb-arena');
    slots.innerHTML =
      '<svg class="tb-link-svg" id="rotation-link-svg" aria-hidden="true"></svg>' +
      '<div class="tb-link-nodes" id="tb-link-nodes"></div>' +
      '<div class="tb-link-tooltip" id="tb-link-tooltip" hidden></div>' +
      '<div class="tb-grid-stage">' +
        '<div class="tb-lane-rails" aria-hidden="true">' +
          '<div class="tb-rail-label rot1">ROTATION 1</div>' +
          '<div class="tb-rail-spacer"></div>' +
          '<div class="tb-rail-label rot2">ROTATION 2</div>' +
        '</div>' +
        '<div class="tb-board-3x3">' +
          slotTileHtml('0', slotsMap.r1s1, leader, secondLead) +
          slotTileHtml('1', slotsMap.r1s2, leader, secondLead) +
          slotTileHtml('4', slotsMap.f1, leader, secondLead) +
          supportMemoryTileHtml() +
          '<div class="tb-center-emblem" aria-hidden="true">' +
            '<div class="tb-emblem-mark">' +
              '<span class="tb-emblem-main">SENZU</span>' +
              '<span class="tb-emblem-sub">COMMAND DECK</span>' +
            '</div>' +
          '</div>' +
          slotTileHtml('5', slotsMap.f2, leader, secondLead) +
          slotTileHtml('lead2', slotsMap.r2s1, leader, secondLead) +
          slotTileHtml('2', slotsMap.r2s2, leader, secondLead) +
          slotTileHtml('3', slotsMap.f3, leader, secondLead) +
        '</div>' +
        '<div class="tb-floater-rail" aria-hidden="true">' +
          '<div class="tb-rail-label floaters">FLOATERS</div>' +
        '</div>' +
      '</div>';

    var memBtn = $('#tb-memory-slot-btn', slots);
    if (memBtn) memBtn.onclick = openSupportMemoryModal;
    var memClear = $('#tb-memory-clear-btn', slots);
    if (memClear) {
      memClear.onclick = function (e) {
        e.stopPropagation();
        state.supportMemory = null;
        save();
        renderTeam();
      };
    }
  }

  var statTeam = $('#stat-team');
  if (statTeam) statTeam.textContent = state.team.filter(Boolean).length;

  renderSavedTeams();
  renderInspectorPanel(slotsMap);
  if (typeof requestAnimationFrame === 'function') {
    requestAnimationFrame(drawRotationSvgLines);
  }
}

function renderPicker() {
  // No-op compatibility hook for callers; unit selection now opens openSlotPickerModal(slotKey)
}
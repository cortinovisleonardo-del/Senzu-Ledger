  function initials(name) {
    return '';
  }

  // Shown on a card whose picture is missing: "Super Saiyan 2 Vegeta" reads as "SV".
  function cardMonogram(name) {
    var words = String(name || '').replace(/\([^)]*\)/g, ' ').match(/[A-Za-z\u00c0-\u024f]+/g) || [];
    if (!words.length) return '?';
    return (words[0][0] + (words.length > 1 ? words[words.length - 1][0] : '')).toUpperCase();
  }

  function palette(c) {
    var t = String((c && c.type) || '').toUpperCase();
    var map = {
      AGL: ['#3f86d8', '#123258'],
      TEQ: ['#3aa564', '#113f25'],
      INT: ['#8f62cf', '#34205a'],
      STR: ['#d9483f', '#571713'],
      PHY: ['#e0912f', '#573410']
    };
    var pair = map[t] || ['#5f7a6b', '#22382c'];
    return ' style="--art-a:' + pair[0] + ';--art-b:' + pair[1] + '"';
  }

  function senzuImgFallback(img, id) {
    if (!img) return;
    var step = Number(img.dataset.fbStep || '0');
    var aid = typeof cardAssetId === 'function' ? cardAssetId(id) : String(id || '').replace(/\d$/, '0');
    var explicitFb = (img.dataset && img.dataset.fallbackUrl) ? String(img.dataset.fallbackUrl).trim() : '';
    var rawTries = [];
    if (/^\d{6,8}$/.test(aid)) {
      var safe = encodeURIComponent(aid);
      rawTries.push('https://cdn.dokkan.fyi/assets/en/character/thumb/card_' + safe + '_thumb/card_' + safe + '_thumb.png');
      rawTries.push('https://cdn.dokkan.fyi/assets/en/character/thumb/card_' + safe + '_thumb/card_' + safe + '_thumb.avif');
      rawTries.push('https://cdn.dokkan.fyi/assets/jp/character/thumb/card_' + safe + '_thumb/card_' + safe + '_thumb.png');
      rawTries.push('https://cdn.dokkan.fyi/assets/jp/character/thumb/card_' + safe + '_thumb/card_' + safe + '_thumb.avif');
      if (explicitFb) rawTries.push(explicitFb);
      rawTries.push('https://cdn.dokkan.fyi/assets/en/character/card/' + safe + '/card_' + safe + '_character.png');
      rawTries.push('https://cdn.dokkan.fyi/assets/jp/character/card/' + safe + '/card_' + safe + '_character.png');
      rawTries.push('https://cdn.dokkan.fyi/assets/en/character/card/' + safe + '/card_' + safe + '_cutin.png');
      rawTries.push('https://cdn.dokkan.fyi/assets/jp/character/card/' + safe + '/card_' + safe + '_cutin.png');
    } else if (explicitFb) {
      rawTries.push(explicitFb);
    }
    var tries = [];
    var seen = {};
    for (var i = 0; i < rawTries.length; i++) {
      var u = String(rawTries[i] || '').trim();
      if (u && !seen[u]) { seen[u] = 1; tries.push(u); }
    }
    while (step < tries.length && tries[step] === img.src) step++;
    if (step < tries.length) {
      img.dataset.fbStep = String(step + 1);
      img.src = tries[step];
      return;
    }
    if (img.parentElement) img.parentElement.classList.remove('has-art');
    img.remove();
  }
  function senzuDossierFallback(img, id) {
    if (!img) return;
    var step = Number(img.dataset.fbStep || '0');
    var aid = typeof cardAssetId === 'function' ? cardAssetId(id) : String(id || '').replace(/\d$/, '0');
    var explicitFb = (img.dataset && img.dataset.fallbackUrl) ? String(img.dataset.fallbackUrl).trim() : '';
    var baseFb = (img.dataset && img.dataset.baseFallbackUrl) ? String(img.dataset.baseFallbackUrl).trim() : '';
    var rawTries = [];
    if (/^\d{6,8}$/.test(aid)) {
      var safe = encodeURIComponent(aid);
      rawTries.push('https://cdn.dokkan.fyi/assets/en/character/card/' + safe + '/card_' + safe + '_character.png');
      rawTries.push('https://cdn.dokkan.fyi/assets/en/character/card/' + safe + '/card_' + safe + '_character.avif');
      rawTries.push('https://cdn.dokkan.fyi/assets/jp/character/card/' + safe + '/card_' + safe + '_character.png');
      rawTries.push('https://cdn.dokkan.fyi/assets/jp/character/card/' + safe + '/card_' + safe + '_character.avif');
      if (explicitFb) rawTries.push(explicitFb);
      rawTries.push('https://cdn.dokkan.fyi/assets/en/character/thumb/card_' + safe + '_thumb/card_' + safe + '_thumb.png');
      rawTries.push('https://cdn.dokkan.fyi/assets/en/character/thumb/card_' + safe + '_thumb/card_' + safe + '_thumb.avif');
      rawTries.push('https://cdn.dokkan.fyi/assets/jp/character/thumb/card_' + safe + '_thumb/card_' + safe + '_thumb.png');
      rawTries.push('https://cdn.dokkan.fyi/assets/jp/character/thumb/card_' + safe + '_thumb/card_' + safe + '_thumb.avif');
      rawTries.push('https://cdn.dokkan.fyi/assets/en/character/card/' + safe + '/card_' + safe + '_cutin.png');
      rawTries.push('https://cdn.dokkan.fyi/assets/jp/character/card/' + safe + '/card_' + safe + '_cutin.png');
    } else if (explicitFb) {
      rawTries.push(explicitFb);
    }
    if (baseFb) rawTries.push(baseFb);
    var tries = [];
    var seen = {};
    for (var i = 0; i < rawTries.length; i++) {
      var u = String(rawTries[i] || '').trim();
      if (u && !seen[u]) { seen[u] = 1; tries.push(u); }
    }
    while (step < tries.length && tries[step] === img.src) step++;
    if (step < tries.length) {
      var nextSrc = tries[step];
      img.dataset.fbStep = String(step + 1);
      var isFullLayer = /_character\.(?:png|avif|webp)|_cutin\.(?:png|avif|webp)/i.test(nextSrc);
      if (!isFullLayer) img.classList.add('is-thumb-fallback');
      else img.classList.remove('is-thumb-fallback');
      img.src = nextSrc;
      return;
    }
    if (img.parentElement) img.parentElement.classList.remove('has-art');
    img.remove();
  }
  if (typeof window !== 'undefined') {
    window.senzuImgFallback = senzuImgFallback;
    window.senzuDossierFallback = senzuDossierFallback;
  }

  function artImgTag(c) {
    if (!c) return '';
    var activeId = typeof getActiveArtId === 'function' ? getActiveArtId(c) : String(c.id || '');
    var src = typeof getActiveThumbUrl === 'function'
      ? getActiveThumbUrl(c)
      : (typeof fixCardImageUrl === 'function' ? fixCardImageUrl(c.imageURL, activeId) : (c.imageURL || ''));
    if (!src) return '';
    var fbAttr = c.fallbackThumb && c.fallbackThumb !== src ? ' data-fallback-url="' + esc(c.fallbackThumb) + '"' : '';
    return '<img src="' + esc(src) + '"' + fbAttr + ' alt="" referrerpolicy="no-referrer" onload="this.parentElement&&this.parentElement.classList.add(\'has-art\')" onerror="window.senzuImgFallback?window.senzuImgFallback(this,\'' + esc(activeId) + '\'):this.remove()">';
  }

  function art(c, cls) {
    var className = cls || 'card-art';
    return '<div class="' + esc(className) + '"' + palette(c) + '>' + artImgTag(c) + '<span class="art-initial" aria-hidden="true">' + esc(cardMonogram(c && c.name)) + '</span></div>';
  }

  function needsWork(c) {
    var target = Number((c && c.targetSA) || maxSA(c));
    return Number((c && c.level) || 1) < maxLevel(c) || Number((c && c.sa) || 1) < target;
  }

  function progress(c) {
    var ml = Math.max(1, maxLevel(c));
    var ms = Math.max(1, Number((c && c.targetSA) || maxSA(c)));
    var lvRatio = Math.min(1, Math.max(0, Number((c && c.level) || 1) / ml));
    var saRatio = Math.min(1, Math.max(0, Number((c && c.sa) || 1) / ms));
    return Math.round(((lvRatio + saRatio) / 2) * 100);
  }

  var RADAR_TYPES = ['AGL', 'TEQ', 'INT', 'STR', 'PHY'];

  // Every owned card is a dot: the slice is its type, the distance from the centre is what is left to train.
  function radarSvg(cards, activeType) {
    var C = 150, R = 136, step = (Math.PI * 2) / RADAR_TYPES.length;
    var at = function (angle, radius) {
      return (C + Math.sin(angle) * radius).toFixed(1) + ' ' + (C - Math.cos(angle) * radius).toFixed(1);
    };
    var dot = cards.length > 200 ? 2.4 : cards.length > 60 ? 3.4 : 5;
    var out = '<svg viewBox="0 0 300 300" role="img" aria-label="Radar of ' + cards.length + ' cards. The nearer a dot is to the centre, the closer that card is to its level and Super Attack targets.">' +
      '<circle class="radar-screen" cx="150" cy="150" r="' + R + '"/>';
    RADAR_TYPES.forEach(function (type, i) {
      out += '<path class="radar-sector type-' + type.toLowerCase() + (activeType === type ? ' is-on' : '') + '" data-radar-type="' + type + '" d="M' + C + ' ' + C + 'L' + at(i * step, R) + 'A' + R + ' ' + R + ' 0 0 1 ' + at((i + 1) * step, R) + 'Z"><title>' + type + '</title></path>';
    });
    out += '<g class="radar-grid"><circle cx="150" cy="150" r="34"/><circle cx="150" cy="150" r="68"/><circle cx="150" cy="150" r="102"/><circle cx="150" cy="150" r="136"/>';
    RADAR_TYPES.forEach(function (_, i) { out += '<path d="M' + C + ' ' + C + 'L' + at(i * step, R) + '"/>'; });
    out += '</g><path class="radar-sweep" d="M150 150L' + at(0, R) + 'A' + R + ' ' + R + ' 0 0 0 ' + at(-0.5, R) + 'Z"/><path class="radar-you" d="M150 142l7 13h-14z"/>';
    RADAR_TYPES.forEach(function (type, i) {
      var group = cards.filter(function (c) { return String(c.type).toUpperCase() === type; });
      group.forEach(function (c, n) {
        var pct = progress(c);
        // Golden-ratio spread keeps neighbours apart without randomness, so dots hold still between renders.
        var angle = i * step + step * (0.1 + 0.8 * ((n * 0.618034 + 0.31) % 1));
        var xy = at(angle, 24 + (R - 34) * (1 - pct / 100)).split(' ');
        out += '<circle class="radar-blip' + (needsWork(c) ? '' : ' is-ready') + (activeType && activeType !== type ? ' is-dim' : '') + '" data-card-id="' + esc(c.id) + '" cx="' + xy[0] + '" cy="' + xy[1] + '" r="' + dot + '"><title>' + esc(c.name) + ', ' + pct + '% trained</title></circle>';
      });
    });
    // An empty radar shows what one is for.
    if (!cards.length) [[78, 92], [206, 70], [236, 168], [176, 226], [84, 210], [122, 48], [54, 150]].forEach(function (p, i) { out += ballSvg(i + 1, p[0], p[1], 13); });
    return out + '</svg>';
  }

  function renderStats() {
    var total = state.box.length;
    var work = state.box.filter(needsWork).length;
    var set = function (sel, text) { var el = $(sel); if (el) el.textContent = text; };
    set('#nav-box-count', total);
    set('#stat-cards', total);
    set('#stat-cards-label', total === 1 ? 'card in your box' : 'cards in your box');
    set('#stat-ready', total - work);
    set('#stat-work', work);
    var activeType = (state.filters || {}).type || '';
    RADAR_TYPES.forEach(function (type) {
      set('#type-count-' + type.toLowerCase(), state.box.filter(function (c) { return String(c.type).toUpperCase() === type; }).length);
    });
    var radar = $('#box-radar');
    if (radar) radar.innerHTML = radarSvg(state.box, activeType);
    var showcase = $('#box-showcase');
    if (showcase) {
      var rank = function (c) { return ['SR', 'SSR', 'UR', 'LR'].indexOf(String(c.rarity).toUpperCase()) * 1000 + progress(c); };
      showcase.innerHTML = state.box.slice().sort(function (a, b) { return rank(b) - rank(a); }).slice(0, 3).map(function (c) { return art(c); }).join('');
    }
  }

  var VIEW_TITLES = {
    box: 'Box', team: 'Team', training: 'Training', events: 'Events', banners: 'Summons', news: 'News'
  };

  // One Dragon Ball per page, one to six stars.
  var STARS = [[], [[0, 0]], [[-7, 0], [7, 0]], [[0, -7], [-7, 5], [7, 5]], [[-6, -6], [6, -6], [-6, 6], [6, 6]], [[0, 0], [-8, -7], [8, -7], [-8, 7], [8, 7]], [[-7, -8], [7, -8], [-9, 1], [9, 1], [-5, 10], [5, 10]], [[0, 0], [-7, -9], [7, -9], [-11, 1], [11, 1], [-6, 10], [6, 10]]];
  function ballSvg(stars, x, y, r) {
    var k = r / 24;
    return '<g class="dragon-ball" transform="translate(' + x + ' ' + y + ') scale(' + k + ')"><circle class="ball-body" r="24"/><path class="ball-shade" d="M-21 11A24 24 0 0 0 23 -6 26 26 0 0 1 -21 11Z"/>' +
      STARS[stars].map(function (p) { return '<path class="ball-star" transform="translate(' + p[0] + ' ' + p[1] + ')" d="M0-5 1.2-1.6 4.8-1.6 1.9.6 3 4 0 1.9-3 4-1.9.6-4.8-1.6-1.2-1.6Z"/>'; }).join('') +
      '<ellipse class="ball-shine" cx="-9" cy="-13" rx="7" ry="4" transform="rotate(-32 -9 -13)"/></g>';
  }

  function setView(view) {
    var validViews = ['box', 'team', 'training', 'events', 'banners', 'news'];
    var next = validViews.indexOf(view) !== -1 ? view : 'box';
    if (next !== activeView && typeof window !== 'undefined' && window.scrollTo) window.scrollTo(0, 0);
    activeView = next;
    state.view = next;
    $$('.nav-item[data-view]').forEach(function (btn) {
      btn.classList.toggle('active', btn.dataset.view === next);
      if (btn.setAttribute) btn.setAttribute('aria-current', btn.dataset.view === next ? 'page' : 'false');
    });
    $$('.view').forEach(function (panel) {
      panel.classList.toggle('active', panel.id === 'view-' + next);
    });
    var crumb = $('#crumb-current');
    if (crumb) crumb.textContent = VIEW_TITLES[next];
    var ball = $('#page-ball');
    if (ball) ball.innerHTML = '<svg viewBox="-25 -25 50 50">' + ballSvg(validViews.indexOf(next) + 1, 0, 0, 24) + '</svg>';
    if (typeof document !== 'undefined') {
      document.title = VIEW_TITLES[next] + ' · Senzu Ledger';
      document.documentElement.dataset.view = next;
    }
    if (typeof location !== 'undefined' && location.hash !== '#' + next) {
      // A browser only lets a page close its own tab while the tab has no history, and Quit in the Windows app closes it.
      if (inWindowsApp) history.replaceState(null, '', location.pathname + location.search + '#' + next);
      else location.hash = next;
    }
    if (next === 'team') renderTeam();
    else if (next === 'training') renderTraining();
    else if (next === 'box' && typeof renderEndingSoon === 'function') renderEndingSoon();
    else if (next === 'events' && typeof renderEventsView === 'function') renderEventsView();
    else if (next === 'banners' && typeof renderBannersView === 'function') renderBannersView();
    else if (next === 'news' && typeof renderNewsView === 'function') renderNewsView();
    else renderBox();
  }

  function renderBox() {
    var grid = $('#card-grid');
    var empty = $('#box-empty');
    if (!grid || !empty) return;

    var searchEl = $('#box-search');
    var sortEl = $('#box-sort');
    var query = norm(searchEl ? searchEl.value : '');
    var sortBy = sortEl ? sortEl.value : 'name';
    var f = state.filters || {};

    ['class', 'progress'].forEach(function (k) {
      var sel = $('#filter-' + k);
      if (sel && sel.value !== (f[k] || '')) sel.value = f[k] || '';
    });
    $$('[data-filter-type]').forEach(function (btn) {
      var isOn = (f.type || '') === (btn.dataset.filterType || '');
      btn.classList.toggle('active', isOn);
      btn.setAttribute('aria-pressed', isOn ? 'true' : 'false');
    });
    $$('[data-filter-rarity]').forEach(function (btn) {
      var isOn = (f.rarity || '') === (btn.dataset.filterRarity || '');
      btn.classList.toggle('active', isOn);
      btn.setAttribute('aria-pressed', isOn ? 'true' : 'false');
    });
    $$('.view-toggle button[data-layout]').forEach(function (btn) {
      var isSel = (state.layout || 'grid') === btn.dataset.layout;
      btn.classList.toggle('selected', isSel);
      btn.setAttribute('aria-pressed', isSel ? 'true' : 'false');
    });

    var activeFilters = ['type', 'class', 'rarity', 'progress'].filter(function (k) {
      return Boolean(f[k]);
    }).length;
    var clearBtn = $('#filter-clear');
    if (clearBtn) clearBtn.hidden = activeFilters === 0;

    var filtered = state.box.filter(function (c) {
      if (query) {
        if (typeof matchesNameOrTitle === 'function') {
          if (!matchesNameOrTitle(c, query)) return false;
        } else {
          var hay = norm([c.name, c.title].join(' '));
          if (hay.indexOf(query) < 0) return false;
        }
      }
      if (f.type && String(c.type || '').toUpperCase() !== f.type) return false;
      if (f.class && String(c.unitClass || '').toLowerCase() !== String(f.class).toLowerCase()) return false;
      if (f.rarity && String(c.rarity || '').toUpperCase() !== f.rarity) return false;
      if (f.progress === 'work' && !needsWork(c)) return false;
      if (f.progress === 'ready' && needsWork(c)) return false;
      if (f.progress === 'sa' && Number(c.sa || 1) >= Number(c.targetSA || maxSA(c))) return false;
      return true;
    });

    var rarityRank = { LR: 0, UR: 1, SSR: 2, SR: 3, R: 4, N: 5 };
    filtered.sort(function (a, b) {
      if (sortBy === 'type') {
        return String(a.type || '').localeCompare(String(b.type || '')) || String(a.name || '').localeCompare(String(b.name || ''));
      }
      if (sortBy === 'rarity') {
        var ra = Object.prototype.hasOwnProperty.call(rarityRank, String(a.rarity || '').toUpperCase()) ? rarityRank[String(a.rarity || '').toUpperCase()] : 9;
        var rb = Object.prototype.hasOwnProperty.call(rarityRank, String(b.rarity || '').toUpperCase()) ? rarityRank[String(b.rarity || '').toUpperCase()] : 9;
        return ra - rb || String(a.name || '').localeCompare(String(b.name || ''));
      }
      if (sortBy === 'progress') {
        return progress(a) - progress(b) || String(a.name || '').localeCompare(String(b.name || ''));
      }
      return String(a.name || '').localeCompare(String(b.name || ''));
    });

    var countEl = $('#results-count');
    var subEl = $('#results-sub');
    if (countEl) countEl.textContent = filtered.length + ' card' + (filtered.length === 1 ? '' : 's');
    if (subEl) {
      subEl.textContent = state.box.length !== filtered.length
        ? 'of ' + state.box.length
        : '';
    }

    var layout = (state.layout === 'list' || state.layout === 'compact') ? state.layout : 'grid';
    grid.classList.toggle('list-layout', layout === 'list');
    grid.classList.toggle('compact-layout', layout === 'compact');

    var view = $('#view-box');
    if (view) view.classList.toggle('is-empty', !state.box.length);
    if (!state.box.length) {
      grid.innerHTML = '';
      empty.classList.add('show');
      return;
    }

    empty.classList.remove('show');
    if (!filtered.length) {
      grid.innerHTML = '<div class="synergy-empty"><b>No cards match.</b><p>Try another name, or reset the filters.</p></div>';
      return;
    }

    grid.innerHTML = filtered.map(function (c) {
      var target = Number(c.targetSA || maxSA(c));
      var pct = progress(c);
      var ready = !needsWork(c);
      var rUp = String(c.rarity || 'UR').toUpperCase();
      var tUp = String(c.type || 'UNIT').toUpperCase();
      var ezaBadge = c.hasEza ? '<span class="card-eza">' + esc(c.ezaStage === 'SEZA' ? 'SEZA' : 'EZA') + '</span>' : '';
      var altBadge = (c.altArt && c.altArt.id)
        ? '<span class="card-alt-badge' + (c.useAltArt ? ' is-on' : '') + '" title="' + (c.useAltArt ? 'Alternate art on' : 'Has alternate art') + '">Alt</span>'
        : '';
      var img = artImgTag(c);
      var levels = '<span>Lv <b>' + esc(c.level) + '</b>/' + maxLevel(c) + '</span><span>SA <b>' + esc(c.sa) + '</b>/' + target + '</span>';
      var hipo = '<span class="card-hipo">Potential <b>' + Number(c.potential || 0) + '%</b></span>';
      return '<button type="button" class="character-card type-' + esc(tUp.toLowerCase()) + '" data-card-id="' + esc(c.id) + '" data-rarity="' + esc(rUp) + '" data-ready="' + (ready ? 'true' : 'false') + '">' +
        '<div class="card-art"' + palette(c) + '>' +
          img +
          '<span class="art-initial" aria-hidden="true">' + esc(cardMonogram(c.name)) + '</span>' +
          '<span class="card-rarity rarity-' + esc(rUp.toLowerCase()) + '">' + esc(rUp) + '</span>' +
          ezaBadge +
          altBadge +
          (ready ? '<span class="card-ready">Ready</span>' : '') +
        '</div>' +
        '<div class="card-body">' +
          '<div class="card-type-line"><b>' + esc(tUp) + '</b> ' + esc(c.unitClass || '') + '</div>' +
          '<div class="card-name">' + esc(c.name) + '</div>' +
          '<div class="card-title">' + esc(c.title || '') + '</div>' +
          '<div class="card-meta tabular">' + levels + (layout === 'list' ? hipo : '') + '</div>' +
          '<div class="progress-mini' + (ready ? ' is-max' : '') + '"><i style="width:' + pct + '%"></i></div>' +
        '</div>' +
      '</button>';
    }).join('') + '<button type="button" class="card-card-add" id="grid-add">' + icon('plus') + '<span>Add a card</span></button>';
  }


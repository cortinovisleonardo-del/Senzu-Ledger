  function initials(name) {
    return '';
  }

  function palette(c) {
    var t = String((c && c.type) || '').toUpperCase();
    var map = {
      AGL: ['#4f8eff', '#1c355c'],
      TEQ: ['#54d29b', '#183b32'],
      INT: ['#a97eff', '#2e214d'],
      STR: ['#ff7171', '#481d25'],
      PHY: ['#f4bd55', '#42331a']
    };
    var pair = map[t] || ['#536da0', '#233b5b'];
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
    return '<div class="' + esc(className) + '"' + palette(c) + '>' + artImgTag(c) + '<span class="art-initial" aria-hidden="true"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.6" opacity="0.4"><circle cx="12" cy="8" r="4"/><path d="M6 20v-2a6 6 0 0 1 12 0v2"/></svg></span></div>';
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

  function renderStats() {
    var total = state.box.length;
    var work = state.box.filter(needsWork).length;
    var ready = Math.max(0, total - work);
    var teamCount = state.team.filter(Boolean).length;
    var el;
    if ((el = $('#stat-cards'))) el.textContent = total;
    if ((el = $('#nav-box-count'))) el.textContent = total;
    if ((el = $('#stat-ready'))) el.textContent = ready;
    if ((el = $('#stat-work'))) el.textContent = work;
    if ((el = $('#stat-team'))) el.textContent = teamCount;
  }

  function setView(view) {
    var validViews = ['box', 'team', 'training', 'events', 'banners', 'news'];
    var next = validViews.indexOf(view) !== -1 ? view : 'box';
    activeView = next;
    state.view = next;
    $$('.nav-item[data-view]').forEach(function (btn) {
      btn.classList.toggle('active', btn.dataset.view === next);
    });
    $$('.view').forEach(function (panel) {
      panel.classList.toggle('active', panel.id === 'view-' + next);
    });
    var crumb = $('#crumb-current');
    if (crumb) {
      var crumbMap = {
        box: 'CHARACTER BOX',
        team: 'TEAM BUILDER',
        training: 'TRAINING LAB',
        events: 'EVENTS & CHEAT SHEETS',
        banners: 'BANNERS & SUMMONS',
        news: 'NEWS & SCHEDULE'
      };
      crumb.textContent = crumbMap[next] || 'CHARACTER BOX';
    }
    if (next === 'team') renderTeam();
    else if (next === 'training') renderTraining();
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
        ? '· filtered from ' + state.box.length + ' in box'
        : '· click any card to inspect kit & awakening';
    }

    var layout = (state.layout === 'list' || state.layout === 'compact') ? state.layout : 'grid';
    grid.classList.toggle('list-layout', layout === 'list');
    grid.classList.toggle('compact-layout', layout === 'compact');

    if (!state.box.length) {
      grid.innerHTML = '';
      empty.classList.add('show');
      return;
    }

    empty.classList.remove('show');
    if (!filtered.length) {
      grid.innerHTML = '<div class="synergy-empty" style="grid-column:1/-1">No cards in your box match the current search or filters.</div>';
      return;
    }

    grid.innerHTML = filtered.map(function (c) {
      var target = Number(c.targetSA || maxSA(c));
      var pct = progress(c);
      var ready = !needsWork(c);
      var rUp = String(c.rarity || 'UR').toUpperCase();
      var tUp = String(c.type || 'UNIT').toUpperCase();
      var cLow = String(c.unitClass || 'Super').toLowerCase();
      var ezaBadge = c.hasEza ? '<span class="card-eza">' + esc(c.ezaStage === 'SEZA' ? 'SEZA' : 'EZA') + '</span>' : '';
      var altBadge = (c.altArt && c.altArt.id)
        ? '<span class="card-alt-badge' + (c.useAltArt ? ' is-on' : '') + '" title="' + (c.useAltArt ? 'Alternate Art active' : 'Alternate Art available') + '">ALT</span>'
        : '';
      var img = artImgTag(c);
      var statusIcons = (layout === 'grid' && typeof getCardStatusIcons === 'function') ? getCardStatusIcons(c).slice(0, 4) : [];
      var statusStrip = statusIcons.length
        ? '<span class="card-art-status-bar">' + statusIcons.map(function (st) {
            return '<img src="' + esc(st.icon) + '" alt="' + esc(st.label) + '" title="' + esc(st.label) + '" loading="lazy">';
          }).join('') + '</span>'
        : '';
      var potPct = Number(c.potential || 0);
      var listMeta = layout === 'list'
        ? '<span><b>' + esc(rUp) + ' ' + esc(tUp) + '</b></span>' +
          (c.hasEza ? '<span><b>' + esc(c.ezaStage === 'SEZA' ? 'SEZA' : 'EZA') + '</b></span>' : '') +
          ((c.altArt && c.altArt.id) ? '<span class="list-alt-tag' + (c.useAltArt ? ' is-on' : '') + '">ALT</span>' : '') +
          '<span>LV <b>' + esc(c.level) + '/' + maxLevel(c) + '</b></span>' +
          '<span>SA <b>' + esc(c.sa) + '/' + target + '</b></span>' +
          '<span>HiPo <b>' + potPct + '%</b></span>'
        : '<span>LV <b>' + esc(c.level) + '/' + maxLevel(c) + '</b></span><span>SA <b>' + esc(c.sa) + '/' + target + '</b></span>' + (potPct ? '<span class="card-hipo">' + potPct + '%</span>' : '');
      return '<button type="button" class="character-card" data-card-id="' + esc(c.id) + '" data-rarity="' + esc(rUp) + '" data-type="' + esc(tUp) + '" data-class="' + esc(cLow) + '" data-ready="' + (ready ? 'true' : 'false') + '">' +
        '<div class="card-art"' + palette(c) + '>' +
          '<span class="card-type type-' + esc(tUp.toLowerCase()) + '">' + esc(c.type || 'UNIT') + '</span>' +
          '<span class="card-rarity rarity-' + esc(rUp.toLowerCase()) + '">' + esc(c.rarity || 'UR') + '</span>' +
          ezaBadge +
          altBadge +
          statusStrip +
          img +
          '<span class="art-initial" aria-hidden="true"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.6" opacity="0.35"><circle cx="12" cy="8" r="4"/><path d="M6 20v-2a6 6 0 0 1 12 0v2"/></svg></span>' +
        '</div>' +
        '<div class="card-body">' +
          '<div class="card-title" title="' + esc(c.title || 'Character card') + '">' + esc(c.title || 'Character card') + '</div>' +
          '<div class="card-name" title="' + esc(c.name) + '">' + esc(c.name) + '</div>' +
          '<div class="card-meta tabular">' + listMeta + '</div>' +
          '<div class="progress-mini' + (pct >= 100 ? ' is-max' : '') + '"><i style="width:' + pct + '%"></i></div>' +
        '</div>' +
      '</button>';
    }).join('') + '<button type="button" class="card-card-add" id="grid-add"><div><b>+</b><span>Summon / Add unit</span></div></button>';
  }


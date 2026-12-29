import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const bundlePath = path.resolve(process.cwd(), 'public/js/senzu-ledger.bundle.js');

test('senzu-ledger.bundle.js has valid JavaScript syntax', () => {
  const code = fs.readFileSync(bundlePath, 'utf8');
  assert.doesNotThrow(() => new Function(code));
});

test('senzu-ledger.bundle.js defines all required 02-box-and-details functions', () => {
  const code = fs.readFileSync(bundlePath, 'utf8');
  for (const fn of [
    'initials',
    'palette',
    'art',
    'needsWork',
    'progress',
    'renderStats',
    'setView',
    'renderBox',
  ]) {
    assert.match(code, new RegExp(`function\\s+${fn}\\s*\\(`), `Missing function ${fn}`);
  }
});

test('02-box-and-details helpers compute initials, progress, needsWork, palette, and art correctly', () => {
  const boxDetailsCode = fs.readFileSync(
    path.resolve(process.cwd(), 'public/js/02-box-and-details.js'),
    'utf8',
  );
  const esc = (v: unknown) =>
    String(v == null ? '' : v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));
  const maxLevel = (c: { maxLevel?: number; rarity?: string }) =>
    Number(c.maxLevel || (String(c.rarity).toUpperCase() === 'LR' ? 150 : 120));
  const maxSA = (c: { maxSALevel?: number; rarity?: string }) =>
    Number(c.maxSALevel || (String(c.rarity).toUpperCase() === 'LR' ? 20 : 10));

  const factory = new Function(
    'esc',
    'maxLevel',
    'maxSA',
    'norm',
    'state',
    'activeView',
    'renderTeam',
    'renderTraining',
    '$',
    '$$',
    `${boxDetailsCode}\nreturn { initials, palette, art, needsWork, progress };`,
  );
  const helpers = factory(
    esc,
    maxLevel,
    maxSA,
    (v: unknown) => String(v || '').toLowerCase(),
    { box: [], team: [] },
    'box',
    () => {},
    () => {},
    () => null,
    () => [],
  );

  assert.equal(helpers.initials('Super Saiyan Goku'), '');
  assert.equal(helpers.initials('Vegeta'), '');
  assert.equal(helpers.needsWork({ rarity: 'UR', level: 100, sa: 10 }), true);
  assert.equal(helpers.needsWork({ rarity: 'UR', level: 120, sa: 10 }), false);
  assert.equal(helpers.progress({ rarity: 'UR', level: 120, sa: 10 }), 100);
  assert.equal(helpers.progress({ rarity: 'UR', level: 60, sa: 5 }), 50);
  assert.match(helpers.palette({ type: 'STR' }), /--art-a:#d9483f/);
  assert.match(helpers.art({ name: 'Goku', type: 'AGL' }, 'slot-art'), /class="slot-art"/);
});

test('openImport mounts scanPanel before querying live-scan elements and renderSearchResults guards null', () => {
  const bundle = fs.readFileSync(bundlePath, 'utf8');
  const mountIdx = bundle.indexOf("$('#import-preview').before(scanPanel)");
  const queryIdx = bundle.indexOf("$('#live-scan-stop').after(captureButton)");
  assert.ok(mountIdx > 0 && queryIdx > 0 && mountIdx < queryIdx);
  assert.match(bundle, /function renderSearchResults\(q\)\s*\{\s*var resultsEl=\$\('#catalog-results'\);\s*if\(!resultsEl\)return;/);
});

test('senzu-ledger.bundle.js has no mojibake sequences and uses PNG cursor skins', () => {
  const bundle = fs.readFileSync(bundlePath, 'utf8');
  assert.equal(/(?:Ã.|Â.|â€.|âœ.|â†.|âŒ.|ï¼.|[\u0080-\u009f])/.test(bundle), false);
  assert.doesNotMatch(bundle, /data:image\/svg\+xml/);
  assert.match(bundle, /url\("\s*'\s*\+\s*(?:file|resolved)\s*\+\s*'\s*"\)\s*3\s*2,\s*auto/);
  for (const file of [
    'SenzuPointer.png',
    'SenzuPointer-CapsuleBlue.png',
    'SenzuPointer-NamekGreen.png',
    'SenzuPointer-SaiyanGold.png',
    'SenzuPointer-FriezaPurple.png',
    'SenzuPointer-MajinPink.png',
    'SenzuPointer-KaiTeal.png',
  ]) {
    assert.ok(fs.existsSync(path.resolve(process.cwd(), 'public', file)), `Missing cursor image ${file}`);
  }
});

function loadStateAndCatalogHelpers() {
  const src01 = fs.readFileSync(path.resolve(process.cwd(), 'public/js/01-state-and-catalog.js'), 'utf8');
  const src04a = fs.readFileSync(path.resolve(process.cwd(), 'public/js/04a-add-and-catalog.js'), 'utf8');
  const stripIifeHead = src01.replace(/^\s*\/\*[\s\S]*?\*\/\s*\(function\s*\(\)\s*\{\s*'use strict';/, '');
  const storageStub = { getItem: () => null, setItem: () => {} };
  const docStub = {
    documentElement: { style: { setProperty: () => {} } },
    getElementById: () => null,
    querySelector: () => null,
    querySelectorAll: () => [],
    visibilityState: 'hidden',
  };
  const winStub: Record<string, unknown> = {
    location: { search: '', pathname: '/', hash: '', protocol: 'http:' },
    history: { replaceState: () => {} },
    setInterval: () => 0,
  };
  const factory = new Function(
    'window',
    'document',
    'localStorage',
    'fetch',
    'URLSearchParams',
    'AbortSignal',
    `var senzuCatalogHeartbeat = 1;\n${stripIifeHead}\n${src04a}\nreturn { state, window, resolveLocalAsset, hydrateFromPortableSeed, extractDirectFYIId, cardAssetId, cardThumbUrl, cardCutinUrl, fixCardImageUrl, matchesNameOrTitle, getCardAnimationTags, getCardStatusIcons, dokkanStatusIconUrl, getCardAwakeningArts, getAvailableEzaTiers, resolveStageKit, computePairSynergy, extractSupportPassive, findCompatibleBoxUnits, persistedState, markdownClean, parsePublicFYICard, typed, altArtSignature, getActiveArtId, getActiveThumbUrl, mergeAltArtPair, mergeAltArtList, enrichBoxFromCatalog, DOKKAN_SUPPORT_MEMORIES, getEffectiveSecondLeaderId, activeLeaderSkillText, parseLeaderSkillClauses, evaluateLeaderSkillOnUnit, evaluateSlotLeaderBuffs, computeAllRotationTurns, computeTeamSynergyBreakdown };`,
  );
  return factory(winStub, docStub, storageStub, async () => ({ ok: false }), URLSearchParams, AbortSignal);
}

test('card asset URLs normalize to 0-ending resource IDs and repair broken cutin URLs', () => {
  const h = loadStateAndCatalogHelpers();
  assert.equal(h.cardAssetId('1034871'), '1034870');
  assert.equal(h.cardAssetId('4034751'), '4034750');
  assert.equal(
    h.cardThumbUrl('1034871'),
    'https://cdn.dokkan.fyi/assets/en/character/thumb/card_1034870_thumb/card_1034870_thumb.png',
  );
  assert.equal(
    h.fixCardImageUrl('https://cdn.dokkan.fyi/assets/en/character/card/1034871/card_1034871_cutin.png', '1034871'),
    'https://cdn.dokkan.fyi/assets/en/character/thumb/card_1034870_thumb/card_1034870_thumb.png',
  );
  assert.equal(
    h.fixCardImageUrl('https://cdn.dokkan.fyi/assets/en/character/thumb/card_1034591_thumb/card_1034591_thumb.avif', '1034591'),
    'https://cdn.dokkan.fyi/assets/en/character/thumb/card_1034590_thumb/card_1034590_thumb.png',
  );
});

test('matchesNameOrTitle matches name and title tokens only and ignores kit text or IDs', () => {
  const h = loadStateAndCatalogHelpers();
  const card = {
    id: '1034871',
    name: 'Super Saiyan Goku',
    title: 'Lurking Abnormality',
    passive: 'Damage reduction rate 50% and changes Rainbow Ki Spheres',
    categories: ['Time Travelers', 'Pure Saiyans'],
  };
  assert.equal(h.matchesNameOrTitle(card, 'goku'), true);
  assert.equal(h.matchesNameOrTitle(card, 'lurking'), true);
  assert.equal(h.matchesNameOrTitle(card, 'abnormality goku'), true);
  assert.equal(h.matchesNameOrTitle(card, 'damage reduction'), false);
  assert.equal(h.matchesNameOrTitle(card, 'rainbow ki sphere'), false);
  assert.equal(h.matchesNameOrTitle(card, 'time travelers'), false);
  assert.equal(h.matchesNameOrTitle(card, '1034871'), false);
});

test('parsePublicFYICard parses multi-line titles, cleans icon tokens, and builds complete animation tags', () => {
  const h = loadStateAndCatalogHelpers();

  const fusedMd = [
    '# [Fused Fighting Force] Super Saiyan Goku (Angel) & ',
    'Super Saiyan Vegeta (Angel)',
    '',
    '- Page: https://dokkan.fyi/characters/1034741',
    '- Rarity and Type: LR Super PHY',
    '- Cost: 77',
    '- Max Level: 150',
    '- Max Super Attack Level: 20',
    '## Stats',
    '| Stat | Base | Max |',
    '| --- | --- | --- |',
    '| HP | 5808 | 16263 |',
    '## Leader Skill',
    '"Fusion" Category Ki +3',
    '## Super Attacks',
    '- **Kamehameha & Big Bang Attack** (12 Ki, Normal): Causes colossal damage to enemy',
    '- **Kamehameha & Final Flash** (18 Ki, Ultra): Raises ATK for 1 turn and causes mega-colossal damage to enemy',
    '## Passive Skill',
    '**Invincible Duo**',
    '*Basic effect(s)*',
    '- ATK & DEF 300%![up_g](https://cdn.dokkan.fyi/assets/en/layout/en/image/battle/skill_dialog/passive_skill_dialog_arrow01.png)',
    '- Extreme Class enemies\' ATK & DEF 30%![down_y](https://cdn.dokkan.fyi/assets/en/layout/en/image/battle/skill_dialog/passive_skill_dialog_arrow03.png)',
  ].join('\n');

  const parsedFused = h.parsePublicFYICard(
    '1034741',
    fusedMd,
    'https://cdn.dokkan.fyi/assets/en/character/card/1034741/card_1034741_cutin.png',
  );
  assert.equal(parsedFused.name, 'Super Saiyan Goku (Angel) & Super Saiyan Vegeta (Angel)');
  assert.equal(parsedFused.title, 'Fused Fighting Force');
  assert.equal(
    parsedFused.imageURL,
    'https://cdn.dokkan.fyi/assets/en/character/thumb/card_1034740_thumb/card_1034740_thumb.png',
  );
  assert.doesNotMatch(parsedFused.passive, /up_g|down_y/);
  assert.match(parsedFused.passive, /300% \u2191/);
  assert.match(parsedFused.passive, /30% \u2193/);
  const fusedTags = h.getCardAnimationTags(parsedFused);
  assert.deepEqual(fusedTags, ['SUPER ATTACK', 'ULTRA SUPER']);

  const trunksMd = [
    '# [Shifting Fate] Super Saiyan Trunks (Teen)',
    '',
    '- Rarity and Type: LR Super AGL',
    '## Super Attacks',
    '- **Burning Attack** (12 Ki, Normal): Causes colossal damage',
    '- **Shining Sword Attack** (18 Ki, Ultra): Causes mega-colossal damage',
    '## Passive Skill',
    '*Activates the Entrance Animation when 3 or more allies are on the team*',
    '- ![once](https://cdn.dokkan.fyi/once.png)![forever](https://cdn.dokkan.fyi/forever.png)Ki +3',
    '## Standby Skill',
    '**Enters Standby Mode**',
    'Stands by for 5 turns.',
    'Condition: HP 60% or less.',
    '## Finish Effects',
    '**Super Saiyan Duo**',
    'Raises ATK by 10% per charge count.',
  ].join('\n');

  const parsedTrunks = h.parsePublicFYICard('1034591', trunksMd);
  assert.doesNotMatch(parsedTrunks.passive, /\bonce\b|\bforever\b/);
  assert.deepEqual(h.getCardAnimationTags(parsedTrunks), [
    'INTRO',
    'SUPER ATTACK',
    'ULTRA SUPER',
    'STANDBY',
    'FINISH',
  ]);

  const unitSaMd = [
    '# [Counterattack of Light] Super Saiyan Trunks (Teen)',
    '',
    '- Rarity and Type: UR Super STR',
    '## Super Attacks',
    '- **Burning Attack** (12 Ki, Normal): Causes supreme damage',
    '- **Double Masenko** (12 Ki, Unit): Causes immense damage',
    '## Passive Skill',
    '- ATK & DEF 200%![up_g](https://cdn.dokkan.fyi/arrow.png)',
    '## Extreme Z-Awakening',
    '### Super Attacks',
    '- **Burning Attack (Extreme)** (12 Ki, Normal): Causes supreme damage',
    '- **Double Masenko (Extreme)** (12 Ki, Unit): Causes immense damage',
  ].join('\n');
  const parsedUnitSa = h.parsePublicFYICard('1021721', unitSaMd);
  assert.deepEqual(h.getCardAnimationTags(parsedUnitSa), ['SUPER ATTACK', 'UNIT SUPER']);

  const multiMechanic = h.typed({
    id: '1030431',
    name: 'Super Saiyan Goku & Super Saiyan Vegeta (Angel)',
    superAttack: 'Kamehameha (12 Ki, Normal)',
    ultraSuperAttack: 'Big Bang (18 Ki, Ultra)',
    passive: 'Meets up and can perform Reversible Exchange. Revives with 50% HP when KO. Counters with tremendous power. Turning into Giant Ape.',
    activeSkill: 'Creates the Domain "Infinite Sanctuary" for 5 turns',
    hasKoScreen: true,
  });
  const tags = h.getCardAnimationTags(multiMechanic);
  for (const expected of [
    'SUPER ATTACK',
    'ULTRA SUPER',
    'ACTIVE',
    'DOMAIN',
    'REVIVAL',
    'COUNTER',
    'GIANT FORM',
    'EXCHANGE',
    'KO SCREEN',
  ]) {
    assert.ok(tags.includes(expected), `Expected tag ${expected} in ${tags.join(', ')}`);
  }
});

test('getCardAwakeningArts synthesizes SSR, UR, LR progression for LR units', () => {
  const h = loadStateAndCatalogHelpers();
  const card = h.typed({
    id: '1027291',
    name: 'Super Saiyan Trunks (Teen)',
    title: 'Future Hope',
    rarity: 'LR',
    imageURL: 'https://cdn.dokkan.fyi/assets/en/character/card/1027291/card_1027291_cutin.png',
  });
  const stages = h.getCardAwakeningArts(card);
  const rarities = stages.map((s: { rarity: string }) => s.rarity);
  assert.ok(rarities.includes('SSR'), 'Should include SSR stage');
  assert.ok(rarities.includes('UR'), 'Should include UR stage');
  assert.ok(rarities.includes('LR'), 'Should include LR stage');
});

test('detectCardChances correctly detects Dokkan chance percentages from passive text', () => {
  const synergyCode = fs.readFileSync(path.resolve(process.cwd(), 'public/js/03-team-and-synergy.js'), 'utf8');
  const factory = new Function(
    `var esc = (v) => v;\n${synergyCode}\nreturn { detectCardChances };`,
  );
  const { detectCardChances } = factory();

  const unit = {
    name: 'Super Saiyan Trunks (Future)',
    passive: 'Great chance of evading enemy attacks; high chance of launching an additional Super Attack; reduces damage received by 50%.',
    superAttack: 'Causes colossal damage with a medium chance of stunning the enemy.',
    hasGuard: true,
  };

  const res = detectCardChances(unit);
  const matchedTiers = res.activeMatches.map((m: { tier: string }) => m.tier);
  assert.ok(matchedTiers.includes('Great chance'), 'Should detect Great chance (70% dodge)');
  assert.ok(matchedTiers.includes('High chance'), 'Should detect High chance (50% additional)');
  assert.ok(matchedTiers.includes('Medium chance'), 'Should detect Medium chance (30% stun)');

  const greatMatch = res.activeMatches.find((m: { tier: string }) => m.tier === 'Great chance');
  assert.equal(greatMatch.pct, '70%');
  assert.match(greatMatch.details, /Dodge/);

  const highMatch = res.activeMatches.find((m: { tier: string }) => m.tier === 'High chance');
  assert.equal(highMatch.pct, '50%');
  assert.match(highMatch.details, /Additional/);
});

test('getCardAwakeningArts and Awakening Path omit N/R/SR unless unit natively starts there', () => {
  const h = loadStateAndCatalogHelpers();
  const bulmaMd = [
    '# [A Quest That Makes Wishes Come True] Bulma (Youth)',
    '',
    '- Rarity and Type: LR Super STR',
    '## Awakening Path',
    '1. [\\[Encounters Guided by the Quest for Dragon Balls\\] Bulma (Youth)](https://dokkan.fyi/characters/1026590)',
    '2. Z-Awakening into [\\[Encounters Guided by the Quest for Dragon Balls\\] Bulma (Youth)](https://dokkan.fyi/characters/1026591)',
    '3. Dokkan Awakening into [\\[Countless Dreams\\] Bulma (Youth)](https://dokkan.fyi/characters/1026601)',
    '4. Dokkan Awakening into [\\[A Quest That Makes Wishes Come True\\] Bulma (Youth)](https://dokkan.fyi/characters/1026611)',
    '5. Extreme Z-Awakening (Awakening Medals: Bulma (Youth) [Rainbow] x45)',
  ].join('\n');

  const parsedBulma = h.parsePublicFYICard('1026611', bulmaMd);
  assert.deepEqual(
    parsedBulma.awakeningPath.map((s: { rarity: string }) => s.rarity),
    ['SSR', 'UR', 'LR'],
  );
  const bulmaStages = h.getCardAwakeningArts(parsedBulma);
  assert.deepEqual(
    bulmaStages.map((s: { rarity: string }) => s.rarity),
    ['SSR', 'UR', 'LR'],
  );
  for (const s of bulmaStages) {
    assert.doesNotMatch(s.imageURL, /_cutin\./);
  }

  const standaloneUr = h.typed({ id: '1014371', name: 'SSGSS Gogeta', rarity: 'UR' });
  assert.deepEqual(
    h.getCardAwakeningArts(standaloneUr).map((s: { rarity: string }) => s.rarity),
    ['UR'],
  );
});

test('youtubeEmbed parses watch, youtu.be, and shorts links cleanly', () => {
  const synergyCode = fs.readFileSync(path.resolve(process.cwd(), 'public/js/03-team-and-synergy.js'), 'utf8');
  const factory = new Function(`var esc = (v) => v;\n${synergyCode}\nreturn { youtubeEmbed };`);
  const { youtubeEmbed } = factory();
  assert.equal(youtubeEmbed('https://www.youtube.com/watch?v=dQw4w9WgXcQ'), 'https://www.youtube.com/embed/dQw4w9WgXcQ?autoplay=1&rel=0');
  assert.equal(youtubeEmbed('https://youtu.be/dQw4w9WgXcQ'), 'https://www.youtube.com/embed/dQw4w9WgXcQ?autoplay=1&rel=0');
  assert.equal(youtubeEmbed('https://www.youtube.com/shorts/dQw4w9WgXcQ'), 'https://www.youtube.com/embed/dQw4w9WgXcQ?autoplay=1&rel=0');
});

test('getCardStatusIcons maps card mechanics to local Dokkan battle icon PNGs', () => {
  const h = loadStateAndCatalogHelpers();
  const bulma = h.typed({
    id: '1026611',
    name: 'Bulma (Youth)',
    rarity: 'LR',
    type: 'STR',
    superAttack: 'Greatly raises ATK & DEF for 1 turn and causes colossal damage',
    ultraSuperAttack: 'Raises ATK & DEF for 1 turn and causes mega-colossal damage',
    passive: 'Guards all attacks; damage reduction rate 77%; randomly changes Ki Spheres; launches an additional Super Attack; high chance of performing a critical hit',
    activeSkill: 'Changes all Ki Spheres to STR Ki Spheres and attacks effective against all Types',
  });
  const icons = h.getCardStatusIcons(bulma);
  const keys = icons.map((i: { key: string }) => i.key);
  for (const expected of ['GUARD', 'DAMAGE REDUCTION', 'ORB CHANGER', 'CRITICAL', 'ADDITIONAL', 'EFFECTIVE']) {
    assert.ok(keys.includes(expected), `Expected status icon ${expected} in ${keys.join(', ')}`);
  }
  for (const entry of icons as Array<{ icon: string }>) {
    assert.match(entry.icon, /^assets\/dokkan-icons\/[a-z0-9-]+\.png$/);
    const fullPath = path.resolve(process.cwd(), 'public', entry.icon);
    assert.ok(fs.existsSync(fullPath), `Missing icon file ${fullPath}`);
    const sig = fs.readFileSync(fullPath).subarray(0, 4);
    assert.deepEqual([...sig], [0x89, 0x50, 0x4e, 0x47], `Expected PNG header for ${entry.icon}`);
  }
});

test('formatKitHtml renders Dokkan !1 once badges, clock infinity badges, and stat arrows', () => {
  const synergyCode = fs.readFileSync(path.resolve(process.cwd(), 'public/js/03-team-and-synergy.js'), 'utf8');
  const factory = new Function(`var esc = (v) => String(v == null ? '' : v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));\n${synergyCode}\nreturn { formatKitHtml };`);
  const { formatKitHtml } = factory();

  const samplePassive = [
    'Youth Knowing the Future',
    'Activates the Entrance Animation when 3 or more allies are on the team',
    '- [Once] [Permanent] Ki +3 and damage reduction rate 20% \u2191',
    '- [Once] [Permanent] Launches an additional Super Attack',
    'Basic effect(s)',
    '- Ki +3 and ATK & DEF 250% \u2191',
    '- Extreme Class enemies\' ATK 30% \u2193',
  ].join('\n');

  const html = formatKitHtml(samplePassive, true);
  assert.match(html, /assets\/dokkan-icons\/badge-once\.png/);
  assert.match(html, /assets\/dokkan-icons\/badge-forever\.png/);
  assert.match(html, /assets\/dokkan-icons\/arrow-up-green\.png/);
  assert.match(html, /assets\/dokkan-icons\/arrow-down-yellow\.png/);
  assert.match(html, /class="kit-bullets-list"/);
  assert.match(html, /class="kit-pill-legend"/);
  assert.match(html, /class="kit-condition-subhead"/);

  for (const icon of ['badge-once.png', 'badge-forever.png', 'arrow-up-green.png', 'arrow-down-yellow.png']) {
    const p = path.resolve(process.cwd(), 'public/assets/dokkan-icons', icon);
    assert.ok(fs.existsSync(p), `Icon file must exist: ${p}`);
  }
});

test('resolveCardAnimationUrl resolves known LR showcases like Bulma and custom saved clips', () => {
  const synergyCode = fs.readFileSync(path.resolve(process.cwd(), 'public/js/03-team-and-synergy.js'), 'utf8');
  const factory = new Function(`
    var localStorage = { getItem: () => null, setItem: () => {} };
    var esc = (v) => String(v == null ? '' : v);
    var safeExternalUrl = (u) => /^https?:\\/\\//i.test(u) ? u : '';
    ${synergyCode}
    return { resolveCardAnimationUrl, DOKKAN_ANIMATION_REGISTRY };
  `);
  const { resolveCardAnimationUrl, DOKKAN_ANIMATION_REGISTRY } = factory();

  const bulmaCard = { id: '1026611', name: 'Bulma (Youth)' };
  const resIntro = resolveCardAnimationUrl(bulmaCard, 'intro', null);
  assert.ok(resIntro.url.includes('AAs_mOB-_mg'), 'Expected Bulma intro video URL to resolve');
  assert.strictEqual(resIntro.isCustom, false);

  const resSuper = resolveCardAnimationUrl(bulmaCard, 'super', null);
  assert.ok(resSuper.url.includes('AAs_mOB-_mg'), 'Expected Bulma super video URL to resolve');

  const customCard = { id: '9999999', name: 'Custom Warrior' };
  const matchedAnim = { label: 'Active Skill', url: 'https://example.com/clip.mp4' };
  const resMatched = resolveCardAnimationUrl(customCard, 'active', matchedAnim);
  assert.strictEqual(resMatched.url, 'https://example.com/clip.mp4');
});

test('EZA/SEZA stages never duplicate base rarity buttons and resolveStageKit switches kits cleanly', () => {
  const h = loadStateAndCatalogHelpers();
  const sezaMd = [
    '# [Azure Omnipotence] Super Saiyan God SS Vegito',
    '',
    '- Rarity and Type: UR Super PHY',
    '## Awakening Path',
    '1. [\\[Inherited Honor\\] Super Saiyan God SS Vegito](https://dokkan.fyi/characters/1009321)',
    '2. Dokkan Awakening into [\\[Azure Omnipotence\\] Super Saiyan God SS Vegito](https://dokkan.fyi/characters/1009331)',
    '## Leader Skill',
    'Super Class Ki +3 and HP, ATK & DEF +50%',
    '## Super Attacks',
    '- **Final Kamehameha** (12 Ki, Normal): Causes immense damage',
    '## Passive Skill',
    '- ATK +100%; launches additional attacks',
    '## Extreme Z-Awakening',
    '### Leader Skill',
    'Super Class Ki +3 and HP, ATK & DEF +120%',
    '### Super Attacks',
    '- **Final Kamehameha (Extreme)** (12 Ki, Normal): Greatly raises ATK & DEF for 1 turn and causes immense damage',
    '### Passive Skill',
    '- ATK & DEF +150%; damage reduction 40%',
    '## Super Extreme Z-Awakening',
    '### Leader Skill',
    'Super Class Ki +3 and HP, ATK & DEF +150%',
    '### Super Attacks',
    '- **Final Kamehameha (Super Extreme)** (12 Ki, Normal): Massively raises ATK & DEF for 1 turn',
    '### Passive Skill',
    '- ATK & DEF +260%; Super Class allies\' Ki +2 and ATK & DEF +40%',
  ].join('\n');

  const card = h.typed(h.parsePublicFYICard('1009331', sezaMd));
  assert.equal(card.hasEza, true);
  assert.equal(card.seza, true);
  assert.equal(card.ezaStage, 'SEZA');

  const stages = h.getCardAwakeningArts(card);
  assert.deepEqual(stages.map((s: { rarity: string }) => s.rarity), ['SSR', 'UR']);

  const urStage = stages[1];
  const ssrStage = stages[0];
  assert.deepEqual(
    h.getAvailableEzaTiers(card, urStage).map((t: { key: string }) => t.key),
    ['base', 'EZA', 'SEZA'],
  );
  assert.deepEqual(
    h.getAvailableEzaTiers(card, ssrStage).map((t: { key: string }) => t.key),
    ['base'],
  );

  const baseKit = h.resolveStageKit(card, urStage, 'base');
  const ezaKit = h.resolveStageKit(card, urStage, 'EZA');
  const sezaKit = h.resolveStageKit(card, urStage, 'SEZA');
  assert.match(baseKit.passive, /ATK \+100%/);
  assert.match(ezaKit.passive, /damage reduction 40%/);
  assert.match(sezaKit.passive, /ATK & DEF \+260%/);

  const missingSsr = h.resolveStageKit(card, ssrStage, 'base');
  assert.equal(missingSsr._needsFetch, true);
  assert.equal(missingSsr._stageId, '1009321');

  card.stageKits['1009321'] = h.typed({
    id: '1009321',
    name: 'Super Saiyan God SS Vegito',
    rarity: 'SSR',
    passive: 'SSR original passive ATK +80%',
  });
  const cachedSsr = h.resolveStageKit(card, ssrStage, 'base');
  assert.equal(cachedSsr._needsFetch, undefined);
  assert.equal(cachedSsr.passive, 'SSR original passive ATK +80%');
});

test('computePairSynergy, extractSupportPassive, and findCompatibleBoxUnits calculate accurate team data', () => {
  const h = loadStateAndCatalogHelpers();
  const vegito = h.typed({
    id: '1030431',
    name: 'Super Vegito',
    rarity: 'LR',
    type: 'TEQ',
    links: ['Super Saiyan', 'Fused Fighter', 'Prepared for Battle', 'Fierce Battle', 'Legendary Power'],
    categories: ['Potara', 'Pure Saiyans', 'Final Trump Card'],
    passive: 'ATK & DEF +200%; Super Class allies\' Ki +2 and ATK & DEF +40%',
  });
  const gogeta = h.typed({
    id: '1030441',
    name: 'Super Gogeta',
    rarity: 'LR',
    type: 'AGL',
    links: ['Super Saiyan', 'Fused Fighter', 'Prepared for Battle', 'Fierce Battle'],
    categories: ['Fusion', 'Pure Saiyans', 'Final Trump Card'],
    passive: 'ATK & DEF +250%',
  });
  const frieza = h.typed({
    id: '1020111',
    name: 'Golden Frieza',
    rarity: 'UR',
    type: 'INT',
    links: ['Big Bad Bosses', 'Fierce Battle'],
    categories: ['Movie Bosses'],
  });

  const syn = h.computePairSynergy(vegito, gogeta);
  assert.equal(syn.totalLinks, 4);
  assert.equal(syn.ki, 4);
  assert.equal(syn.atk, 45);
  assert.equal(syn.def, 10);

  const sup = h.extractSupportPassive(vegito);
  assert.equal(sup.hasSupport, true);
  assert.equal(sup.ki, 2);
  assert.equal(sup.atk, 40);
  assert.equal(sup.def, 40);

  const partners = h.findCompatibleBoxUnits(vegito, 'link', 'Fierce Battle', [vegito, gogeta, frieza]);
  assert.equal(partners.length, 2);
  assert.equal(partners[0].unit.id, '1030441');
  assert.equal(partners[0].sharedCount, 4);
  assert.equal(partners[1].unit.id, '1020111');
  assert.equal(partners[1].sharedCount, 1);
});

test('mergeAltArtPair, mergeAltArtList, and enrichBoxFromCatalog unify alternate art cards and preserve awakening path', () => {
  const h = loadStateAndCatalogHelpers();
  const altFirst = h.typed({
    id: '1034761',
    name: 'Super Saiyan Goku & Super Saiyan Vegeta',
    title: 'Fused Super Power',
    rarity: 'LR',
    type: 'INT',
    class: 'Super',
    passive: 'Strongest Duo ATK & DEF +300%',
    awakeningPath: [{ id: '1034761', title: 'Fused Super Power', name: 'Super Saiyan Goku & Super Saiyan Vegeta', rarity: 'LR' }],
  });
  const mainSecond = h.typed({
    id: '1012901',
    name: 'Super Saiyan Goku & Super Saiyan Vegeta',
    title: 'Fused Super Power',
    rarity: 'LR',
    type: 'INT',
    class: 'Super',
    passive: 'Strongest Duo ATK & DEF +300%',
    awakeningPath: [
      { id: '1012881', title: 'Unrivaled', name: 'Goku & Vegeta', rarity: 'SSR' },
      { id: '1012891', title: 'Unrivaled', name: 'Goku & Vegeta', rarity: 'UR' },
      { id: '1012901', title: 'Fused Super Power', name: 'Super Saiyan Goku & Super Saiyan Vegeta', rarity: 'LR' },
    ],
  });
  const otherUnit = h.typed({
    id: '1026611',
    name: 'Bulma (Youth)',
    title: 'A Quest That Makes Wishes Come True',
    rarity: 'LR',
    type: 'STR',
    class: 'Super',
  });

  assert.equal(h.altArtSignature(altFirst), h.altArtSignature(mainSecond));
  assert.notEqual(h.altArtSignature(altFirst), h.altArtSignature(otherUnit));

  const mergedResult = h.mergeAltArtList([altFirst, mainSecond, otherUnit]);
  assert.equal(mergedResult.altMerges, 1);
  assert.equal(mergedResult.merged.length, 2);
  const fused = mergedResult.merged.find((c: { name: string }) => /Goku & Super Saiyan Vegeta/.test(c.name));
  assert.ok(fused, 'Merged fused LR should exist');
  assert.equal(fused.id, '1012901', 'Primary card should retain full multi-stage awakening path');
  assert.ok(fused.altArt && fused.altArt.id === '1034761', 'Alternate art variant should be stored on altArt');

  assert.equal(h.getActiveArtId(fused), '1012901');
  assert.match(h.getActiveThumbUrl(fused), /1012900/);

  fused.useAltArt = true;
  assert.equal(h.getActiveArtId(fused), '1034761');
  assert.match(h.getActiveThumbUrl(fused), /1034760/);

  // Coalesce pre-existing duplicate box entries and remap team references
  h.state.catalog = [mainSecond, altFirst];
  h.state.box = [
    h.typed({ id: '1012901', name: mainSecond.name, title: mainSecond.title, rarity: 'LR', type: 'INT', class: 'Super', level: 150, sa: 20, potential: 79 }),
    h.typed({ id: '1034761', name: altFirst.name, title: altFirst.title, rarity: 'LR', type: 'INT', class: 'Super', level: 1, sa: 1 }),
  ];
  h.state.team = ['1034761', null, null, null, null, null];
  h.state.friend = '1034761';
  h.enrichBoxFromCatalog();

  assert.equal(h.state.box.length, 1, 'Duplicate alt art box cards should coalesce into one');
  assert.equal(h.state.box[0].id, '1012901');
  assert.equal(h.state.box[0].altArt.id, '1034761');
  assert.equal(h.state.team[0], '1012901');
  assert.equal(h.state.friend, '1012901');
});

test('resolveLocalAsset, extractDirectFYIId, and hydrateFromPortableSeed handle portable packages safely', () => {
  const h = loadStateAndCatalogHelpers();
  assert.equal(h.resolveLocalAsset('/assets/dokkan-icons/guard.png'), 'assets/dokkan-icons/guard.png');
  h.window.__SENZU_PORTABLE_ASSETS__ = {
    'assets/dokkan-icons/guard.png': 'data:image/png;base64,GUARDDATA',
  };
  assert.equal(h.resolveLocalAsset('assets/dokkan-icons/guard.png'), 'data:image/png;base64,GUARDDATA');

  assert.equal(h.extractDirectFYIId('1034871'), '1034871');
  assert.equal(h.extractDirectFYIId('https://dokkan.fyi/characters/1034871'), '1034871');
  assert.equal(h.extractDirectFYIId('goku'), '');

  const seed = {
    exportId: 'exp-123',
    mode: 'box',
    seededCatalog: [
      { id: '1026611', name: 'Bulma (Youth)', title: 'A Quest That Makes Wishes Come True', rarity: 'LR', type: 'STR' },
    ],
    seededBoxState: {
      box: [{ id: '1026611', name: 'Bulma (Youth)', rarity: 'LR', type: 'STR', level: 150, sa: 20 }],
      team: ['1026611', null, null, null, null, null],
      teamName: 'DB Saga',
      savedTeams: [{ name: 'DB Saga', team: ['1026611', null, null, null, null, null], friend: null }],
    },
  };

  // Empty box auto-applies seed
  const firstRes = h.hydrateFromPortableSeed(seed);
  assert.equal(firstRes.applied, true);
  assert.equal(firstRes.pending, false);
  assert.equal(firstRes.catalogAdded, 1);
  assert.equal(h.state.box.length, 1);
  assert.equal(h.state.teamName, 'DB Saga');
  assert.equal(h.state.savedTeams.length, 1);

  // Non-empty box with a different exportId sets pending flag instead of overwriting
  const newerSeed = {
    exportId: 'exp-456',
    mode: 'box',
    seededCatalog: [],
    seededBoxState: {
      box: [{ id: '1012901', name: 'Super Saiyan Goku & Super Saiyan Vegeta', rarity: 'LR', type: 'INT' }],
      team: ['1012901', null, null, null, null, null],
    },
  };
  const secondRes = h.hydrateFromPortableSeed(newerSeed);
  assert.equal(secondRes.applied, false);
  assert.equal(secondRes.pending, true);
  assert.equal(h.state.box.length, 1);
  assert.equal(h.state.box[0].id, '1026611');
  assert.ok(h.window.__SENZU_PENDING_PORTABLE_SEED__);
});

test('portable HTML builder embeds assets and fonts, and escapes closing script tags', async () => {
  const mod = await import('../scripts/portable-builder.mjs');
  const payload = mod.collectPortablePayload(process.cwd());
  assert.ok(payload.cssText.includes('.portable-share-panel'), 'Portable CSS should include share panel rules');
  assert.ok(payload.jsText.includes('function openExport('), 'Portable JS should include openExport');
  const assetsMap = payload.assets as Record<string, string>;
  assert.ok(assetsMap['SenzuPointer.png']?.startsWith('data:image/png;base64,'), 'Cursor PNG must be embedded');
  assert.ok(assetsMap['assets/dokkan-icons/guard.png']?.startsWith('data:image/png;base64,'), 'Status icon must be embedded');

  const html = mod.assemblePortableHtml({
    ...payload,
    seed: {
      exportId: 'test-seed',
      mode: 'box',
      seededCatalog: [{ id: '1', name: '</script><script>alert(1)</script>' }],
      seededBoxState: { box: [], team: [null, null, null, null, null, null] },
    },
  });
  assert.ok(html.includes('<template id="senzu-portable-shell">'));
  assert.ok(html.includes('window.__SENZU_PORTABLE_ASSETS__='));
  assert.ok(html.includes('<script id="senzu-portable-seed" type="application/json">'));
  assert.ok(html.includes('id="i-refresh"'), 'Icon sprite must travel with the portable page');
  assert.equal(/url\("?\.\.\//.test(html), false, 'Relative CSS asset URLs must be inlined as base64 data URLs');
  assert.equal(html.includes('</script><script>alert(1)'), false, 'Closing script tags inside JSON must be escaped');
});

test('Windows EXE launcher and sync scripts exist with compliant dokkan.fyi endpoints', () => {
  const cs = fs.readFileSync(path.resolve(process.cwd(), 'scripts/SenzuLauncher.cs'), 'utf8');
  assert.match(cs, /\/api\/fyi-search/);
  assert.match(cs, /\/api\/fyi-md\//);
  assert.match(cs, /dokkan\.fyi\/characters\?page=/);
  assert.doesNotMatch(cs, /X-Inertia/i);

  const ps1 = fs.readFileSync(path.resolve(process.cwd(), 'scripts/Build-Shareable-EXE.ps1'), 'utf8');
  assert.match(ps1, /SenzuLedgerPortable\.html/);
  assert.match(ps1, /csc\.exe/);

  const sync = fs.readFileSync(path.resolve(process.cwd(), 'ai_studio_code.ps1'), 'utf8');
  assert.match(sync, /Build-Shareable-EXE\.ps1/);
  assert.match(sync, /Senzu-Ledger-Shareable\.exe/);
});

test('leader skill parser, slot buffs, rotation turns, HP links, and clash mode compute accurately', () => {
  const h = loadStateAndCatalogHelpers();

  const kidBuu = h.typed({
    id: '1029101',
    name: 'Kid Buu',
    rarity: 'LR',
    type: 'INT',
    class: 'Extreme',
    cost: 77,
    ezaStage: 'none',
    leaderSkill: '"Majin Power" or "Transformation Boost" Category Ki +3 and HP, ATK & DEF +170%, plus an additional HP, ATK & DEF +30% for characters who also belong to the "Majin Buu Saga" Category',
    ezaLeaderSkill: '"Majin Power" or "Transformation Boost" Category Ki +3 and HP +250% & ATK, DEF +220%',
    links: ['Majin', 'Metamorphosis', 'Infinite Regeneration', 'Fierce Battle', 'Big Bad Bosses', 'Brutal Beatdown', 'Legendary Power'],
    categories: ['Majin Power', 'Transformation Boost', 'Majin Buu Saga'],
  });
  const buuhan = h.typed({
    id: '1015051',
    name: 'Majin Buu (Gohan Absorbed)',
    rarity: 'LR',
    type: 'AGL',
    class: 'Extreme',
    cost: 77,
    links: ['Majin', 'Metamorphosis', 'Infinite Regeneration', 'Fierce Battle', 'Big Bad Bosses'],
    categories: ['Majin Power', 'Majin Buu Saga'],
  });
  const evilBuu = h.typed({
    id: '1028811',
    name: 'Majin Buu (Evil)',
    rarity: 'UR',
    type: 'TEQ',
    class: 'Extreme',
    cost: 58,
    links: ['Majin', 'Infinite Regeneration', 'Fierce Battle'],
    categories: ['Majin Power'],
  });
  const goku = h.typed({
    id: '1022631',
    name: 'Goku (Ultra Instinct)',
    rarity: 'LR',
    type: 'AGL',
    class: 'Super',
    cost: 77,
    leaderSkill: 'Super AGL Type Ki +3 and HP, ATK & DEF +130%',
    links: ['Kamehameha', 'Prepared for Battle', 'Fierce Battle'],
    categories: ['Realm of Gods', 'Representatives of Universe 7'],
  });

  // Base leader skill parses dual category + 30% additional clause accurately (Ki +6, HP/ATK/DEF +400% with matching Friend)
  const clauses = h.parseLeaderSkillClauses(kidBuu);
  assert.equal(clauses.length, 1);
  assert.deepEqual(clauses[0].baseCondition.categories, ['Majin Power', 'Transformation Boost']);
  assert.equal(clauses[0].additionals.length, 1);

  const buuhanDualBuff = h.evaluateSlotLeaderBuffs(kidBuu, kidBuu, buuhan);
  assert.equal(buuhanDualBuff.ki, 6);
  assert.equal(buuhanDualBuff.hp, 400);
  assert.equal(buuhanDualBuff.atk, 400);
  assert.equal(buuhanDualBuff.def, 400);
  assert.equal(buuhanDualBuff.coverage, 'full');

  // Unit missing the additional Category gets 340% instead of 400%, still covered by both leaders
  const evilBuff = h.evaluateSlotLeaderBuffs(kidBuu, kidBuu, evilBuu);
  assert.equal(evilBuff.hp, 340);
  assert.equal(evilBuff.coverage, 'full');

  // EZA stage prioritizes ezaLeaderSkill
  const ezaKidBuu = Object.assign({}, kidBuu, { ezaStage: 'EZA', hasEza: true });
  assert.match(h.activeLeaderSkillText(ezaKidBuu), /HP \+250%/);
  const ezaBuff = h.evaluateSlotLeaderBuffs(ezaKidBuu, ezaKidBuu, buuhan);
  assert.equal(ezaBuff.hp, 500);
  assert.equal(ezaBuff.atk, 440);
  assert.equal(ezaBuff.def, 440);

  // Super AGL goku not covered by Kid Buu, covered only by Goku friend -> partial
  const partialBuff = h.evaluateSlotLeaderBuffs(kidBuu, goku, goku);
  assert.equal(partialBuff.ki, 3);
  assert.equal(partialBuff.hp, 130);
  assert.equal(partialBuff.coverage, 'partial');

  // None coverage when neither leader matches
  const noneBuff = h.evaluateSlotLeaderBuffs(kidBuu, kidBuu, goku);
  assert.equal(noneBuff.ki, 0);
  assert.equal(noneBuff.coverage, 'none');

  // Pair synergy includes HP recovery from Metamorphosis (+5%) and Infinite Regeneration (+3%)
  const pairSyn = h.computePairSynergy(kidBuu, buuhan);
  assert.equal(pairSyn.totalLinks, 5);
  assert.equal(pairSyn.hp, 8);
  assert.ok(pairSyn.atk >= 45);

  // 6 rotation turns and synergy breakdown
  const slotsMap = {
    r1s1: kidBuu,
    r1s2: buuhan,
    f1: evilBuu,
    f2: evilBuu,
    r2s1: kidBuu,
    r2s2: buuhan,
    f3: goku,
  };
  const turns = h.computeAllRotationTurns(slotsMap);
  assert.equal(turns.length, 6);
  assert.equal(turns[0].rotation, 'ROTATION 1');
  assert.equal(turns[0].floaterLabel, 'FLOATER 1');
  assert.equal(turns[0].pair12.totalLinks, 5);
  assert.equal(turns[5].rotation, 'ROTATION 2');
  assert.equal(turns[5].floaterLabel, 'FLOATER 3');
  assert.equal(turns[5].pair23.totalLinks, 1);

  const breakdown = h.computeTeamSynergyBreakdown(slotsMap);
  assert.equal(breakdown.totalUnits, 7);
  assert.equal(breakdown.fullCount, 6);
  assert.equal(breakdown.noneCount, 1);
  assert.equal(breakdown.leaderScore, 60);
  assert.ok(breakdown.usableLinks > 0 && breakdown.maxLinks >= breakdown.usableLinks);
  assert.ok(breakdown.totalScore > 60 && breakdown.totalScore <= 100);

  // Support memories and Standard/Clash mode switch
  assert.ok(Array.isArray(h.DOKKAN_SUPPORT_MEMORIES) && h.DOKKAN_SUPPORT_MEMORIES.length >= 10);
  assert.equal(
    h.getEffectiveSecondLeaderId({ teamMode: 'standard', friend: '1029101', subLeader: '1015051' }),
    '1029101',
  );
  assert.equal(
    h.getEffectiveSecondLeaderId({ teamMode: 'clash', friend: '1029101', subLeader: '1015051' }),
    '1015051',
  );
});

test('swapTeamSlots and drag-and-drop slot handlers move and swap slots across Standard and Clash modes', () => {
  const synergyCode = fs.readFileSync(path.resolve(process.cwd(), 'public/js/03-team-and-synergy.js'), 'utf8');
  const mockState = {
    teamMode: 'standard',
    team: ['1001', '1002', null, null, '1005', null] as Array<string | null>,
    friend: '9001' as string | null,
    subLeader: '1007' as string | null,
  };
  const factory = new Function(
    'state',
    'esc',
    `${synergyCode}\nreturn { isMovableSlotKey, swapTeamSlots, slotIdByKey, setSlotIdByKey };`,
  );
  const h = factory(mockState, (v: unknown) => String(v == null ? '' : v));

  // Standard mode: 0..5 movable, lead2 (friend) locked
  assert.equal(h.isMovableSlotKey('0'), true);
  assert.equal(h.isMovableSlotKey('4'), true);
  assert.equal(h.isMovableSlotKey('lead2'), false);

  // Move filled slot 0 to empty slot 2 without deselecting
  assert.equal(h.swapTeamSlots('0', '2'), true);
  assert.equal(mockState.team[0], null);
  assert.equal(mockState.team[2], '1001');

  // Swap two filled slots (1 and 4)
  assert.equal(h.swapTeamSlots('1', '4'), true);
  assert.equal(mockState.team[1], '1005');
  assert.equal(mockState.team[4], '1002');

  // Reject dropping onto standard Friend slot
  assert.equal(h.swapTeamSlots('1', 'lead2'), false);
  assert.equal(mockState.friend, '9001');

  // Clash mode: lead2 (Sub-Leader) IS movable and swappable with any team slot
  mockState.teamMode = 'clash';
  assert.equal(h.isMovableSlotKey('lead2'), true);
  assert.equal(h.swapTeamSlots('lead2', '1'), true);
  assert.equal(mockState.subLeader, '1005');
  assert.equal(mockState.team[1], '1007');

  // Verify bundle exposes HTML5 & touch drag wiring
  const bundle = fs.readFileSync(bundlePath, 'utf8');
  assert.match(bundle, /draggable="true"/);
  assert.match(bundle, /data-droppable="1"/);
  assert.match(bundle, /addEventListener\('dragstart'/);
  assert.match(bundle, /addEventListener\('drop'/);
  assert.match(bundle, /addEventListener\('touchmove'/);
});

test('requestFYISearch scans all pages for HTTP and paginated local helpers without stopping at page 1', async () => {
  const src01 = fs.readFileSync(path.resolve(process.cwd(), 'public/js/01-state-and-catalog.js'), 'utf8');
  const src04a = fs.readFileSync(path.resolve(process.cwd(), 'public/js/04a-add-and-catalog.js'), 'utf8');
  const stripIifeHead = src01.replace(/^\s*\/\*[\s\S]*?\*\/\s*\(function\s*\(\)\s*\{\s*'use strict';/, '');

  const requestedUrls: string[] = [];
  let statusTextOut = '';
  const statusEl = { textContent: '', dataset: {} as Record<string, string> };
  const resultsEl = { innerHTML: '' };
  const docStub = {
    documentElement: { style: { setProperty: () => {} } },
    getElementById: () => null,
    querySelector: (sel: string) => {
      if (sel === '#catalog-results') return resultsEl;
      if (sel === '#fyi-search-status') return statusEl;
      return null;
    },
    querySelectorAll: () => [],
    visibilityState: 'hidden',
  };

  const mdPage1 = '# [P1] Goku\n- Rarity and Type: UR Super AGL\n## Passive Skill\n- ATK +100%\n';
  const mdPage2 = '# [P2] Super Saiyan Goku\n- Rarity and Type: LR Super TEQ\n## Passive Skill\n- ATK +200%\n';

  const fetchMock = async (url: string) => {
    requestedUrls.push(String(url));
    if (String(url).includes('page=1')) {
      return {
        ok: true,
        json: async () => ({ page: 1, hasMore: true, idsCount: 1, cards: [{ id: '1000011', markdown: mdPage1 }] }),
      };
    }
    return {
      ok: true,
      json: async () => ({ page: 2, hasMore: false, idsCount: 1, cards: [{ id: '1000021', markdown: mdPage2 }] }),
    };
  };

  const factory = new Function(
    'window',
    'document',
    'localStorage',
    'fetch',
    'URLSearchParams',
    'AbortSignal',
    'AbortController',
    'setTimeout',
    'clearTimeout',
    `var senzuCatalogHeartbeat = 1;\nvar art = function(){ return ''; };\n${stripIifeHead}\n${src04a}\nreturn { state, setSearch: (v) => { currentSearch = v; }, requestFYISearch, getResults: () => fyiSearchResults, getPages: () => fyiScanPage };`,
  );

  const winFileStub = {
    location: { search: '', pathname: '/index.html', hash: '', protocol: 'file:' },
    history: { replaceState: () => {} },
    setInterval: () => 0,
  };
  const ctx = factory(
    winFileStub,
    docStub,
    { getItem: () => null, setItem: () => {} },
    fetchMock,
    URLSearchParams,
    AbortSignal,
    AbortController,
    setTimeout,
    clearTimeout,
  );
  ctx.setSearch('goku');
  await ctx.requestFYISearch();
  statusTextOut = statusEl.textContent;

  assert.equal(requestedUrls.length, 2, 'Should fetch page 1 and page 2 over paginated 43871 helper');
  assert.match(requestedUrls[0], /page=1/);
  assert.match(requestedUrls[1], /page=2/);
  assert.equal(ctx.getPages(), 2);
  assert.equal(ctx.getResults().length, 2);
  assert.match(statusTextOut, /2 units found across 2 pages/);

  const psHelper = fs.readFileSync(path.resolve(process.cwd(), 'scripts/Start-Ledger-Catalog-Service.ps1'), 'utf8');
  assert.match(psHelper, /characters\?page=/);
  assert.match(psHelper, /hasMore/);
  assert.match(psHelper, /\[Environment\]::CurrentDirectory\s*=\s*\$cacheDirectory/);

  const universalSync = fs.readFileSync(path.resolve(process.cwd(), 'ai_studio_code.ps1'), 'utf8');
  assert.doesNotMatch(universalSync, /LeonardoCortinovis/);
  assert.match(universalSync, /Resolve-TargetWorkspace/);
  assert.match(universalSync, /Find-LatestProjectZip/);
  assert.match(universalSync, /Stop-SenzuLocks/);
  assert.match(universalSync, /\$serviceRuntimeDir = Join-Path \$env:LOCALAPPDATA "SenzuCommandDeck"/);
  assert.match(universalSync, /Push-Location\s+\$TargetWorkspace/);
  assert.match(universalSync, /\/api\/health/);
  assert.match(universalSync, /\[switch\]\$RebuildOnly/);
});

test('build-portable.mjs and build-bundle.mjs resolve project root independently of caller cwd', () => {
  const repoRoot = process.cwd();
  const buildPortableScript = path.resolve(repoRoot, 'scripts/build-portable.mjs');
  const buildBundleSrc = fs.readFileSync(path.resolve(repoRoot, 'scripts/build-bundle.mjs'), 'utf8');
  const buildPs1Src = fs.readFileSync(path.resolve(repoRoot, 'scripts/Build-Shareable-EXE.ps1'), 'utf8');

  assert.match(buildBundleSrc, /fileURLToPath\(import\.meta\.url\)/);
  assert.match(buildPs1Src, /"--root=\$RootDir"/);

  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'senzu-cwd-test-'));
  const tempOut = path.join(tempDir, 'Senzu-Ledger-Portable.html');
  try {
    const stdout = execFileSync(process.execPath, [buildPortableScript, `--out=${tempOut}`], {
      cwd: os.tmpdir(),
      encoding: 'utf8',
    });
    assert.match(stdout, /Built portable HTML app:/);
    assert.ok(fs.existsSync(tempOut), 'Portable HTML should be written even when cwd is os.tmpdir()');
    const html = fs.readFileSync(tempOut, 'utf8');
    assert.ok(html.includes('senzu-portable-app'));
  } finally {
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
});

test('stopFYIScan and resumeFYIScan pause and continue scanning from the next page without dropping loaded units', async () => {
  const src01 = fs.readFileSync(path.resolve(process.cwd(), 'public/js/01-state-and-catalog.js'), 'utf8');
  const src04a = fs.readFileSync(path.resolve(process.cwd(), 'public/js/04a-add-and-catalog.js'), 'utf8');
  const stripIifeHead = src01.replace(/^\s*\/\*[\s\S]*?\*\/\s*\(function\s*\(\)\s*\{\s*'use strict';/, '');

  const requestedUrls: string[] = [];
  const statusEl = { textContent: '', dataset: {} as Record<string, string> };
  const resultsEl = { innerHTML: '' };
  const stopBtnClasses = new Set<string>();
  const stopBtnEl = {
    hidden: true,
    textContent: 'Stop scan',
    dataset: {} as Record<string, string>,
    classList: {
      add: (c: string) => stopBtnClasses.add(c),
      remove: (c: string) => stopBtnClasses.delete(c),
      contains: (c: string) => stopBtnClasses.has(c),
    },
  };
  const docStub = {
    documentElement: { style: { setProperty: () => {} } },
    getElementById: () => null,
    querySelector: (sel: string) => {
      if (sel === '#catalog-results') return resultsEl;
      if (sel === '#fyi-search-status') return statusEl;
      if (sel === '#fyi-stop-scan') return stopBtnEl;
      return null;
    },
    querySelectorAll: () => [],
    visibilityState: 'hidden',
  };

  let ctxRef: { stopFYIScan: () => void } | null = null;
  const mdPage1 = '# [P1] Goku\n- Rarity and Type: UR Super AGL\n## Passive Skill\n- ATK +100%\n';
  const mdPage2 = '# [P2] Super Saiyan Goku\n- Rarity and Type: LR Super TEQ\n## Passive Skill\n- ATK +200%\n';
  const mdPage3 = '# [P3] Super Saiyan 3 Goku\n- Rarity and Type: LR Super INT\n## Passive Skill\n- ATK +300%\n';

  const fetchMock = async (url: string, opts?: { signal?: AbortSignal }) => {
    requestedUrls.push(String(url));
    if (String(url).includes('page=1')) {
      return {
        ok: true,
        json: async () => ({ page: 1, hasMore: true, idsCount: 1, cards: [{ id: '1000011', markdown: mdPage1 }] }),
      };
    }
    if (String(url).includes('page=2') && requestedUrls.filter((u) => u.includes('page=2')).length === 1) {
      // Simulate user clicking Stop scan while page 2 request is in flight
      ctxRef?.stopFYIScan();
      if (opts?.signal?.aborted) {
        const err = new Error('Aborted');
        err.name = 'AbortError';
        throw err;
      }
    }
    if (String(url).includes('page=2')) {
      return {
        ok: true,
        json: async () => ({ page: 2, hasMore: true, idsCount: 1, cards: [{ id: '1000021', markdown: mdPage2 }] }),
      };
    }
    return {
      ok: true,
      json: async () => ({ page: 3, hasMore: false, idsCount: 1, cards: [{ id: '1000031', markdown: mdPage3 }] }),
    };
  };

  const factory = new Function(
    'window',
    'document',
    'localStorage',
    'fetch',
    'URLSearchParams',
    'AbortSignal',
    'AbortController',
    'setTimeout',
    'clearTimeout',
    `var senzuCatalogHeartbeat = 1;\nvar art = function(){ return ''; };\n${stripIifeHead}\n${src04a}\nreturn { state, setSearch: (v) => { currentSearch = v; }, requestFYISearch, stopFYIScan, resumeFYIScan, getResults: () => fyiSearchResults, getPages: () => fyiScanPage, getStatus: () => fyiSearchStatus };`,
  );

  const ctx = factory(
    { location: { search: '', pathname: '/index.html', hash: '', protocol: 'http:' }, history: { replaceState: () => {} }, setInterval: () => 0 },
    docStub,
    { getItem: () => null, setItem: () => {} },
    fetchMock,
    URLSearchParams,
    AbortSignal,
    AbortController,
    setTimeout,
    clearTimeout,
  );
  ctxRef = ctx;

  ctx.setSearch('goku');
  await ctx.requestFYISearch(false);

  // Stopped at page 1 with Resume button ready for page 2
  assert.equal(ctx.getStatus(), 'stopped');
  assert.equal(ctx.getPages(), 1);
  assert.equal(ctx.getResults().length, 1);
  assert.equal(stopBtnEl.hidden, false);
  assert.equal(stopBtnEl.dataset.action, 'resume');
  assert.equal(stopBtnEl.textContent, 'Resume (page 2)');
  assert.equal(stopBtnClasses.has('is-resume'), true);
  assert.match(statusEl.textContent, /Scan stopped at page 1/);

  // Resume continues cleanly from page 2 -> page 3 and keeps page 1 result
  await ctx.resumeFYIScan();
  assert.equal(ctx.getStatus(), 'ready');
  assert.equal(ctx.getPages(), 3);
  assert.equal(ctx.getResults().length, 3);
  assert.equal(stopBtnEl.hidden, true);
  assert.match(statusEl.textContent, /3 units found across 3 pages/);
});

test('Live Intel: binomial probability calculator computes accurate odds and expected stones', () => {
  const bundle = fs.readFileSync(bundlePath, 'utf8');
  assert.match(bundle, /function updateProbabilityCalculator\s*\(/);
  assert.match(bundle, /Math\.pow\(1 - featRateSlots1To9, 9 \* multis\)/);
  assert.match(bundle, /Math\.pow\(1 - featRateSlot10, multis\)/);

  // Direct mathematical verification of Dokkan banner GSSR formulas:
  // 7 featured units on a standard 10-pull banner
  const featuredCount = 7;
  const pFeatSlot1To9 = 0.05 / featuredCount; // 0.007142857
  const pFeatSlot10 = 0.05 / featuredCount;   // 0.007142857 (standard GSSR 5% featured / 95% unfeatured)
  
  // 6 multis = 300 Dragon Stones
  const multis = 6;
  const pFailSlots1To9 = Math.pow(1 - pFeatSlot1To9, 9 * multis);
  const pFailSlot10 = Math.pow(1 - pFeatSlot10, multis);
  const pFailTotal = pFailSlots1To9 * pFailSlot10;
  const pSuccessTarget = 1 - pFailTotal;

  // Probability of pulling target unit in 300 stones should be ~34.9%
  assert.ok(pSuccessTarget > 0.30 && pSuccessTarget < 0.40, `Target odds ${pSuccessTarget} was not in expected range`);

  // Expected pulls for 1 copy = 1 / (9 * p1 + p10) = 1 / (10 * 0.007142857) = 14 multis = 700 DS
  const pullsPerMulti = 9 * pFeatSlot1To9 + pFeatSlot10;
  const expectedMultis = 1 / pullsPerMulti;
  const expectedDs = Math.round(expectedMultis * 50);
  assert.equal(expectedDs, 700);
});

test('Live Intel: setView switches cleanly to events, banners, and news and updates topbar crumb', () => {
  const boxDetailsCode = fs.readFileSync(path.resolve(process.cwd(), 'public/js/02-box-and-details.js'), 'utf8');
  const navItems: Record<string, { classList: Set<string>; dataset: Record<string, string> }> = {};
  const viewPanels: Record<string, { id: string; classList: Set<string> }> = {};
  
  for (const v of ['box', 'team', 'training', 'events', 'banners', 'news']) {
    navItems[v] = { classList: new Set(), dataset: { view: v } };
    viewPanels[v] = { id: `view-${v}`, classList: new Set() };
  }
  const crumbEl = { textContent: '' };

  const factory = new Function(
    'esc', 'maxLevel', 'maxSA', 'norm', 'state', 'activeView', 'renderTeam', 'renderTraining',
    'renderEventsView', 'renderBannersView', 'renderNewsView', 'renderBox', '$', '$$',
    `${boxDetailsCode}\nreturn { setView, getActiveView: () => activeView };`
  );

  let renderedEvents = false;
  let renderedBanners = false;
  let renderedNews = false;

  const mock$ = (sel: string) => sel === '#crumb-current' ? crumbEl : null;
  const mock$$ = (sel: string) => {
    if (sel.includes('.nav-item')) {
      return Object.values(navItems).map((item) => ({
        dataset: item.dataset,
        classList: {
          toggle: (cls: string, active: boolean) => {
            if (active) item.classList.add(cls); else item.classList.delete(cls);
          }
        }
      }));
    }
    if (sel.includes('.view')) {
      return Object.values(viewPanels).map((panel) => ({
        id: panel.id,
        classList: {
          toggle: (cls: string, active: boolean) => {
            if (active) panel.classList.add(cls); else panel.classList.delete(cls);
          }
        }
      }));
    }
    return [];
  };

  const appState: Record<string, unknown> = { view: 'box', box: [] };
  const instance = factory(
    () => '', () => 120, () => 10, (s: string) => s, appState, 'box',
    () => {}, () => {},
    () => { renderedEvents = true; },
    () => { renderedBanners = true; },
    () => { renderedNews = true; },
    () => {},
    mock$, mock$$
  );

  instance.setView('events');
  assert.equal(instance.getActiveView(), 'events');
  assert.equal(crumbEl.textContent, 'Events');
  assert.equal(renderedEvents, true);

  instance.setView('banners');
  assert.equal(instance.getActiveView(), 'banners');
  assert.equal(crumbEl.textContent, 'Summons');
  assert.equal(renderedBanners, true);

  instance.setView('news');
  assert.equal(instance.getActiveView(), 'news');
  assert.equal(crumbEl.textContent, 'News');
  assert.equal(renderedNews, true);
});

test('Live Intel: summon simulator detects Vegito Blue and God tiers and handles audio chime', () => {
  const bundle = fs.readFileSync(bundlePath, 'utf8');
  assert.match(bundle, /function launchSimSummon\s*\(/);
  assert.match(bundle, /function playSummonChime\s*\(/);
  assert.match(bundle, /VEGITO BLUE! Guaranteed LR/);
  assert.match(bundle, /Super Saiyan God! Featured SSR!/);
  assert.match(bundle, /function addPulledSsrsToBox\s*\(/);
  assert.match(bundle, /function calculateEventBoxReadiness\s*\(/);
});

test('Live Intel: DokkanDB Summons scraper helpers normalize categories, UTC timestamps, coins, and artwork URLs', async () => {
  const scraper = await import('../scripts/intel-scraper.mjs');
  assert.equal(
    scraper.cleanDokkanMarkup('<color=#ff3250>Dokkan Festival</color>\n{line}'),
    'Dokkan Festival',
  );

  const stoneBanner = scraper.normalizeDokkanDbBanner(
    {
      id: 12630,
      name: 'Dokkan Festival [Tapion]',
      description: 'New Tapion arrives!',
      gasha_category_id: 1,
      open_at: '2026-11-27T06:00:00',
      end_at: '2026-12-22T08:59:59',
      treasure_item_id: 1325,
      banner_url_local: 'https://enaskhebnjtktdfszdcb.supabase.co/storage/v1/object/public/assets/mirror/banners/en/gashasocool/gasha_top_banner_12630.png',
    },
    'global',
  );
  assert.ok(stoneBanner);
  assert.equal(stoneBanner.source, 'dokkandb');
  assert.equal(stoneBanner.sourceId, 12630);
  assert.equal(stoneBanner.gashaCategoryId, 1);
  assert.equal(stoneBanner.summonType, 'stone');
  assert.equal(stoneBanner.startAt, '2026-11-27T06:00:00.000Z');
  assert.equal(stoneBanner.endAt, '2026-12-22T08:59:59.000Z');
  assert.match(stoneBanner.coinImageUrl, /Images_trade_jewel_1325\.png$/);
  assert.equal(stoneBanner.sourceLinks.dokkandb, 'https://www.dokkandb.com/summons/12630');

  const ticketBanner = scraper.normalizeDokkanDbBanner(
    {
      id: 12640,
      name: 'Dokkan Festival Ticket Summon [Tapion]',
      gasha_category_id: 3,
      open_at: '2026-11-27T06:00:00',
      end_at: '2026-12-29T07:59:59',
      treasure_item_id: 0,
    },
    'global',
  );
  assert.ok(ticketBanner);
  assert.equal(ticketBanner.gashaCategoryId, 3);
  assert.equal(ticketBanner.summonType, 'ticket');
  assert.equal(ticketBanner.currencyLabel, 'Tickets');
  assert.equal(ticketBanner.costPerSingle, 1);
  assert.equal(ticketBanner.costPerMulti, 7);

  const friendBanner = scraper.normalizeDokkanDbBanner(
    {
      id: 11126,
      name: 'Friend Summon',
      gasha_category_id: 4,
      open_at: '2015-07-16T06:00:00',
      end_at: '2038-01-01T00:00:00',
      treasure_item_id: 0,
    },
    'global',
  );
  assert.ok(friendBanner);
  assert.equal(friendBanner.gashaCategoryId, 4);
  assert.equal(friendBanner.summonType, 'friend');
  assert.equal(friendBanner.currencyLabel, 'Friend Pts.');
  assert.equal(friendBanner.costPerSingle, 200);
  assert.equal(friendBanner.costPerMulti, 2000);
});

test('Live Intel: DokkanDB-style Summons grid markup, filtering, countdowns, and popup simulator modal work cleanly', () => {
  const indexHtml = fs.readFileSync(path.resolve(process.cwd(), 'index.html'), 'utf8');
  assert.match(indexHtml, /id="banners-category-tabs"/);
  assert.match(indexHtml, /id="banners-search"/);
  assert.match(indexHtml, /id="banners-active-only"/);
  assert.match(indexHtml, /id="banners-cards-grid"/);

  const intelJs = fs.readFileSync(path.resolve(process.cwd(), 'public/js/04b-live-intel.js'), 'utf8');
  const modalRootChildren: Array<{
    className: string;
    innerHTML: string;
    querySelectorAll: (sel: string) => unknown[];
    querySelector: (sel: string) => { addEventListener: () => void; textContent?: string } | null;
    addEventListener: () => void;
    remove: () => void;
  }> = [];

  const docStub = {
    getElementById: (id: string) => {
      if (id === 'modal-root') {
        return {
          querySelectorAll: () => [],
          appendChild: (el: (typeof modalRootChildren)[number]) => {
            modalRootChildren.push(el);
          },
        };
      }
      return null;
    },
    querySelector: () => null,
    querySelectorAll: () => [],
    createElement: () => {
      const el = {
        className: '',
        innerHTML: '',
        querySelectorAll: () => [],
        querySelector: () => ({ addEventListener: () => {}, textContent: '' }),
        addEventListener: () => {},
        remove: () => {},
      };
      return el;
    },
    addEventListener: () => {},
    removeEventListener: () => {},
    body: { contains: () => false },
  };

  const mockState = {
    region: 'global',
    intelData: {},
    box: [],
    simAudio: false,
    bannerFilterCategory: '1',
    bannerSearchQuery: '',
    bannerActiveOnly: true,
  };

  const factory = new Function(
    'window',
    'document',
    'localStorage',
    'state',
    'save',
    'toast',
    'escapeHtml',
    'esc',
    'typed',
    'renderStats',
    'renderBox',
    'icon',
    `${intelJs}\nreturn { unwrapIntelFeedPayload, getFilteredBanners, formatDdbCountdown, formatDdbDateParts, openBannerSimulatorModal };`,
  );

  const h = factory(
    { location: { protocol: 'http:', origin: 'http://localhost:3000' }, setInterval: () => 1, clearInterval: () => {} },
    docStub,
    { getItem: () => null, setItem: () => {} },
    mockState,
    () => {},
    () => {},
    (s: unknown) => String(s == null ? '' : s),
    (s: unknown) => String(s == null ? '' : s),
    (x: unknown) => x,
    () => {},
    () => {},
    () => '',
  );

  const unwrapped = h.unwrapIntelFeedPayload({ ok: true, feed: { events: [], banners: [{ id: 'b1' }], news: [], schedule: [] } });
  assert.equal(unwrapped.banners.length, 1);

  const futureIso = new Date(Date.now() + 86400_000 * 3 + 3665_000).toISOString();
  const pastIso = new Date(Date.now() - 86400_000).toISOString();
  const cdFuture = h.formatDdbCountdown(futureIso, null);
  assert.equal(cdFuture.ended, false);
  assert.equal(cdFuture.hideChip, false);
  assert.match(cdFuture.text, /^3d 1h \d+m \d+s$/);

  const cdPast = h.formatDdbCountdown(pastIso, null);
  assert.equal(cdPast.ended, true);
  assert.equal(cdPast.text, 'Ended');

  const cdPerma = h.formatDdbCountdown('2038-01-01T00:00:00.000Z', null);
  assert.equal(cdPerma.hideChip, true);

  const sampleBanners = [
    { id: 'rec-active', title: 'Dokkan Festival [Tapion]', description: 'Tapion arrives!', gashaCategoryId: 1, status: 'active', endAt: futureIso, featuredRate: 0.05, unfeaturedRate: 0.05, summonType: 'stone' },
    { id: 'stone-ended', title: 'Old Kai Summon', description: 'Elder Kai', gashaCategoryId: 2, status: 'ended', endAt: pastIso, featuredRate: 0.05, unfeaturedRate: 0.05, summonType: 'stone' },
    { id: 'ticket-active', title: 'Tapion Ticket Summon', description: 'Tickets', gashaCategoryId: 3, status: 'active', endAt: futureIso, featuredRate: 0.05, unfeaturedRate: 0.05, summonType: 'ticket' },
    { id: 'friend-active', title: 'Friend Summon', description: 'Friend points', gashaCategoryId: 4, status: 'active', endAt: '2038-01-01T00:00:00.000Z', featuredRate: 0.05, unfeaturedRate: 0.05, summonType: 'friend' },
  ];

  mockState.bannerFilterCategory = '1';
  mockState.bannerActiveOnly = true;
  assert.equal(h.getFilteredBanners(sampleBanners).length, 1);

  mockState.bannerFilterCategory = '2';
  mockState.bannerActiveOnly = true;
  assert.equal(h.getFilteredBanners(sampleBanners).length, 0);

  mockState.bannerActiveOnly = false;
  assert.equal(h.getFilteredBanners(sampleBanners).length, 1);

  mockState.bannerFilterCategory = '3';
  mockState.bannerSearchQuery = 'tapion';
  assert.equal(h.getFilteredBanners(sampleBanners).length, 1);

  h.openBannerSimulatorModal(sampleBanners[0]);
  assert.equal(modalRootChildren.length, 1);
  assert.match(modalRootChildren[0].innerHTML, /class="summon-modal-box"/);
  assert.match(modalRootChildren[0].innerHTML, /Dokkan Festival \[Tapion\]/);
  assert.match(modalRootChildren[0].innerHTML, /Featured characters/);
  assert.match(modalRootChildren[0].innerHTML, /id="sim-multi-btn"/);
});

test('Live Intel: scraper module parses live wiki markup and returns events, banners, and schedule', async (t) => {
  const hosts = ['https://api.dokkandb.com', 'https://dbz-dokkanbattle.fandom.com/api.php'];
  const answers = await Promise.all(hosts.map((u) => fetch(u, { signal: AbortSignal.timeout(8000) }).then((r) => r.status !== 403 && r.status < 500, () => false)));
  if (answers.includes(false)) return t.skip('DokkanDB or Dokkan Wiki cannot be reached from here');
  const { scanLiveIntel } = await import('../scripts/intel-scraper.mjs');
  const feed = await scanLiveIntel({ region: 'global', maxEventDetails: 2, maxBannerDetails: 2 });
  assert.ok(Array.isArray(feed.events), 'feed.events is an array');
  assert.ok(feed.events.length > 0, 'feed.events has items');
  assert.ok(Array.isArray(feed.banners), 'feed.banners is an array');
  assert.ok(feed.banners.length > 0, 'feed.banners has items');
  assert.ok(Array.isArray(feed.schedule), 'feed.schedule is an array');
  assert.equal(feed.region, 'global');
});

test('Live Intel: Windows Build-Ledger-JavaScript.ps1, ai_studio_code.ps1, and local helpers preserve 04b-live-intel.js and expose intel proxy routes', () => {
  const psBuilder = fs.readFileSync(path.resolve(process.cwd(), 'scripts/Build-Ledger-JavaScript.ps1'), 'utf8');
  assert.match(psBuilder, /04b-live-intel\.js/);
  assert.match(psBuilder, /Get-ChildItem[\s\S]*04\*\.js/);

  const syncScript = fs.readFileSync(path.resolve(process.cwd(), 'ai_studio_code.ps1'), 'utf8');
  assert.match(syncScript, /Build-Ledger-JavaScript\.ps1/);

  const psService = fs.readFileSync(path.resolve(process.cwd(), 'scripts/Start-Ledger-Catalog-Service.ps1'), 'utf8');
  assert.match(psService, /fyi-news/);
  assert.match(psService, /wiki-parse/);

  const launcherCs = fs.readFileSync(path.resolve(process.cwd(), 'scripts/SenzuLauncher.cs'), 'utf8');
  assert.match(launcherCs, /\/api\/intel\/fyi-news/);
  assert.match(launcherCs, /\/api\/intel\/wiki-parse/);

  const intelJs = fs.readFileSync(path.resolve(process.cwd(), 'public/js/04b-live-intel.js'), 'utf8');
  assert.match(intelJs, /hydrateEventDetailClient/);
  assert.match(intelJs, /hydrateBannerDetailClient/);
  assert.match(intelJs, /openBannerSimulatorModal/);
  assert.match(intelJs, /event-inspector-head/);
});

test('Dossier popup preserves list/catalog fallback portrait URLs, JP CDN assets, AVIF thumbs, and silhouette placeholder', () => {
  const h = loadStateAndCatalogHelpers();
  const withFallback = h.typed({
    id: '1029481',
    name: 'Super Saiyan Goku',
    imageURL: 'https://static.wikia.nocookie.net/dbz-dokkanbattle/Card_1029480_thumb.png',
    fallbackThumb: 'https://static.wikia.nocookie.net/dbz-dokkanbattle/Card_1029480_fallback.png',
  });
  assert.equal(withFallback.fallbackThumb, 'https://static.wikia.nocookie.net/dbz-dokkanbattle/Card_1029480_fallback.png');

  const boxDetailsCode = fs.readFileSync(path.resolve(process.cwd(), 'public/js/02-box-and-details.js'), 'utf8');
  const synergyCode = fs.readFileSync(path.resolve(process.cwd(), 'public/js/03-team-and-synergy.js'), 'utf8');

  const esc = (v: unknown) =>
    String(v == null ? '' : v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));

  const dossierFactory = new Function(
    'window', 'esc', 'maxLevel', 'maxSA', 'norm', 'state', 'activeView', 'renderTeam', 'renderTraining', '$', '$$',
    'cardAssetId', 'cardCharacterArtUrl', 'cardBgUrl', 'cardEffectUrl', 'cardCutinUrl', 'cardThumbUrl', 'fixCardImageUrl', 'getActiveArtId', 'getActiveThumbUrl',
    `${boxDetailsCode}\n${synergyCode}\nreturn { senzuDossierFallback, dossierStageLayersHtml };`,
  );

  const helpers = dossierFactory(
    { addEventListener: () => {} },
    esc,
    () => 120,
    () => 10,
    (v: unknown) => String(v || '').toLowerCase(),
    { box: [], team: [] },
    'box',
    () => {},
    () => {},
    () => null,
    () => [],
    h.cardAssetId,
    (id: string) => `https://cdn.dokkan.fyi/assets/en/character/card/${h.cardAssetId(id)}/card_${h.cardAssetId(id)}_character.png`,
    (id: string) => `https://cdn.dokkan.fyi/assets/en/character/card/${h.cardAssetId(id)}/card_${h.cardAssetId(id)}_bg.png`,
    (id: string) => `https://cdn.dokkan.fyi/assets/en/character/card/${h.cardAssetId(id)}/card_${h.cardAssetId(id)}_effect.png`,
    h.cardCutinUrl,
    h.cardThumbUrl,
    h.fixCardImageUrl,
    h.getActiveArtId,
    h.getActiveThumbUrl,
  );

  const numericHtml = helpers.dossierStageLayersHtml(
    '1029480',
    'https://static.wikia.nocookie.net/dbz-dokkanbattle/Card_1029480_thumb.png',
    'Super Saiyan Goku',
    false,
    'data:image/png;base64,VISUALREF',
  );
  assert.match(numericHtml, /class="art-initial"/);
  assert.match(numericHtml, /data-fallback-url="https:\/\/static\.wikia\.nocookie\.net\/dbz-dokkanbattle\/Card_1029480_thumb\.png"/);
  assert.match(numericHtml, /data-base-fallback-url="data:image\/png;base64,VISUALREF"/);

  // Verify senzuDossierFallback tries en char, jp char, explicit fallbackUrl, en/jp thumbs, cutins, and baseFallbackUrl
  const classes = new Set<string>();
  const parentClasses = new Set<string>(['has-art']);
  let removed = false;
  const imgStub = {
    src: 'https://cdn.dokkan.fyi/assets/en/character/card/1029480/card_1029480_character.png',
    dataset: {
      fbStep: '0',
      fallbackUrl: 'https://static.wikia.nocookie.net/dbz-dokkanbattle/Card_1029480_thumb.png',
      baseFallbackUrl: 'data:image/png;base64,VISUALREF',
    } as Record<string, string>,
    classList: {
      add: (c: string) => classes.add(c),
      remove: (c: string) => classes.delete(c),
    },
    parentElement: {
      classList: {
        add: (c: string) => parentClasses.add(c),
        remove: (c: string) => parentClasses.delete(c),
      },
    },
    remove: () => { removed = true; },
  };

  const visited: string[] = [];
  for (let i = 0; i < 20 && !removed; i++) {
    helpers.senzuDossierFallback(imgStub, '1029480');
    if (!removed) visited.push(imgStub.src);
  }
  assert.ok(visited.some((u) => u.includes('/assets/jp/character/card/1029480/card_1029480_character.png')));
  assert.ok(visited.includes('https://static.wikia.nocookie.net/dbz-dokkanbattle/Card_1029480_thumb.png'));
  assert.ok(visited.some((u) => u.includes('/assets/en/character/thumb/card_1029480_thumb/card_1029480_thumb.avif')));
  assert.ok(visited.some((u) => u.includes('/assets/jp/character/thumb/card_1029480_thumb/card_1029480_thumb.png')));
  assert.ok(visited.includes('data:image/png;base64,VISUALREF'));
  assert.equal(removed, true);
  assert.equal(parentClasses.has('has-art'), false);
});


test('save keeps the box and units a team points at, and drops session data and the rest of the catalog', () => {
  const h = loadStateAndCatalogHelpers();
  h.state.box = [{ id: '1', name: 'Owned', _selectedArtIdx: 2 }];
  h.state.catalog = [{ id: '1', name: 'Owned' }, { id: '2', name: 'Friend' }, { id: '3', name: 'Neither' }];
  h.state.friend = '2';
  h.state.intelData = { events: [1] };
  const saved = h.persistedState();
  assert.deepEqual(saved.box, [{ id: '1', name: 'Owned' }]);
  assert.deepEqual(saved.catalog.map((c: { id: string }) => c.id), ['2']);
  assert.equal('intelData' in saved, false);
});

// The original update-button bug: an empty answer from the first source counted as success and wiped good data.
function loadSync(answer: (url: string) => unknown) {
  const intelJs = fs.readFileSync(path.resolve(process.cwd(), 'public/js/04b-live-intel.js'), 'utf8');
  const state: Record<string, any> = { region: 'global', box: [], intelData: { events: [{ id: 'old', title: 'Old' }], banners: [], news: [], schedule: [] } };
  const toasts: string[] = [];
  const store: Record<string, string> = {};
  const doc = { getElementById: () => null, querySelector: () => null, querySelectorAll: () => [], addEventListener: () => {} };
  const sync = new Function(
    'window', 'document', 'localStorage', 'state', 'save', 'toast', 'escapeHtml', 'esc', 'typed', 'renderStats', 'renderBox', 'icon', 'fetch',
    `${intelJs}\nreturn syncLiveIntel;`,
  )(
    { location: { protocol: 'http:', origin: 'http://localhost' } }, doc,
    { getItem: (k: string) => store[k] ?? null, setItem: (k: string, v: string) => { store[k] = v; } },
    state, () => {}, (_m: string, kind: string) => { toasts.push(kind); }, String, String, (x: unknown) => x, () => {}, () => {}, () => '',
    async (url: string) => {
      const body = answer(url);
      if (!body) throw new Error('unreachable');
      return { ok: true, status: 200, json: async () => body, text: async () => JSON.stringify(body) };
    },
  );
  return { sync, state, toasts, store };
}
const EMPTY_FEED = { ok: true, feed: { events: [], banners: [], news: [], schedule: [] } };

test('Update skips a source that answers with nothing and uses the next one', async () => {
  const s = loadSync((url) => url.startsWith('/api/intel/feed') ? EMPTY_FEED
    : url.startsWith('http://127.0.0.1:43871/api/intel/feed') ? { ok: true, feed: { events: [{ id: 'new', title: 'New' }], banners: [], news: [], schedule: [] } } : null);
  assert.equal(await s.sync({ force: true }), true);
  assert.equal(s.state.intelData.events[0].id, 'new');
});

test('Update keeps the old data and reports an error when no source has anything', async () => {
  const s = loadSync((url) => (url.includes('/api/intel/feed') ? EMPTY_FEED : null));
  assert.equal(await s.sync({ force: true }), false);
  assert.equal(s.state.intelData.events[0].id, 'old');
  assert.deepEqual(s.toasts, ['error']);
  assert.deepEqual(s.store, {});
});

test('Events: kinds come from the wiki categories, through title normalisation and redirects', async () => {
  const src = fs.readFileSync(bundlePath, 'utf8');
  const start = src.indexOf('async function labelEventKinds(');
  const code = src.slice(start, src.indexOf('\n}\n', start) + 2);
  let asked = '';
  const reply = { query: {
    normalized: [{ from: 'old name', to: 'Old name' }],
    redirects: [{ from: 'Old name', to: 'New Name' }],
    pages: {
      1: { title: 'New Name', categories: [{ title: 'Category:Events' }, { title: 'Category:Story Events' }] },
      2: { title: 'Fearsome Foe', categories: [{ title: 'Category:Challenge Events' }] },
      3: { title: 'Plain Page' },
    },
  } };
  const label = new Function('createTimeoutFetch', `${code}\nreturn labelEventKinds;`)(async (url: string) => {
    asked = url;
    return { ok: true, json: async () => reply };
  });
  const events = [
    { wikiPage: 'old_name', category: 'other' },
    { wikiPage: 'Fearsome_Foe', category: 'story' },
    { wikiPage: 'Plain_Page', category: 'other' },
    { wikiPage: 'Known', category: 'eza' },
    { wikiPage: '', category: 'other' },
  ];
  await label(events);
  assert.deepEqual(events.map((e) => e.category), ['tale', 'challenge', 'other', 'eza', 'other']);
  assert.ok(!asked.includes('Known'));
});

test('Practice pulls: every card comes from the banner list, by rarity and rate', async () => {
  const src = fs.readFileSync(bundlePath, 'utf8');
  const code = src.slice(src.indexOf('const summonPools = {};'), src.indexOf('async function launchSimSummon('));
  const rows = Array.from({ length: 150 }, (_, i) => ({
    id: 1000011 + i * 10, resource_id: 1000010 + i * 10, name: `Card ${i}`, subname: 'T', element: 10, rarity: i < 50 ? 1 : i < 100 ? 2 : 3,
  }));
  const featured = [{ id: '1000011', name: 'Card 0', type: 'UR AGL' }];
  const batches: number[] = [];
  const h = new Function('createTimeoutFetch', 'state', 'isBannerActiveNow', 'clientCleanDokkanMarkup', 'clientMapDokkanElement', 'CLIENT_DDB_API_BASE', 'CLIENT_DDB_STORAGE_BASE',
    `${code}\nreturn { loadSummonPool, drawSummon };`)(
    async (url: string) => ({ ok: true, json: async () => {
      if (url.includes('summon-rates')) {
        if (!url.endsWith('=7')) return [];
        return [{ raw_payload: { steps: [{ gasha_rates: { featured_card_ids: [1000011], normal_card_ids: rows.map((r) => r.id) } }] } }];
      }
      const ids = url.split('=')[1].split(',').map(Number);
      if (url.includes('metadata')) return ids.slice(0, 1).map((id) => ({ card_id: id, awakens_to_lr: true }));
      batches.push(ids.length);
      return rows.filter((r) => ids.slice(0, 60).includes(r.id)); // a server that cuts large requests short
    } }),
    { intelData: { banners: [{ sourceId: 7, summonType: 'stone', title: 'Festival' }] } }, () => true, (s: string) => s, () => 'AGL', 'https://x', 'https://y');

  const pool = await h.loadSummonPool({ sourceId: 7, featuredUnits: featured });
  assert.deepEqual([pool.R.length, pool.SR.length, pool.SSR.length, pool.from], [49, 50, 50, '']);
  assert.ok(batches.some((n) => n <= 24), 'cards a large request left out are asked for again');
  assert.equal(pool.SSR[0].rarity, 'LR');
  assert.match(pool.SR[0].imageURL, /card_1000510_thumb/);
  assert.equal((await h.loadSummonPool({ sourceId: 8 })).from, 'Festival', 'a banner without a list borrows one');

  const banner = { featuredUnits: featured, featuredRate: 0.05, unfeaturedRate: 0.05, srRate: 0.6, gssrFeaturedRate: 0.05, hasGssrTenthSlot: true };
  let seed = 1;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const pulls = Array.from({ length: 2000 }, () => h.drawSummon(banner, pool, 10, random));
  pulls.forEach((p) => assert.match(p[9].rarity, /SSR|LR/));
  const first = pulls.flatMap((p) => p.slice(0, 9));
  const share = (f: (c: any) => boolean) => first.filter(f).length / first.length;
  assert.ok(first.every((c) => /^\d+$/.test(c.id)));
  assert.ok(Math.abs(share((c) => c.isFeatured) - 0.05) < 0.01);
  assert.ok(Math.abs(share((c) => /SSR|LR/.test(c.rarity)) - 0.1) < 0.01);
  assert.ok(Math.abs(share((c) => c.rarity === 'SR') - 0.6) < 0.02);
  assert.equal(h.drawSummon(banner, { SSR: [], SR: [], R: [] }, 10, random).length, 10);
});

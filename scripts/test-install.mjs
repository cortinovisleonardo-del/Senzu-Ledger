// Used by the release workflow to test install.ps1 and the launcher without touching real releases.
//   node scripts/test-install.mjs serve <exe> <version file>        a stand-in for the GitHub releases page
//   node scripts/test-install.mjs move <move-box.html> [channel]    an old file:// box, opened in a real browser
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';

const [, , mode, file, arg] = process.argv;

if (mode === 'serve') {
  http.createServer((req, res) => {
    if (req.url === '/latest') return res.writeHead(302, { Location: `/tag/${fs.readFileSync(arg, 'utf8').trim()}` }).end();
    const exe = fs.readFileSync(file);
    res.writeHead(200, { 'Content-Length': exe.length }).end(exe);
  }).listen(8099, '127.0.0.1');
} else {
  const { chromium } = createRequire(path.join(process.cwd(), 'x.js'))(process.env.PLAYWRIGHT || 'playwright-core');
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'senzu-'));
  const old = path.join(tmp, 'old.html');
  fs.writeFileSync(old, '<title>old copy</title>');
  const context = await chromium.launchPersistentContext(path.join(tmp, 'profile'), arg ? { channel: arg } : {});
  const page = await context.newPage();

  // A browser without an old box says so, and the key still works afterwards.
  await page.goto(pathToFileURL(file).href);
  await page.getByText('No old box in this browser').waitFor();

  await page.goto(pathToFileURL(old).href);
  await page.evaluate(() => {
    const card = (id, name) => ({ id, name, title: 'T<b>é', type: 'STR', rarity: 'UR', level: 80, sa: 3 });
    localStorage.setItem('senzu-ledger-v1', JSON.stringify({
      box: [card('1000010', 'Goku </script>'), card('1000020', 'Vegeta')], catalog: [card('1000030', 'Friend'), card('1000040', 'Unused')],
      team: ['1000010', null, null, null, null, null], friend: '1000030', teamName: 'Old crew', savedTeams: [], resources: { grandKais: 3 },
    }));
    localStorage.setItem('senzu-tv-clips-v1', '{"a":1}');
  });
  await page.goto(pathToFileURL(file).href);
  await page.locator('.character-card').first().waitFor();
  const saved = await page.evaluate(() => ({ url: location.href, clips: localStorage.getItem('senzu-tv-clips-v1'), state: JSON.parse(localStorage.getItem('senzu-ledger-v1')) }));
  assert.match(saved.url, /^http:\/\/127\.0\.0\.1:43875\//);
  assert.deepEqual(saved.state.box.map((c) => [c.name, c.level]), [['Goku </script>', 80], ['Vegeta', 80]]);
  assert.equal(saved.state.box[0].title, 'T<b>é');
  assert.equal(saved.state.teamName, 'Old crew');
  assert.equal(saved.state.resources.grandKais, 3);
  assert.deepEqual(saved.state.catalog.map((c) => c.id), ['1000030']);
  assert.equal(saved.clips, '{"a":1}');

  await page.reload();
  assert.equal(await page.locator('.character-card').count(), 2, 'the box survives a reload');
  await page.goto(pathToFileURL(file).href);
  await page.getByText('already moved').waitFor();
  await context.close();
  console.log('The old box moved.');
}

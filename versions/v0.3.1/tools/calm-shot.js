/* Take one still of a calm room, at a chosen size, with no browser UI.

   Development aid only: it is not loaded by the page and not shipped.
   From the version folder:  bun tools/calm-shot.js field 1280 800

   It copies the build into a 3x3 tiled page so the frame can be checked at
   desktop size, opens it headless, drives the same route a player takes
   (menu → selector → the room), puts the soft clock a fifth of a second
   before one tender beat, and saves the first tile to shots/<room>-<w>.png. */
const path = require('path');
const fs = require('fs');

const room = process.argv[2] || 'field';
const W = parseInt(process.argv[3] || '1280', 10);
const H = parseInt(process.argv[4] || '800', 10);
const root = path.join(__dirname, '..');

function copyDir(from, to) {
  fs.mkdirSync(to, { recursive: true });
  for (const name of fs.readdirSync(from)) {
    const src = path.join(from, name);
    const dst = path.join(to, name);
    if (fs.statSync(src).isDirectory()) copyDir(src, dst);
    else fs.copyFileSync(src, dst);
  }
}

async function main() {
  const tmp = fs.mkdtempSync(path.join(require('os').tmpdir(), 'calm-shot-'));
  for (const part of ['css', 'js']) copyDir(path.join(root, part), path.join(tmp, part));
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  /* The app takes the largest canvas it can; three frames force it to draw at
     a third of the viewport, which is the desktop size we want to see. */
  const frame = '<iframe src="index.html" style="width:' + W + 'px;height:' + H +
    'px;border:0;position:absolute;left:0;top:0"></iframe>';
  fs.writeFileSync(path.join(tmp, 'frame.html'),
    '<!doctype html><body style="margin:0;width:' + W * 3 + 'px;height:' + H * 3 + 'px">' +
    frame + '</body>');
  void html;
  /* Inside a frame, the parent is what has a viewport. */
  fs.writeFileSync(path.join(tmp, 'index.html'),
    html.replace('</head>', '<style>html,body{width:' + W + 'px;height:' + H + 'px;overflow:hidden}</style></head>'));

  const { chromium } = await import('playwright');
  const browser = await chromium.launch({ channel: 'chromium', headless: true });
  const page = await browser.newPage({ viewport: { width: W * 3, height: H * 3 } });
  const errs = [];
  page.on('pageerror', (e) => errs.push(String(e)));
  await page.goto('file:///' + path.join(tmp, 'frame.html').replace(/\\/g, '/'));
  const frameEl = page.frames()[1];
  await frameEl.waitForFunction(() => window.SYN && window.SYN.app && window.SYN.app.running);
  await frameEl.evaluate(() => window.SYN.app.beginFromMenu());
  await page.waitForTimeout(2600);
  await frameEl.evaluate((room) => {
    const a = window.SYN.app;
    const s = a.scene;
    s.selectById('harvest');
    s.selectEnemy(room);
    s.selectEnemy(room);
    s.beginEnter(() => a.startBattle(s.current(), s.currentEncounter()));
    const t0 = performance.now();
    for (let i = 0; i < 30; i++) a.loop(t0 + i * 16);
  }, room);
  await page.waitForTimeout(2400);
  const info = await frameEl.evaluate(() => {
    const a = window.SYN.app;
    const b = a.scene;
    b.useAudioClock = false;
    b.now = function () { return performance.now() / 1000 + this.clockOffset; };
    const n = b.notes.find((x) => x.kind === 'tender' && !x.judged);
    b.clockOffset += (n.time - .2) - (performance.now() / 1000 + b.clockOffset);
    b.enterAt = 0;
    a.advance(performance.now() / 1000, .016);
    return { kitchen: b.kitchen, ar: b.geom.ar, view: a.view.w + 'x' + a.view.h };
  });
  const outDir = path.join(root, 'shots');
  fs.mkdirSync(outDir, { recursive: true });
  const out = path.join(outDir, room + '-' + W + '.png');
  await page.screenshot({ path: out, clip: { x: 0, y: 0, width: W, height: H } });
  await browser.close();
  console.log('saved', out, JSON.stringify(info), errs.length ? 'errors: ' + errs.join(' | ') : 'no errors');
}

main().catch((e) => {
  console.error(String(e && e.stack ? e.stack : e).slice(0, 800));
  process.exit(1);
});

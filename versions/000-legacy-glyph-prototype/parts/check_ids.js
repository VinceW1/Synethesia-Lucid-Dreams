const fs = require('fs');
const body = fs.readFileSync('parts/20_body.html', 'utf8');
const ids = new Set();
const idRe = /id="([^"]+)"/g;
let m;
while ((m = idRe.exec(body))) ids.add(m[1]);
const files = ['30_utils.js','32_data.js','35_save.js','40_audio.js','50_chart.js','60_scene_core.js','61_scene_cozy.js','62_scene_bg.js','63_cozy_ui.js','64_scene_play.js','65_play_art.js','68_gameplay.js','70_logic.js'];
const refs = new Set();
for (const file of files) {
  const src = fs.readFileSync('parts/' + file, 'utf8');
  const re = /\$\('([^']+)'\)/g;
  while ((m = re.exec(src))) refs.add(m[1]);
  const re2 = /getElementById\('([^']+)'\)/g;
  while ((m = re2.exec(src))) refs.add(m[1]);
}
const missing = [...refs].filter(x => !ids.has(x)).sort();
console.log('IDs in markup:', ids.size, 'IDs referenced:', refs.size);
console.log('Missing:', missing.length ? missing.join(', ') : 'none');
const unused = [...ids].filter(x => !refs.has(x)).sort();
console.log('Markup IDs never referenced in JS/CSS id selectors:', unused.join(', '));

const fs = require('fs');
const target = 'parts/60_scene_core.js';
let src = fs.readFileSync(target, 'utf8');
const marker = '  function drawSleeper(';
const idx = src.indexOf(marker);
if (idx < 0) throw new Error('drawSleeper marker not found');
src = src.slice(0, idx) + fs.readFileSync('parts/sleeper_new.js', 'utf8');
fs.writeFileSync(target, src);
console.log('sleeper replaced; file length', src.length);

const fs = require('fs');
const files = [
  'parts/30_utils.js',
  'parts/32_data.js',
  'parts/35_save.js',
  'parts/40_audio.js',
  'parts/50_chart.js',
  'parts/60_scene_core.js',
  'parts/61_scene_cozy.js',
  'parts/62_scene_bg.js',
  'parts/63_cozy_ui.js',
  'parts/64_scene_play.js',
  'parts/65_play_art.js',
  'parts/68_gameplay.js',
  'parts/70_logic.js'
];
const js = files.map(f => fs.readFileSync(f, 'utf8')).join('\n');
try {
  new Function(js);
  console.log('JS syntax OK — ' + js.length + ' chars, ' + js.split('\n').length + ' lines');
} catch (err) {
  console.error('JS syntax error:', err.message);
  process.exit(1);
}

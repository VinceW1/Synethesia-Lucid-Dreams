#!/bin/sh
set -e
cd "$(dirname "$0")/.."
cat parts/00_head.html \
    parts/10_style.css \
    parts/11_cozy.css \
    parts/20_body.html \
    parts/30_utils.js \
    parts/32_data.js \
    parts/35_save.js \
    parts/40_audio.js \
    parts/50_chart.js \
    parts/60_scene_core.js \
    parts/61_scene_cozy.js \
    parts/62_scene_bg.js \
    parts/63_cozy_ui.js \
    parts/64_scene_play.js \
    parts/65_play_art.js \
    parts/68_gameplay.js \
    parts/70_logic.js \
    parts/99_tail.html > index.html
wc -c index.html

#!/usr/bin/env node
/*
  set-version.js — point the live launcher at a different version.

  Usage:
    node tools/set-version.js              list versions
    node tools/set-version.js v0.1.x       make that version live
    node tools/set-version.js --check      verify the current entry is sane

  This only rewrites versions/versions.json. It never touches game code, so a
  rollback cannot break the thing you are rolling back to.
*/
const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const registryPath = path.join(root, 'versions', 'versions.json');

function load() {
  return JSON.parse(fs.readFileSync(registryPath, 'utf8'));
}

function find(reg, id) {
  return (reg.versions || []).find((v) => v.id === id);
}

function exists(rel) {
  return fs.existsSync(path.join(root, rel, 'index.html'));
}

function report(reg) {
  console.log('\nLive version: ' + reg.current + '\n');
  for (const v of reg.versions || []) {
    const live = v.id === reg.current ? '*' : ' ';
    const ok = exists(v.path) ? ' ' : ' (MISSING index.html!)';
    console.log(` ${live} ${v.id.padEnd(8)} ${v.path.padEnd(40)} ${v.label}${ok}`);
  }
  console.log('\nSet with: node tools/set-version.js <id>');
}

const arg = process.argv[2];

if (!arg) {
  report(load());
  process.exit(0);
}

const reg = load();
const entry = arg === '--check' ? find(reg, reg.current) : find(reg, arg);

if (!entry) {
  console.error(`No version "${arg}" in versions/versions.json.`);
  report(reg);
  process.exit(1);
}

if (!exists(entry.path)) {
  console.error(`Refusing to switch: ${entry.path}index.html does not exist.`);
  process.exit(1);
}

if (arg === '--check') {
  console.log(`OK: ${entry.id} -> ${entry.path}`);
  process.exit(0);
}

reg.current = entry.id;
reg.updated = new Date().toISOString().slice(0, 10);
fs.writeFileSync(registryPath, JSON.stringify(reg, null, 2) + '\n');

console.log(`Live version is now ${entry.id} (${entry.path}).`);
console.log('Refresh index.html — no redeploy of the game folder needed.');

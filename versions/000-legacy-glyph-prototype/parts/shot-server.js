const fs = require('fs');
const path = require('path');
const dir = path.join(import.meta.dir, 'shots');
fs.mkdirSync(dir, { recursive: true });

Bun.serve({
  hostname: '127.0.0.1',
  port: 8788,
  async fetch(req) {
    const url = new URL(req.url);
    const headers = { 'Access-Control-Allow-Origin': '*' };
    if (req.method === 'OPTIONS') return new Response('', { headers });
    if (req.method === 'POST') {
      const text = await req.text();
      const match = /^data:image\/(png|jpeg|jpg);base64,([\s\S]+)$/.exec(text);
      if (!match) return new Response('not an image', { status: 400, headers });
      const ext = match[1] === 'jpeg' || match[1] === 'jpg' ? 'jpg' : 'png';
      const name = (url.pathname.replace(/[^a-zA-Z0-9._-]/g, '') || 'shot') + '.' + ext;
      fs.writeFileSync(path.join(dir, name), Buffer.from(match[2], 'base64'));
      console.log('saved', name, match[2].length);
      return new Response('saved', { headers });
    }
    return new Response('shot server ready', { headers });
  }
});
console.log('shot server on http://127.0.0.1:8788');

/* Root preview server for the versioned repo. Bun only, no dependencies.
   Serves the launcher, versions/ and current/ so index.html can route. */
const root = import.meta.dir + '/../';
const requested = Number(process.env.PORT);
const port = Number.isFinite(requested) && requested > 0 ? requested : 4181;

const types = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.woff2': 'font/woff2'
};

Bun.serve({
  hostname: '127.0.0.1',
  port,
  async fetch(req) {
    const url = new URL(req.url);
    let path = decodeURIComponent(url.pathname);
    if (path === '/') path = '/index.html';
    /* A folder URL must serve its index.html, exactly like a real static host.
       Without this, /current/ 404s even though the game is fine. */
    if (path.endsWith('/')) path += 'index.html';
    if (path.includes('..')) return new Response('Not found', { status: 404 });
    const full = root + path.replace(/^\/+/, '');
    const file = Bun.file(full);
    if (!(await file.exists())) return new Response('Not found', { status: 404 });
    const ext = path.slice(path.lastIndexOf('.')).toLowerCase();
    return new Response(file, {
      headers: {
        'content-type': types[ext] || 'application/octet-stream',
        'cache-control': 'no-store',
        'x-content-type-options': 'nosniff'
      }
    });
  }
});

console.log('synesthesia root listening on http://127.0.0.1:' + port);

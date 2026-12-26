const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { parseCanvasFeed } = require('./ical');
const { createLocalAI } = require('./local-ai');
const localAI = createLocalAI();

const root = path.resolve(__dirname, '..');
const files = {
  '/': ['index.html', 'text/html; charset=utf-8'],
  '/index.html': ['index.html', 'text/html; charset=utf-8'],
  '/styles.css': ['styles.css', 'text/css; charset=utf-8'],
  '/study-classes.js': ['study-classes.js', 'text/javascript; charset=utf-8'],
  '/assignment-views.js': ['assignment-views.js', 'text/javascript; charset=utf-8'],
  '/study-utils.js': ['study-utils.js', 'text/javascript; charset=utf-8'],
  '/backup.js': ['backup.js', 'text/javascript; charset=utf-8'],
  '/workspace-tools.js': ['workspace-tools.js', 'text/javascript; charset=utf-8'],
  '/note-blocks.js': ['note-blocks.js', 'text/javascript; charset=utf-8'],
  '/note-graph.js': ['note-graph.js', 'text/javascript; charset=utf-8'],
  '/wiki-links.js': ['wiki-links.js', 'text/javascript; charset=utf-8'],
  '/markdown-core.js': ['markdown-core.js', 'text/javascript; charset=utf-8'],
  '/vendor/markdown.js': ['vendor/markdown.js', 'text/javascript; charset=utf-8'],
  '/vendor/markdown.css': ['vendor/markdown.css', 'text/css; charset=utf-8'],
  '/app.js': ['app.js', 'text/javascript; charset=utf-8'],
  '/cover.svg': ['cover.svg', 'image/svg+xml']
};
function json(res, status, body) {
  res.writeHead(status, {'Content-Type':'application/json; charset=utf-8'});
  res.end(JSON.stringify(body));
}
const server = http.createServer(async function (req, res) {
  const pathname = new URL(req.url, 'http://localhost').pathname;
  if (pathname === '/api/ai/status' && req.method === 'GET') {
    json(res,200,await localAI.status());
    return;
  }
  if (pathname === '/api/ai/generate' && req.method === 'POST') {
    try {
      let body = '';
      for await (const chunk of req) {
        body += chunk.toString();
        if (body.length > 20000) throw new Error('The source is too long.');
      }
      const input = JSON.parse(body);
      json(res,200,await localAI.generate(input.kind,input.source));
    } catch (error) {
      const message = error.name === 'TimeoutError' ? 'Ollama took too long. Try a shorter source.' :
        error instanceof SyntaxError ? 'Invalid request.' :
        error.message === 'fetch failed' ? 'Ollama is unavailable.' : error.message;
      json(res,400,{error:message || 'Local AI is unavailable.'});
    }
    return;
  }
  if (pathname === '/api/status' && req.method === 'GET') {
    json(res, 200, {app:'study-hub'});
    return;
  }
  if (pathname === '/api/canvas/import' && req.method === 'POST') {
    if (!process.env.CANVAS_FEED_URL) {
      json(res, 503, {error:'Add CANVAS_FEED_URL to your local .env file and restart the server.'});
      return;
    }
    try {
      const response = await fetch(process.env.CANVAS_FEED_URL, {signal:AbortSignal.timeout(15000)});
      if (!response.ok) throw new Error('Feed unavailable');
      const text = await response.text();
      if (!text.includes('BEGIN:VCALENDAR')) throw new Error('Invalid feed');
      json(res, 200, {assignments:parseCanvasFeed(text)});
    } catch (error) {
      json(res, 502, {error:'Could not read the Canvas calendar feed. Check your local configuration.'});
    }
    return;
  }
  if (req.method === 'GET' && /^\/vendor\/fonts\/[a-zA-Z0-9_-]+\.(woff2|woff|ttf)$/.test(pathname)) {
    const extension = path.extname(pathname).slice(1);
    fs.readFile(path.join(root,pathname.slice(1)),function (error,content) {
      if (error) { res.writeHead(404); res.end(); return; }
      res.writeHead(200,{'Content-Type':'font/' + extension}); res.end(content);
    });
    return;
  }
  if (req.method === 'GET' && Object.hasOwn(files, pathname)) {
    const file = files[pathname];
    fs.readFile(path.join(root, file[0]), function (error, content) {
      if (error) { res.writeHead(500); res.end('Could not load file.'); return; }
      res.writeHead(200, {'Content-Type':file[1]});
      res.end(content);
    });
    return;
  }
  res.writeHead(404);
  res.end('Not found');
});
module.exports = { server };
if (require.main === module) {
  const port = Number(process.env.PORT || 8000);
  server.listen(port, '127.0.0.1', function () {
    console.log('Study Hub is running at http://localhost:' + port);
  });
}

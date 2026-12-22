import http from 'node:http';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root = path.dirname(fileURLToPath(import.meta.url));
const types = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.map': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.wav': 'audio/wav' };
// The Content Studio saves reviewed packs into content/ (docs/content-pipeline.md). Only this machine can reach the server;
// the header and origin checks keep other web pages out, and only existing packs with valid entries are written.
async function saveContent(req, res) {
  const say = (code, body) => { res.writeHead(code, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(body)); };
  const host = req.headers.host ?? '', local = /^(localhost|127\.0\.0\.1)(:\d+)?$/.test(host);
  if (!local || req.headers.origin !== `http://${host}` || req.headers['x-content-studio'] !== '1') return say(403, { error: 'Only the Content Studio on this computer can save.' });
  try {
    let text = ''; for await (const part of req) { text += part; if (text.length > 2e7) return say(413, { error: 'That is too much at once.' }); }
    const { saveReview } = await import('./scripts/content-save.mjs');
    say(200, await saveReview(JSON.parse(text)));
  } catch (e) { say(400, { error: e.message }); }
}
http.createServer(async (req, res) => {
  if (req.method === 'POST' && req.url === '/content/save') return saveContent(req, res);
  try {
    const pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
    const file = path.resolve(root, '.' + (pathname.endsWith('/') ? pathname + 'index.html' : pathname));
    if (!file.startsWith(root + path.sep)) { res.writeHead(403).end(); return; }
    const data = await readFile(file);
    res.writeHead(200, { 'Content-Type': types[path.extname(file)] || 'application/octet-stream' });
    res.end(data);
  } catch { res.writeHead(404).end('Not found'); }
}).listen(Number(process.env.PORT) || 3000, '127.0.0.1', () => console.log('Rap Lab: http://localhost:3000'));

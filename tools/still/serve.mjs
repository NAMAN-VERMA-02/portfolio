// node tools/still/serve.mjs <output folder>   Serves the renderer on 5199 and writes the pictures it sends back.
import { createServer } from 'node:http';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { join } from 'node:path';

const here = import.meta.dirname, out = process.argv[2] || join(here, 'out');
await mkdir(out, { recursive: true });
createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  try {
    if (req.method === 'POST' && url.pathname === '/save') {
      const name = url.searchParams.get('name');
      if (!/^[\w-]+$/.test(name)) throw new Error('bad name');
      const parts = []; for await (const p of req) parts.push(p);
      await writeFile(join(out, `${name}.png`), Buffer.concat(parts));
      return res.end('ok');
    }
    const file = { '/': 'index.html', '/scene.glsl': 'scene.glsl' }[url.pathname];
    if (!file) { res.statusCode = 404; return res.end(); }
    res.setHeader('content-type', file.endsWith('html') ? 'text/html; charset=utf-8' : 'text/plain; charset=utf-8');
    res.setHeader('cache-control', 'no-store');
    return res.end(await readFile(join(here, file)));
  } catch (e) { res.statusCode = 500; return res.end(String(e)); }
}).listen(5199, '127.0.0.1', () => console.log('http://localhost:5199'));

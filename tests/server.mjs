// Serves the built site the way GitHub Pages does: folders by their index.html, and 404.html for anything missing.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const TYPES = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.png': 'image/png', '.mp4': 'video/mp4', '.woff2': 'font/woff2', '.md': 'text/markdown', '.txt': 'text/plain', '.xml': 'application/xml' };

export function serve(port, folder = 'public') {
  const server = createServer(async (request, response) => {
    let path = normalize(decodeURIComponent(new URL(request.url, 'http://x').pathname));
    if (path.endsWith('/')) path += 'index.html';
    const send = (status, file, body) => response.writeHead(status, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream' }).end(body);
    try { send(200, path, await readFile(join(folder, path))); }
    catch { send(404, '404.html', await readFile(join(folder, '404.html'))); }
  });
  return new Promise((ready) => { server.listen(port, () => ready(server)); });
}

if (process.argv[1] === fileURLToPath(import.meta.url)) await serve(Number(process.argv[2] ?? 4173));

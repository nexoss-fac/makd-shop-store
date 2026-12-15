import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { loadPublicCatalog, loadPublicImage } from './api/catalog.js';
const assets = {
  '/': ['index.html', 'text/html; charset=utf-8'],
  '/styles.css': ['styles.css', 'text/css; charset=utf-8'],
  '/app.js': ['app.js', 'application/javascript; charset=utf-8'],
};
const json = (res, status, data) => {
  res.writeHead(status, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' });
  res.end(JSON.stringify(data));
};
http.createServer(async (req, res) => {
  res.setHeader('X-Content-Type-Options','nosniff');
  res.setHeader('Referrer-Policy','strict-origin-when-cross-origin');
  res.setHeader('Content-Security-Policy',"default-src 'self'; img-src 'self' https:; font-src 'self' https://fonts.gstatic.com; style-src 'self' https://fonts.googleapis.com; frame-ancestors 'none'; object-src 'none'; base-uri 'none'");
  if (req.method !== 'GET') { res.setHeader('Allow','GET'); return json(res,405,{ success:false }); }
  const url = new URL(req.url, 'http://localhost');
  try {
    if (url.pathname === '/api/catalog') return json(res,200,await loadPublicCatalog());
    if (url.pathname === '/api/image') {
      const image = await loadPublicImage(url.searchParams.get('id'));
      if (!image) return res.writeHead(404).end();
      return res.writeHead(200, { 'Content-Type': image.type, 'Cache-Control':'private, max-age=300' }).end(image.body);
    }
    if (url.pathname === '/health') return json(res,200,{ok:true});
    const asset = Object.hasOwn(assets, url.pathname) && assets[url.pathname];
    if (!asset) return res.writeHead(404).end();
    const content = await readFile(new URL(asset[0], import.meta.url));
    return res.writeHead(200, { 'Content-Type':asset[1], 'Cache-Control':'public, max-age=60' }).end(content);
  } catch { return json(res,503,{success:false,error:'Catálogo temporalmente no disponible'}); }
}).listen(Number(process.env.PORT || 3000),'0.0.0.0');

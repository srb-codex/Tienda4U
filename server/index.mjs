import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { createCatalogService } from './catalog.mjs';

const files = new Map([
  ['/', ['index.html', 'text/html; charset=utf-8']],
  ['/manifest.webmanifest', ['manifest.webmanifest', 'application/manifest+json']],
  ['/icons/icon-192.png', ['icons/icon-192.png', 'image/png']],
  ['/icons/icon-512.png', ['icons/icon-512.png', 'image/png']],
  ['/icons/apple-touch-icon.png', ['icons/apple-touch-icon.png', 'image/png']],
  ['/store.css', ['store.css', 'text/css; charset=utf-8']],
  ['/store.js', ['store.js', 'text/javascript; charset=utf-8']],
  ['/image-share.mjs', ['image-share.mjs', 'text/javascript; charset=utf-8']],
  ['/catalog-contract.mjs', ['catalog-contract.mjs', 'text/javascript; charset=utf-8']],
  ['/entry-dates.mjs', ['entry-dates.mjs', 'text/javascript; charset=utf-8']],
  ['/offer-media.mjs', ['offer-media.mjs', 'text/javascript; charset=utf-8']],
]);

export function createCatalogServer(getCatalog = createCatalogService()) {
  return createServer(async (request, response) => {
    const path = request.url?.split('?')[0];
    const file = files.get(path);
    if (!file && path !== '/api/catalog') {
      reply(response, 404, { error: 'Ruta no encontrada' });
      return;
    }
    if (request.method !== 'GET') {
      response.setHeader('Allow', 'GET');
      reply(response, 405, { error: 'Método no permitido' });
      return;
    }
    if (file) {
      await serveFile(response, file);
      return;
    }

    try {
      reply(response, 200, await getCatalog());
    } catch (error) {
      console.error('Catálogo no disponible:', error.message);
      reply(response, 503, { error: 'No se pudo actualizar la tienda' });
    }
  });
}

async function serveFile(response, [name, contentType]) {
  try {
    const body = await readFile(new URL(`../app/${name}`, import.meta.url));
    response.writeHead(200, {
      'Content-Type': contentType,
      'Cache-Control': 'no-cache',
    });
    response.end(body);
  } catch (error) {
    console.error('Archivo no disponible:', error.message);
    reply(response, 500, { error: 'No se pudo cargar la página' });
  }
}

function reply(response, status, body) {
  response.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  });
  response.end(JSON.stringify(body));
}

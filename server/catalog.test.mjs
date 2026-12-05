import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createCatalogService, normalizeCatalog } from './catalog.mjs';

const updatedAt = '2026-12-05T00:00:09.167Z';

function shop(sections = []) {
  return { data: { updatedAt, stale: false, sections } };
}

test('normaliza la rotación vigente y conserva los datos de las ofertas', () => {
  const bundle = {
    itemKey: 'fn:bundle:sample',
    name: 'Lote de prueba',
    type: 'Bundle',
    images: { card: 'https://example.test/card.webp' },
    price: { amount: 1200, currency: 'V-Bucks' },
    availability: { from: '2026-12-05T00:00:00Z', until: '2026-12-07T23:59:59Z' },
    contents: [{ itemKey: 'fn:item:backpack', name: 'Mochila', type: 'Back Bling', quantity: 1 }],
  };
  const catalog = normalizeCatalog(shop([
    { title: 'Invierno', items: [bundle] },
    { title: 'Mañana', upcoming: true, items: [] },
    { title: 'Música', items: [{ id: 'song', name: 'Canción', type: 'Jam Track · Artista' }] },
  ]));

  assert.deepEqual(catalog.sections.map(section => section.title), ['Invierno', 'Música']);
  const offer = catalog.sections[0].offers[0];
  assert.equal(offer.id, bundle.itemKey);
  assert.equal(offer.type, bundle.type);
  assert.equal(offer.thumbnail, bundle.images.card);
  assert.deepEqual(offer.price, { ...bundle.price, label: null });
  assert.equal(offer.enteredAt, bundle.availability.from);
  assert.equal(offer.leavesAt, bundle.availability.until);
  assert.equal(offer.cosmetics[0].id, 'fn:item:backpack');

  const song = catalog.sections[1].offers[0];
  assert.equal(song.type, 'Jam Track');
  assert.equal(song.artist, 'Artista');
  assert.equal(song.enteredAt, null);
  assert.equal(song.leavesAt, null);
  assert.equal(song.price.amount, null);
});

test('la tienda vacía es válida y una respuesta desactualizada o inválida falla', () => {
  assert.deepEqual(normalizeCatalog(shop()).sections, []);
  assert.throws(() => normalizeCatalog({ data: { ...shop().data, stale: true } }), /desactualizada/);
  assert.throws(() => normalizeCatalog({}), /inválida/);
});

test('comparte peticiones y respeta el cierre de la rotación al usar la caché', async () => {
  let now = Date.parse(updatedAt);
  let requests = 0;
  const getCatalog = createCatalogService({
    now: () => now,
    fetchShop: async () => {
      requests++;
      return Response.json({ data: { ...shop().data, expiresAt: '2026-12-05T00:01:00Z' } });
    },
  });

  await Promise.all([getCatalog(), getCatalog()]);
  await getCatalog();
  assert.equal(requests, 1);
  now = Date.parse('2026-12-05T00:01:00Z');
  await getCatalog();
  assert.equal(requests, 2);
});

test('una consulta fallida se puede reintentar', async () => {
  let requests = 0;
  const getCatalog = createCatalogService({
    fetchShop: async () => ++requests === 1
      ? new Response(null, { status: 429 })
      : Response.json(shop()),
  });

  await assert.rejects(getCatalog(), /HTTP 429/);
  assert.deepEqual((await getCatalog()).sections, []);
});

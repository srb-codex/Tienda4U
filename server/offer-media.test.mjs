import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import { clearMediaCache, hasCatalogMedia, lookupCatalogMedia } from '../app/offer-media.mjs';

beforeEach(() => {
  clearMediaCache();
});

test('hasCatalogMedia cubre cosméticos BR y lotes con componentes BR, excluyendo pistas y calzado', () => {
  for (const type of ['Outfit', 'Emote', 'Pickaxe', 'Back Bling', 'Glider', 'Wrap']) {
    assert.equal(hasCatalogMedia({ id: 'fn:item:Test_Item', type }), true, `debe cubrir ${type}`);
  }
  assert.equal(hasCatalogMedia({
    id: 'fn:bundle:TestBundle',
    type: 'Bundle',
    cosmetics: [{ id: 'fn:item:Character_SnowyPeas', type: 'Outfit', name: 'Chilly' }],
  }), true);
  assert.equal(hasCatalogMedia({ id: 'fn:bundle:Empty', type: 'Bundle', cosmetics: [] }), false);

  for (const type of ['Jam Track', 'Shoes', 'Sidekick', 'Wheel']) {
    assert.equal(hasCatalogMedia({ id: 'fn:item:Other_Item', type }), false, `no debe consultar ${type}`);
  }
});

test('usa fortnite-api.com como primera opción sin llamar a fn-api.cc cuando hay showcaseVideo', async () => {
  const calls = [];
  const fetchImpl = async url => {
    calls.push(url);
    return Response.json({
      data: {
        id: 'Character_SnowyPeas',
        showcaseVideo: 'LqWnOuDpUhg',
        images: { featured: 'https://fortnite-api.com/images/cosmetics/br/character_snowypeas/featured.png' },
      },
    });
  };

  const media = await lookupCatalogMedia(
    { id: 'fn:item:Character_SnowyPeas', type: 'Outfit', name: 'Chilly' },
    undefined,
    { fetchImpl },
  );

  assert.equal(calls.length, 1);
  assert.match(calls[0], /^https:\/\/fortnite-api\.com\/v2\/cosmetics\/br\/Character_SnowyPeas$/);
  assert.deepEqual(media, {
    showcaseVideoId: 'LqWnOuDpUhg',
    outfitImage: 'https://fortnite-api.com/images/cosmetics/br/character_snowypeas/featured.png',
  });
});

test('cae a fn-api.cc cuando falta showcaseVideo o falla fortnite-api.com y conserva la exclusión de FrigidPoppet', async () => {
  const fetchImpl = async url => {
    if (url.startsWith('https://fortnite-api.com/')) {
      return new Response(null, { status: 500 });
    }
    if (url.includes('character_frigidpoppet')) {
      return Response.json({
        data: {
          id: 'Character_FrigidPoppet',
          images: { render: 'https://cdn.fn-api.cc/renders/character_frigidpoppet.png' },
          media: {
            source: 'itemshop',
            video: {
              'turntable-1260x1260.mp4': 'https://cdn.fn-api.cc/media/video/character_frigidpoppet_f/turntable-1260x1260.mp4',
            },
          },
        },
      });
    }
    return Response.json({
      data: {
        id: 'EID_Sample',
        media: {
          source: 'itemshop',
          video: {
            'turntable-1280x1280.webm': 'https://cdn.fn-api.cc/media/video/eid_sample/turntable-1280x1280.webm',
          },
        },
      },
    });
  };

  const emoteMedia = await lookupCatalogMedia(
    { id: 'fn:item:EID_Sample', type: 'Emote', name: 'Sample' },
    undefined,
    { fetchImpl },
  );
  assert.deepEqual(emoteMedia, {
    videoSources: ['https://cdn.fn-api.cc/media/video/eid_sample/turntable-1280x1280.webm'],
  });

  const frigidMedia = await lookupCatalogMedia(
    { id: 'fn:item:Character_FrigidPoppet', type: 'Outfit', name: 'Alpine Lexa' },
    undefined,
    { fetchImpl },
  );
  assert.deepEqual(frigidMedia, {
    outfitImage: 'https://cdn.fn-api.cc/renders/character_frigidpoppet.png',
  });
});

test('no consulta fn-api.cc para picos u otros cosméticos BR sin showcaseVideo', async () => {
  const calls = [];
  const fetchImpl = async url => {
    calls.push(url);
    return Response.json({
      data: {
        id: 'Pickaxe_Sample',
        showcaseVideo: null,
        images: { featured: 'https://example.test/pickaxe.png' },
      },
    });
  };

  const media = await lookupCatalogMedia(
    { id: 'fn:item:Pickaxe_Sample', type: 'Pickaxe', name: 'Sample Pick' },
    undefined,
    { fetchImpl },
  );

  assert.equal(calls.length, 1);
  assert.match(calls[0], /^https:\/\/fortnite-api\.com\//);
  assert.deepEqual(media, {});
});

test('reintenta la fuente principal después de un 503 aunque la alternativa responda sin vídeo', async () => {
  let primaryCalls = 0;
  const fetchImpl = async url => {
    if (url.startsWith('https://fortnite-api.com/')) {
      if (++primaryCalls === 1) return new Response(null, { status: 503 });
      return Response.json({ data: { id: 'EID_Sample', showcaseVideo: 'LqWnOuDpUhg' } });
    }
    return Response.json({ data: { id: 'EID_Sample' } });
  };
  const offer = { id: 'fn:item:EID_Sample', type: 'Emote' };

  assert.deepEqual(await lookupCatalogMedia(offer, undefined, { fetchImpl }), {});
  assert.deepEqual(await lookupCatalogMedia(offer, undefined, { fetchImpl }), { showcaseVideoId: 'LqWnOuDpUhg' });
  assert.equal(primaryCalls, 2);
});

test('reintenta la fuente alternativa después de un 503 aunque la principal responda sin vídeo', async () => {
  let fallbackCalls = 0;
  const clip = 'https://cdn.fn-api.cc/media/video/eid_sample/turntable-1280x1280.webm';
  const fetchImpl = async url => {
    if (url.startsWith('https://fortnite-api.com/')) return Response.json({ data: { id: 'EID_Sample' } });
    if (++fallbackCalls === 1) return new Response(null, { status: 503 });
    return Response.json({ data: { id: 'EID_Sample', media: { source: 'itemshop', video: { clip } } } });
  };
  const offer = { id: 'fn:item:EID_Sample', type: 'Emote' };

  assert.deepEqual(await lookupCatalogMedia(offer, undefined, { fetchImpl }), {});
  assert.deepEqual(await lookupCatalogMedia(offer, undefined, { fetchImpl }), { videoSources: [clip] });
  assert.equal(fallbackCalls, 2);
});

test('para Bundle prioriza Outfit sobre Back Bling y se detiene al encontrar showcaseVideo', async () => {
  const calls = [];
  const fetchImpl = async url => {
    calls.push(url);
    if (url.endsWith('/Character_SnowyPeas')) {
      return Response.json({
        data: { id: 'Character_SnowyPeas', showcaseVideo: 'LqWnOuDpUhg' },
      });
    }
    return Response.json({
      data: { id: 'Backpack_SnowyPeas', showcaseVideo: 'SHOULD_NOT_WIN' },
    });
  };

  const media = await lookupCatalogMedia({
    id: 'fn:bundle:FrigidPoppet_Bundle',
    type: 'Bundle',
    name: 'Alpine Lexa & Chilly Bundle',
    cosmetics: [
      { id: 'fn:item:Backpack_SnowyPeas', type: 'Back Bling', name: 'Emergency Carrot' },
      { id: 'fn:item:Character_SnowyPeas', type: 'Outfit', name: 'Chilly' },
    ],
  }, undefined, { fetchImpl });

  assert.equal(calls.length, 1);
  assert.match(calls[0], /\/Character_SnowyPeas$/);
  assert.deepEqual(media, {
    showcaseVideoId: 'LqWnOuDpUhg',
    showcaseItemName: 'Chilly',
  });
});

test('rechaza showcaseVideo malformado y usa respaldo si aplica', async () => {
  const fetchImpl = async url => {
    if (url.startsWith('https://fortnite-api.com/')) {
      return Response.json({
        data: { id: 'EID_Evil', showcaseVideo: '../evil?autoplay=1' },
      });
    }
    return Response.json({
      data: {
        id: 'EID_Evil',
        media: {
          source: 'itemshop',
          video: {
            'turntable-1280x1280.mp4': 'https://cdn.fn-api.cc/media/video/eid_evil/turntable-1280x1280.mp4',
          },
        },
      },
    });
  };

  const media = await lookupCatalogMedia(
    { id: 'fn:item:EID_Evil', type: 'Emote', name: 'Evil' },
    undefined,
    { fetchImpl },
  );

  assert.equal(media.showcaseVideoId, undefined);
  assert.deepEqual(media.videoSources, [
    'https://cdn.fn-api.cc/media/video/eid_evil/turntable-1280x1280.mp4',
  ]);
});

test('reutiliza la caché en memoria en consultas repetidas del mismo offer.id', async () => {
  let requests = 0;
  const fetchImpl = async () => {
    requests++;
    return Response.json({
      data: { id: 'Glider_Test', showcaseVideo: 'abc123DEF45' },
    });
  };
  const offer = { id: 'fn:item:Glider_Test', type: 'Glider', name: 'Test Glider' };

  const first = await lookupCatalogMedia(offer, undefined, { fetchImpl });
  const second = await lookupCatalogMedia(offer, undefined, { fetchImpl });

  assert.equal(requests, 1);
  assert.deepEqual(first, { showcaseVideoId: 'abc123DEF45' });
  assert.deepEqual(second, first);
});

test('Alpine Lexa conserva la imagen individual y no consulta el vídeo automático', async () => {
  const offer = { id: 'fn:item:Character_FrigidPoppet', type: 'Outfit' };
  const lookup = await lookupCatalogMedia(offer, undefined, {
    fetchImpl: async () => assert.fail('La ficha verificada no necesita consultar otro vídeo'),
  });

  assert.deepEqual(lookup, {
    outfitImage: 'https://cdn.fn-api.cc/renders/character_frigidpoppet.png',
  });
});

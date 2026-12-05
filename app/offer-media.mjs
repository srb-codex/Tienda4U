const modelViewerUrl = 'https://cdn.jsdelivr.net/npm/@google/model-viewer@4.1.0/dist/model-viewer.min.js';

const fortniteApiEndpoint = 'https://fortnite-api.com/v2/cosmetics/br/';
const mediaOrigin = 'https://cdn.fn-api.cc';
const mediaEndpoint = 'https://prod.fn-api.cc/v1/cosmetics/br/';
const youtubeIdPattern = /^[A-Za-z0-9_-]{11}$/;
const itemIdPattern = /^fn:item:[a-z0-9_]+$/i;
const brMediaTypes = new Set(['Outfit', 'Emote', 'Pickaxe', 'Back Bling', 'Glider', 'Wrap']);
const fnApiFallbackTypes = new Set(['Outfit', 'Emote']);
const bundleTypePriority = new Map([
  ['Outfit', 0],
  ['Emote', 1],
  ['Pickaxe', 2],
  ['Glider', 3],
  ['Wrap', 4],
  ['Back Bling', 5],
]);
const MAX_BUNDLE_LOOKUPS = 4;

const doubleAgentIds = new Set([
  'cid_786_athena_commando_f_cavalrybandit_ghost',
  'cid_787_athena_commando_m_heist_ghost',
  'cid_788_athena_commando_m_mastermind_ghost',
]);

const alpineLexaId = 'fn:item:Character_FrigidPoppet';
const alpineLexaImage = `${mediaOrigin}/renders/character_frigidpoppet.png`;

const verifiedMedia = new Map([
  [alpineLexaId, { youtubeId: 'Mziqni7zM8M', youtubeAuthor: 'Dr Cacahuette', outfitImage: alpineLexaImage }],
  ['fn:item:EID_DailyDose', { youtubeId: '-_kVDqap08I' }],
  ['fn:item:EID_NewMoon', { youtubeId: 'Ec5l7UUHlzQ' }],
  ['fn:item:EID_PeonyPizza', { youtubeId: 'dvOvdX2TTqg' }],
]);

const cosmeticCache = new Map();
const mediaCache = new Map();
let viewerModule;

export function clearMediaCache() {
  cosmeticCache.clear();
  mediaCache.clear();
}

export function mediaForOffer(offer) {
  return verifiedMedia.get(offer.id) ?? {};
}

function bundleCandidates(offer) {
  const seen = new Set();
  const candidates = [];
  for (const cosmetic of offer?.cosmetics ?? []) {
    if (!brMediaTypes.has(cosmetic?.type) || !itemIdPattern.test(cosmetic?.id ?? '')) continue;
    const normalizedId = cosmetic.id.toLowerCase();
    if (seen.has(normalizedId)) continue;
    seen.add(normalizedId);
    candidates.push(cosmetic);
  }
  return candidates.sort((a, b) => bundleTypePriority.get(a.type) - bundleTypePriority.get(b.type));
}

export function hasCatalogMedia(offer) {
  if (brMediaTypes.has(offer?.type) && itemIdPattern.test(offer?.id ?? '')) return true;
  return offer?.type === 'Bundle' && bundleCandidates(offer).length > 0;
}

function createFetchSignal(signal) {
  const timeout = AbortSignal.timeout(7_000);
  return signal ? AbortSignal.any([signal, timeout]) : timeout;
}

async function fetchFortniteApiCosmetic(rawId, signal, { fetchImpl = fetch, useCache = true } = {}) {
  const key = rawId.toLowerCase();
  if (useCache && cosmeticCache.has(key)) return cosmeticCache.get(key);

  const response = await fetchImpl(fortniteApiEndpoint + encodeURIComponent(rawId), {
    signal: createFetchSignal(signal),
  });
  if (response.status === 404) {
    const empty = {};
    if (useCache) cosmeticCache.set(key, empty);
    return empty;
  }
  if (!response.ok) throw new Error('No se pudo consultar Fortnite-API');

  const { data } = await response.json();
  if (data?.id?.toLowerCase() !== key) return {};

  const showcaseVideo = typeof data.showcaseVideo === 'string' && youtubeIdPattern.test(data.showcaseVideo)
    ? data.showcaseVideo
    : undefined;
  const featuredImage = typeof data.images?.featured === 'string' ? data.images.featured : undefined;

  const result = {
    ...(showcaseVideo ? { showcaseVideoId: showcaseVideo } : {}),
    ...(featuredImage ? { featuredImage } : {}),
  };
  if (useCache) cosmeticCache.set(key, result);
  return result;
}

async function fetchFnApiFallback(rawId, offerType, signal, { fetchImpl = fetch } = {}) {
  const id = rawId.toLowerCase();
  const response = await fetchImpl(mediaEndpoint + encodeURIComponent(id), {
    signal: createFetchSignal(signal),
  });
  if (!response.ok) throw new Error('No se pudo consultar la vista del artículo');

  const { data } = await response.json();
  if (data?.id?.toLowerCase() !== id) return {};

  const outfitImage = offerType === 'Outfit' && data.images?.render === `${mediaOrigin}/renders/${id}.png`
    ? data.images.render
    : undefined;
  const videos = data.media?.source === 'itemshop' ? Object.values(data.media.video ?? {}) : [];
  const videoUrls = [id, `${id}_f`, `${id}_m`].map(folder => `${mediaOrigin}/media/video/${folder}/`);
  const files = videos.filter(url => typeof url === 'string' && /\/turntable-\d+x\d+\.(webm|mp4)$/.test(url));
  const videoSources = files.filter(url => videoUrls.some(prefix => url.startsWith(prefix)
    && !url.slice(prefix.length).includes('/')));
  const bundleVideoSources = doubleAgentIds.has(id)
    ? files.filter(url => url === `${mediaOrigin}/media/video/b_duallegends/turntable-1260x1260.mp4`
      || url === `${mediaOrigin}/media/video/b_duallegends/turntable-1260x1260.webm`)
    : [];

  return {
    ...(outfitImage ? { outfitImage } : {}),
    ...(videoSources.length ? { videoSources } : {}),
    ...(bundleVideoSources.length ? { bundleVideoSources } : {}),
  };
}

export async function lookupCatalogMedia(offer, signal, { fetchImpl = fetch, useCache = true } = {}) {
  if (!hasCatalogMedia(offer)) return {};
  // The FN Api clip is identical to Icepick Snow Pack. Keep the curated preview.
  if (offer.id.toLowerCase() === alpineLexaId.toLowerCase()) return { outfitImage: alpineLexaImage };
  if (useCache && offer?.id && mediaCache.has(offer.id)) return mediaCache.get(offer.id);

  if (offer.type === 'Bundle') {
    let hadTransientError = false;
    for (const candidate of bundleCandidates(offer).slice(0, MAX_BUNDLE_LOOKUPS)) {
      if (signal?.aborted) throw signal.reason ?? new DOMException('Aborted', 'AbortError');
      const rawId = candidate.id.slice('fn:item:'.length);
      try {
        const result = await fetchFortniteApiCosmetic(rawId, signal, { fetchImpl, useCache });
        if (result.showcaseVideoId) {
          const media = {
            showcaseVideoId: result.showcaseVideoId,
            ...(candidate.name ? { showcaseItemName: candidate.name } : {}),
          };
          if (useCache && offer.id && !hadTransientError) mediaCache.set(offer.id, media);
          return media;
        }
      } catch (error) {
        if (signal?.aborted) throw error;
        hadTransientError = true;
      }
    }

    const empty = {};
    if (useCache && offer.id && !hadTransientError) mediaCache.set(offer.id, empty);
    return empty;
  }

  const rawId = offer.id.slice('fn:item:'.length);
  let primary = {};
  let primaryFailed = false;

  try {
    primary = await fetchFortniteApiCosmetic(rawId, signal, { fetchImpl, useCache });
  } catch (error) {
    if (signal?.aborted) throw error;
    primaryFailed = true;
  }

  if (primary.showcaseVideoId) {
    const media = {
      showcaseVideoId: primary.showcaseVideoId,
      ...(offer.type === 'Outfit' && primary.featuredImage ? { outfitImage: primary.featuredImage } : {}),
    };
    if (useCache && offer.id) mediaCache.set(offer.id, media);
    return media;
  }

  if (!fnApiFallbackTypes.has(offer.type)) {
    const empty = {};
    if (useCache && offer.id && !primaryFailed) mediaCache.set(offer.id, empty);
    return empty;
  }

  let fallback = {};
  let fallbackFailed = false;
  try {
    fallback = await fetchFnApiFallback(rawId, offer.type, signal, { fetchImpl });
  } catch (error) {
    if (signal?.aborted) throw error;
    fallbackFailed = true;
  }

  const outfitImage = fallback.outfitImage ?? (offer.type === 'Outfit' ? primary.featuredImage : undefined);
  const media = {
    ...(outfitImage ? { outfitImage } : {}),
    ...(fallback.videoSources ? { videoSources: fallback.videoSources } : {}),
    ...(fallback.bundleVideoSources ? { bundleVideoSources: fallback.bundleVideoSources } : {}),
  };

  if (useCache && offer.id && !primaryFailed && !fallbackFailed) {
    mediaCache.set(offer.id, media);
  }
  return media;
}

function showModel(preview, offer, { modelUrl, animationName }) {
  const stage = document.createElement('div');
  stage.className = 'preview-stage';
  const viewer = document.createElement('model-viewer');
  viewer.setAttribute('alt', `Modelo 3D de ${offer.name}`);
  viewer.setAttribute('camera-controls', '');
  viewer.setAttribute('loading', 'eager');
  viewer.setAttribute('touch-action', 'pan-y');
  viewer.setAttribute('camera-orbit', '20deg 82deg 135%');
  viewer.setAttribute('max-camera-orbit', 'auto auto 200%');
  viewer.setAttribute('shadow-intensity', '1');
  viewer.hidden = true;

  const message = document.createElement('p');
  message.className = 'preview-status';
  message.setAttribute('role', 'status');
  message.textContent = 'Cargando modelo 3D…';
  stage.append(viewer, message);
  preview.prepend(stage);

  const showError = () => {
    viewer.hidden = true;
    message.hidden = false;
    message.textContent = 'No se pudo cargar el modelo 3D.';
  };

  viewer.addEventListener('error', showError, { once: true });
  viewer.addEventListener('load', () => {
    viewer.hidden = false;
    message.hidden = true;
    preview.querySelector('.preview-image')?.remove();

    if (animationName && viewer.availableAnimations.includes(animationName)) {
      viewer.animationName = animationName;
      const replay = document.createElement('button');
      replay.type = 'button';
      replay.className = 'button';
      replay.textContent = 'Reproducir gesto';
      replay.addEventListener('click', () => {
        viewer.currentTime = 0;
        viewer.play({ repetitions: 1 });
      });
      stage.after(replay);
    }
  }, { once: true });

  viewerModule ??= import(modelViewerUrl).catch(error => {
    viewerModule = undefined;
    throw error;
  });
  viewerModule.then(() => {
    if (viewer.isConnected) viewer.setAttribute('src', modelUrl);
  }, showError);
}

function showVideo(preview, offer, {
  youtubeId,
  youtubeAuthor,
  playLabel: customPlayLabel,
  officialYoutubeId,
  loadAlternate,
}) {
  const playLabel = customPlayLabel ?? (youtubeAuthor ? 'Reproducir vídeo del traje' : 'Reproducir vídeo oficial');
  const controls = document.createElement('div');
  controls.className = 'preview-controls';
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'button';
  button.textContent = playLabel;
  const viewport = document.createElement('div');
  viewport.className = 'preview-youtube';
  const zoom = document.createElement('button');
  zoom.type = 'button';
  zoom.className = 'button preview-zoom';
  zoom.setAttribute('aria-label', 'Reproducir con zoom en la mitad derecha');
  zoom.setAttribute('aria-pressed', 'false');
  controls.append(button, zoom);

  const watchLink = document.createElement('a');
  watchLink.href = `https://www.youtube.com/watch?v=${youtubeId}`;
  watchLink.target = '_blank';
  watchLink.rel = 'noopener noreferrer';
  watchLink.textContent = 'Abrir en YouTube';
  controls.append(watchLink);

  if (loadAlternate) {
    const alternate = document.createElement('button');
    alternate.type = 'button';
    alternate.className = 'button';
    alternate.textContent = 'Buscar vídeo alternativo';
    alternate.addEventListener('click', async () => {
      alternate.disabled = true;
      alternate.textContent = 'Buscando vídeo alternativo…';
      const fallback = await loadAlternate().catch(() => ({}));
      if (!controls.isConnected) return;
      if (!fallback.videoSources?.length && !fallback.bundleVideoSources?.length) {
        const status = document.createElement('span');
        status.setAttribute('role', 'status');
        status.textContent = 'Prueba el enlace a YouTube.';
        alternate.replaceWith(status);
        return;
      }

      renderOfferMedia(preview, offer, fallback);
      preview.querySelector('.preview-controls button')?.focus();
    });
    controls.append(alternate);
  }

  if (officialYoutubeId) {
    const officialLink = document.createElement('a');
    officialLink.href = `https://www.youtube.com/watch?v=${officialYoutubeId}`;
    officialLink.target = '_blank';
    officialLink.rel = 'noopener noreferrer';
    officialLink.textContent = 'Ver vídeo oficial en YouTube';
    controls.append(officialLink);
  }

  function setZoom(zoomed) {
    viewport.classList.toggle('is-zoomed', zoomed);
    zoom.setAttribute('aria-pressed', String(zoomed));
  }

  function playVideo(zoomed) {
    const frame = document.createElement('iframe');
    frame.className = 'preview-video preview-video-embed';
    frame.title = youtubeAuthor ? `Vídeo de ${offer.name} por ${youtubeAuthor}` : `Vídeo de ${offer.name}`;
    const params = new URLSearchParams({ autoplay: '1', playsinline: '1', controls: '0', fs: '0', rel: '0' });
    // Mobile browsers can block autoplay with sound in a cross-origin player.
    if (zoomed) params.set('mute', '1');
    frame.src = `https://www.youtube-nocookie.com/embed/${youtubeId}?${params}`;
    frame.allow = 'autoplay; encrypted-media; picture-in-picture';
    preview.querySelector('model-viewer')?.pause?.();
    preview.classList.add('is-playing');
    setZoom(zoomed);
    viewport.append(frame);
    controls.after(viewport);
    zoom.setAttribute('aria-label', 'Ampliar la mitad derecha del vídeo');
    button.textContent = 'Cerrar vídeo';
    if (!zoomed) frame.focus();
  }

  button.addEventListener('click', () => {
    if (!viewport.isConnected) {
      playVideo(false);
      return;
    }

    viewport.remove();
    viewport.replaceChildren();
    setZoom(false);
    zoom.setAttribute('aria-label', 'Reproducir con zoom en la mitad derecha');
    preview.classList.remove('is-playing');
    button.textContent = playLabel;
  });

  zoom.addEventListener('click', () => {
    if (!viewport.isConnected) {
      playVideo(true);
      return;
    }
    setZoom(!viewport.classList.contains('is-zoomed'));
  });

  preview.append(controls);
}

function showCatalogVideo(preview, offer, media) {
  const group = !media.videoSources?.length;
  const sources = [...(group ? media.bundleVideoSources : media.videoSources)]
    .sort((a, b) => Number(b.endsWith('.webm')) - Number(a.endsWith('.webm')));
  const controls = document.createElement('div');
  controls.className = 'preview-controls';
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'button';
  const playLabel = group ? 'Reproducir vídeo del lote' : 'Reproducir vídeo';
  button.textContent = playLabel;
  const source = document.createElement('a');
  source.href = 'https://fn-api.cc/';
  source.target = '_blank';
  source.rel = 'noopener noreferrer';
  source.textContent = 'Vídeo vía FN Api';
  controls.append(button, source);

  if (media.youtubeId) {
    const link = document.createElement('a');
    link.href = `https://www.youtube.com/watch?v=${media.youtubeId}`;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.textContent = media.playLabel ? 'Abrir en YouTube' : 'Ver vídeo oficial en YouTube';
    controls.append(link);
  }

  button.addEventListener('click', () => {
    const currentVideo = preview.querySelector('video');
    if (currentVideo) {
      currentVideo.pause();
      currentVideo.remove();
      preview.classList.remove('is-playing');
      button.textContent = playLabel;
      return;
    }

    const player = document.createElement('video');
    player.className = 'preview-video';
    player.controls = true;
    player.playsInline = true;
    player.preload = 'metadata';
    player.setAttribute('aria-label', group ? `Vídeo del lote de ${offer.name}` : `Vídeo de ${offer.name}`);
    const showError = () => {
      if (!player.isConnected) return;
      player.remove();
      preview.classList.remove('is-playing');
      controls.remove();
      if (media.youtubeId) {
        showVideo(preview, offer, media);
      } else {
        const message = document.createElement('p');
        message.className = 'preview-status';
        message.textContent = 'No se pudo cargar el vídeo.';
        preview.append(message);
      }
    };
    player.addEventListener('error', showError, { once: true });
    for (const [index, src] of sources.entries()) {
      const source = document.createElement('source');
      source.src = src;
      source.type = src.endsWith('.webm') ? 'video/webm' : 'video/mp4';
      if (index === sources.length - 1) source.addEventListener('error', showError, { once: true });
      player.append(source);
    }

    preview.querySelector('model-viewer')?.pause?.();
    preview.classList.add('is-playing');
    controls.before(player);
    button.textContent = 'Cerrar vídeo';
    player.play().catch(() => { /* The native controls allow manual playback. */ });
  });

  preview.append(controls);
}

export function renderOfferMedia(preview, offer, media = mediaForOffer(offer), loading = false) {
  preview.replaceChildren();
  preview.classList.remove('is-playing');

  // Outfit renders from the catalog may be portraits. The shop image often shows more of the outfit.
  const isOutfit = offer.type === 'Outfit';
  const images = [...new Set(isOutfit
    ? [media.outfitImage, offer.thumbnail, offer.renderImage]
    : [offer.renderImage, offer.thumbnail])].filter(Boolean);
  if (images.length) {
    const image = document.createElement('img');
    image.className = isOutfit ? 'preview-image preview-outfit' : 'preview-image';
    image.alt = offer.name;
    image.referrerPolicy = 'no-referrer';
    image.addEventListener('error', () => {
      const next = images[images.indexOf(image.getAttribute('src')) + 1];
      if (next) {
        image.src = next;
      } else {
        image.remove();
      }
    });
    image.src = images[0];
    preview.append(image);
  }

  if (media.modelUrl) showModel(preview, offer, media);
  if (media.showcaseVideoId) {
    showVideo(preview, offer, {
      youtubeId: media.showcaseVideoId,
      loadAlternate: fnApiFallbackTypes.has(offer.type)
        ? async () => ({
          outfitImage: media.outfitImage,
          youtubeId: media.showcaseVideoId,
          playLabel: 'Reproducir vídeo en YouTube',
          ...await fetchFnApiFallback(offer.id.slice('fn:item:'.length), offer.type),
        })
        : undefined,
      playLabel: media.showcaseItemName ? `Reproducir vídeo (${media.showcaseItemName})` : 'Reproducir vídeo',
      officialYoutubeId: media.youtubeId && !media.youtubeAuthor && media.youtubeId !== media.showcaseVideoId
        ? media.youtubeId
        : undefined,
    });
  } else if (media.videoSources?.length || media.bundleVideoSources?.length) {
    showCatalogVideo(preview, offer, media);
  } else if (media.youtubeId) {
    showVideo(preview, offer, media);
  }

  if (loading && !media.modelUrl && !media.showcaseVideoId && !media.youtubeId && !media.videoSources?.length && !media.bundleVideoSources?.length) {
    const message = document.createElement('p');
    message.className = 'preview-status';
    message.textContent = 'Buscando vídeo del artículo…';
    preview.append(message);
  }
}

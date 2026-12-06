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
const youtubeCleanup = new WeakMap();
let viewerModule;
let youtubeApi;

function loadYouTubeApi() {
  if (window.YT?.Player) return Promise.resolve(window.YT);
  youtubeApi ??= new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = 'https://www.youtube.com/iframe_api';
    const timeout = setTimeout(fail, 7000);
    function fail() {
      clearTimeout(timeout);
      script.remove();
      youtubeApi = undefined;
      reject(new Error('No se pudo cargar el reproductor de YouTube'));
    }
    script.addEventListener('error', fail, { once: true });
    window.onYouTubeIframeAPIReady = () => {
      clearTimeout(timeout);
      resolve(window.YT);
    };
    document.head.append(script);
  });
  return youtubeApi;
}

function removeYouTubePlayer(preview) {
  const cleanup = youtubeCleanup.get(preview);
  youtubeCleanup.delete(preview);
  cleanup?.();
}

export function clearOfferMedia(preview, controls) {
  removeYouTubePlayer(preview);
  preview.replaceChildren();
  controls.replaceChildren();
  preview.classList.remove('is-playing');
}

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

function labelButton(button, label) {
  button.setAttribute('aria-label', label);
  button.title = label;
}

function setPlaybackButton(button, playLabel, playing) {
  button.classList.toggle('is-playing', playing);
  labelButton(button, playing ? 'Cerrar vídeo' : playLabel);
}

function showVideo(preview, controls, offer, {
  youtubeId,
  youtubeAuthor,
  playLabel: customPlayLabel,
  loadAlternate,
}) {
  const playLabel = customPlayLabel ?? (youtubeAuthor ? 'Reproducir vídeo del traje' : 'Reproducir vídeo oficial');
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'button preview-play';
  setPlaybackButton(button, playLabel, false);
  const viewport = document.createElement('div');
  viewport.className = 'preview-youtube';
  let zoomAfterPlayback = false;
  const zoom = document.createElement('button');
  zoom.type = 'button';
  zoom.className = 'button preview-zoom';
  zoom.setAttribute('aria-label', 'Reproducir con zoom en la mitad derecha');
  zoom.setAttribute('aria-pressed', 'false');
  controls.append(button, zoom);

  const alternate = document.createElement('button');
  if (loadAlternate) {
    alternate.type = 'button';
    alternate.className = 'button preview-alternate';
    alternate.hidden = true;
    labelButton(alternate, 'Buscar vídeo alternativo');
    alternate.addEventListener('click', async () => {
      alternate.disabled = true;
      labelButton(alternate, 'Buscando vídeo alternativo…');
      const fallback = await loadAlternate().catch(() => ({}));
      if (!alternate.isConnected) return;
      alternate.disabled = false;
      labelButton(alternate, 'Buscar vídeo alternativo');
      if (!viewport.isConnected) return;

      if (!fallback.videoSources?.length && !fallback.bundleVideoSources?.length) {
        const status = document.createElement('span');
        status.setAttribute('role', 'status');
        status.textContent = 'No se encontró un vídeo alternativo.';
        alternate.replaceWith(status);
        return;
      }

      renderOfferMedia(preview, controls, offer, fallback);
      controls.querySelector('button')?.focus();
    });
    controls.append(alternate);
  }

  function setZoom(zoomed) {
    viewport.classList.toggle('is-zoomed', zoomed);
    zoom.setAttribute('aria-pressed', String(zoomed));
  }

  function playVideo(zoomed, { forceMuted = false } = {}) {
    const frame = document.createElement('iframe');
    frame.className = 'preview-video preview-video-embed';
    frame.title = youtubeAuthor ? `Vídeo de ${offer.name} por ${youtubeAuthor}` : `Vídeo de ${offer.name}`;
    const params = new URLSearchParams({ autoplay: '1', playsinline: '1', controls: '0', fs: '0', rel: '0' });
    zoomAfterPlayback = zoomed && offer.type === 'Emote' && !forceMuted;
    if (zoomAfterPlayback) {
      params.set('enablejsapi', '1');
      if (location.origin !== 'null') params.set('origin', location.origin);
    } else if (zoomed) {
      params.set('mute', '1');
    }
    frame.src = `https://www.youtube-nocookie.com/embed/${youtubeId}?${params}`;
    frame.allow = 'autoplay; encrypted-media; picture-in-picture';
    preview.querySelector('model-viewer')?.pause?.();
    preview.classList.add('is-playing');
    setZoom(zoomed && !zoomAfterPlayback);
    viewport.replaceChildren(frame);
    if (!viewport.isConnected) preview.append(viewport);
    zoom.setAttribute('aria-label', 'Ampliar la mitad derecha del vídeo');
    alternate.hidden = false;
    setPlaybackButton(button, playLabel, true);
    if (!zoomed || zoomAfterPlayback) frame.focus();
    if (zoomAfterPlayback) {
      // Some browsers block audible autoplay without notifying the embedded player.
      let player;
      const startMuted = () => {
        if (!frame.isConnected || !zoomAfterPlayback) return;
        zoomAfterPlayback = false;
        removeYouTubePlayer(preview);
        playVideo(true, { forceMuted: true });
      };
      const timeout = setTimeout(startMuted, 5000);
      youtubeCleanup.set(preview, () => {
        clearTimeout(timeout);
        player?.destroy();
      });
      loadYouTubeApi().then(api => {
        if (!frame.isConnected || !zoomAfterPlayback) return;
        const applyZoom = state => {
          if (!frame.isConnected || !zoomAfterPlayback || state !== api.PlayerState.PLAYING) return;
          clearTimeout(timeout);
          zoomAfterPlayback = false;
          setZoom(true);
        };
        player = new api.Player(frame, {
          events: {
            onReady: event => applyZoom(event.target.getPlayerState()),
            onStateChange: event => applyZoom(event.data),
            onAutoplayBlocked: startMuted,
          },
        });
      }).catch(startMuted);
    }
  }

  button.addEventListener('click', () => {
    if (!viewport.isConnected) {
      playVideo(false);
      return;
    }

    zoomAfterPlayback = false;
    removeYouTubePlayer(preview);
    viewport.remove();
    viewport.replaceChildren();
    alternate.hidden = true;
    setZoom(false);
    zoom.setAttribute('aria-label', 'Reproducir con zoom en la mitad derecha');
    preview.classList.remove('is-playing');
    setPlaybackButton(button, playLabel, false);
  });

  zoom.addEventListener('click', () => {
    if (!viewport.isConnected) {
      playVideo(true);
      return;
    }
    if (zoomAfterPlayback) return;
    setZoom(!viewport.classList.contains('is-zoomed'));
  });
}

function showCatalogVideo(preview, controls, offer, media) {
  const group = !media.videoSources?.length;
  const sources = [...(group ? media.bundleVideoSources : media.videoSources)]
    .sort((a, b) => Number(b.endsWith('.webm')) - Number(a.endsWith('.webm')));
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'button preview-play';
  const playLabel = group ? 'Reproducir vídeo del lote' : 'Reproducir vídeo';
  setPlaybackButton(button, playLabel, false);
  const source = document.createElement('a');
  source.href = 'https://fn-api.cc/';
  source.target = '_blank';
  source.rel = 'noopener noreferrer';
  source.textContent = 'Vídeo vía FN Api';
  controls.append(button, source);

  button.addEventListener('click', () => {
    const currentVideo = preview.querySelector('video');
    if (currentVideo) {
      currentVideo.pause();
      currentVideo.remove();
      preview.classList.remove('is-playing');
      setPlaybackButton(button, playLabel, false);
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
      controls.replaceChildren();
      if (media.youtubeId) {
        showVideo(preview, controls, offer, media);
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
    preview.append(player);
    setPlaybackButton(button, playLabel, true);
    player.play().catch(() => { /* The native controls allow manual playback. */ });
  });
}

export function renderOfferMedia(preview, controls, offer, media = mediaForOffer(offer), loading = false) {
  clearOfferMedia(preview, controls);
  const youtubeId = media.showcaseVideoId ?? media.youtubeId;
  if (typeof youtubeId === 'string' && youtubeIdPattern.test(youtubeId)) {
    preview.dataset.youtubeId = youtubeId;
  } else {
    delete preview.dataset.youtubeId;
  }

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
    showVideo(preview, controls, offer, {
      youtubeId: media.showcaseVideoId,
      loadAlternate: fnApiFallbackTypes.has(offer.type)
        ? async () => ({
          outfitImage: media.outfitImage,
          youtubeId: media.showcaseVideoId,
          playLabel: 'Reproducir vídeo original',
          ...await fetchFnApiFallback(offer.id.slice('fn:item:'.length), offer.type),
        })
        : undefined,
      playLabel: media.showcaseItemName ? `Reproducir vídeo (${media.showcaseItemName})` : 'Reproducir vídeo',
    });
  } else if (media.videoSources?.length || media.bundleVideoSources?.length) {
    showCatalogVideo(preview, controls, offer, media);
  } else if (media.youtubeId) {
    showVideo(preview, controls, offer, media);
  }

  if (loading && !media.modelUrl && !media.showcaseVideoId && !media.youtubeId && !media.videoSources?.length && !media.bundleVideoSources?.length) {
    const message = document.createElement('p');
    message.className = 'preview-status';
    message.textContent = 'Buscando vídeo del artículo…';
    preview.append(message);
  }
}

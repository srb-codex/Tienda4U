const modelViewerUrl = 'https://cdn.jsdelivr.net/npm/@google/model-viewer@4.1.0/dist/model-viewer.min.js';

const mediaOrigin = 'https://cdn.fn-api.cc';
const mediaEndpoint = 'https://prod.fn-api.cc/v1/cosmetics/br/';
const doubleAgentIds = new Set([
  'cid_786_athena_commando_f_cavalrybandit_ghost',
  'cid_787_athena_commando_m_heist_ghost',
  'cid_788_athena_commando_m_mastermind_ghost',
]);

const verifiedMedia = new Map([
  ['fn:item:Character_FrigidPoppet', { youtubeId: 'Mziqni7zM8M', youtubeAuthor: 'Dr Cacahuette' }],
  ['fn:item:EID_DailyDose', { youtubeId: '-_kVDqap08I' }],
  ['fn:item:EID_NewMoon', { youtubeId: 'Ec5l7UUHlzQ' }],
  ['fn:item:EID_PeonyPizza', { youtubeId: 'dvOvdX2TTqg' }],
]);

let viewerModule;

export function mediaForOffer(offer) {
  return verifiedMedia.get(offer.id) ?? {};
}

export function hasCatalogMedia(offer) {
  return ['Outfit', 'Emote'].includes(offer.type) && /^fn:item:[a-z0-9_]+$/i.test(offer.id);
}

export async function lookupCatalogMedia(offer, signal) {
  const id = offer.id.slice('fn:item:'.length).toLowerCase();
  const response = await fetch(mediaEndpoint + encodeURIComponent(id), {
    signal: AbortSignal.any([signal, AbortSignal.timeout(7_000)]),
  });
  if (!response.ok) throw new Error('No se pudo consultar la vista del artículo');

  const { data } = await response.json();
  if (data?.id?.toLowerCase() !== id) return {};

  const outfitImage = offer.type === 'Outfit' && data.images?.render === `${mediaOrigin}/renders/${id}.png`
    ? data.images.render
    : undefined;
  const videos = data.media?.source === 'itemshop' ? Object.values(data.media.video ?? {}) : [];
  const videoUrls = [id, id + '_f', id + '_m'].map(folder => `${mediaOrigin}/media/video/${folder}/`);
  const files = videos.filter(url => typeof url === 'string' && /\/turntable-\d+x\d+\.(webm|mp4)$/.test(url));
  // FN Api currently points this outfit at the identical clip for Icepick Snow Pack.
  const videoSources = id === 'character_frigidpoppet' ? [] : files.filter(url => videoUrls.some(prefix => url.startsWith(prefix)
    && !url.slice(prefix.length).includes('/')));
  const bundleVideoSources = doubleAgentIds.has(id)
    ? files.filter(url => url === `${mediaOrigin}/media/video/b_duallegends/turntable-1260x1260.mp4`
      || url === `${mediaOrigin}/media/video/b_duallegends/turntable-1260x1260.webm`)
    : [];

  return { outfitImage, videoSources, bundleVideoSources };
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

function showVideo(preview, offer, { youtubeId, youtubeAuthor }) {
  const playLabel = youtubeAuthor ? 'Reproducir vídeo del traje' : 'Reproducir vídeo oficial';
  const controls = document.createElement('div');
  controls.className = 'preview-controls';
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'button';
  button.textContent = playLabel;
  const link = document.createElement('a');
  link.href = `https://www.youtube.com/watch?v=${youtubeId}`;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  link.textContent = youtubeAuthor ? `Vídeo de ${youtubeAuthor} en YouTube` : 'Ver en YouTube';

  button.addEventListener('click', () => {
    const currentVideo = preview.querySelector('.preview-video');
    if (currentVideo) {
      currentVideo.remove();
      preview.classList.remove('is-playing');
      button.textContent = playLabel;
      return;
    }

    const frame = document.createElement('iframe');
    frame.className = 'preview-video';
    frame.title = youtubeAuthor ? `Vídeo de ${offer.name} por ${youtubeAuthor}` : `Vídeo oficial de ${offer.name}`;
    const params = new URLSearchParams({ autoplay: '1', controls: '0', playsinline: '1', rel: '0' });
    frame.src = `https://www.youtube-nocookie.com/embed/${youtubeId}?${params}`;
    frame.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
    frame.allowFullscreen = true;
    preview.querySelector('model-viewer')?.pause?.();
    preview.classList.add('is-playing');
    controls.before(frame);
    button.textContent = 'Cerrar vídeo';
    frame.focus();
  });

  controls.append(button, link);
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
    link.textContent = 'Ver vídeo oficial en YouTube';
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
  if (media.videoSources?.length || media.bundleVideoSources?.length) {
    showCatalogVideo(preview, offer, media);
  } else if (media.youtubeId) {
    showVideo(preview, offer, media);
  }

  if (loading && !media.modelUrl && !media.youtubeId && !media.videoSources?.length && !media.bundleVideoSources?.length) {
    const message = document.createElement('p');
    message.className = 'preview-status';
    message.textContent = 'Buscando vídeo del artículo…';
    preview.append(message);
  }
}

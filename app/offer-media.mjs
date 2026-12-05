const modelViewerUrl = 'https://cdn.jsdelivr.net/npm/@google/model-viewer@4.1.0/dist/model-viewer.min.js';

const winterBundleImage = 'https://cdn.source.gs/fortnite/img/shop/1WBbPlOP5I6oRAitD-ZJ9eDNifIJGLxQ8CeYKGYllfw-512.webp';

const verifiedMedia = new Map([
  ['fn:item:EID_DailyDose', { youtubeId: '-_kVDqap08I' }],
  ['fn:item:EID_NewMoon', { youtubeId: 'Ec5l7UUHlzQ' }],
  ['fn:item:EID_PeonyPizza', { youtubeId: 'dvOvdX2TTqg' }],
  ['fn:item:Character_FrigidPoppet', { fullOutfitImage: winterBundleImage }],
  ['fn:item:Character_SnowyPeas', { fullOutfitImage: winterBundleImage }],
]);

let viewerModule;

export function mediaForOffer(offer) {
  return verifiedMedia.get(offer.id) ?? {};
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
    preview.querySelector('.image-caption')?.remove();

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

function showVideo(preview, offer, youtubeId) {
  const controls = document.createElement('div');
  controls.className = 'preview-controls';
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'button';
  button.textContent = 'Reproducir vídeo oficial';
  const link = document.createElement('a');
  link.href = `https://www.youtube.com/watch?v=${youtubeId}`;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  link.textContent = 'Ver en YouTube';

  button.addEventListener('click', () => {
    const currentVideo = preview.querySelector('.preview-video');
    if (currentVideo) {
      currentVideo.remove();
      preview.classList.remove('is-playing');
      button.textContent = 'Reproducir vídeo oficial';
      return;
    }

    const frame = document.createElement('iframe');
    frame.className = 'preview-video';
    frame.title = `Vídeo oficial de ${offer.name}`;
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

export function renderOfferMedia(preview, offer, media = mediaForOffer(offer)) {
  preview.replaceChildren();
  preview.classList.remove('is-playing');

  // Outfit renders from the catalog may be portraits. The shop image often shows more of the outfit.
  const isOutfit = offer.type === 'Outfit';
  const images = [...new Set(isOutfit
    ? [media.fullOutfitImage, offer.thumbnail, offer.renderImage]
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
        image.alt = offer.name;
        preview.querySelector('.image-caption')?.remove();
      } else {
        image.remove();
      }
    });
    image.src = images[0];
    preview.append(image);
    if (media.fullOutfitImage && image.getAttribute('src') === media.fullOutfitImage) {
      image.alt = `${offer.name} en la imagen del lote`;
      const caption = document.createElement('p');
      caption.className = 'preview-status image-caption';
      caption.textContent = 'Vista de cuerpo entero en la imagen del lote.';
      preview.append(caption);
    }
  }

  if (media.modelUrl) showModel(preview, offer, media);
  if (media.youtubeId) showVideo(preview, offer, media.youtubeId);

  if (!media.modelUrl && !media.youtubeId) {
    const message = document.createElement('p');
    message.className = 'preview-status';
    message.textContent = 'Vista 3D y vídeo no disponibles.';
    preview.append(message);
  }
}

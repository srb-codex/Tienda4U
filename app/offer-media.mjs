const modelViewerUrl = 'https://cdn.jsdelivr.net/npm/@google/model-viewer@4.1.0/dist/model-viewer.min.js';

const verifiedMedia = new Map([
  ['fn:item:EID_DailyDose', { youtubeId: '-_kVDqap08I' }],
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
  button.textContent = 'Cargar vídeo oficial';
  const link = document.createElement('a');
  link.href = `https://www.youtube.com/watch?v=${youtubeId}`;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  link.textContent = 'Ver en YouTube';

  button.addEventListener('click', () => {
    const frame = document.createElement('iframe');
    frame.className = 'preview-video';
    frame.title = `Vídeo oficial de ${offer.name}`;
    frame.src = `https://www.youtube-nocookie.com/embed/${youtubeId}`;
    frame.allow = 'encrypted-media; picture-in-picture; fullscreen';
    frame.allowFullscreen = true;
    preview.querySelector('model-viewer')?.pause?.();
    controls.before(frame);
    button.remove();
    frame.focus();
  }, { once: true });

  controls.append(button, link);
  preview.append(controls);
}

export function renderOfferMedia(preview, offer, media = mediaForOffer(offer)) {
  preview.replaceChildren();

  const imageUrl = offer.renderImage ?? offer.thumbnail;
  if (imageUrl) {
    const image = document.createElement('img');
    image.className = 'preview-image';
    image.alt = '';
    image.referrerPolicy = 'no-referrer';
    image.addEventListener('error', () => {
      if (offer.thumbnail && image.src !== offer.thumbnail) {
        image.src = offer.thumbnail;
      } else {
        image.remove();
      }
    });
    image.src = imageUrl;
    preview.append(image);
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

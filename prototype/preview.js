const model = document.querySelector('#model');
const modelStatus = document.querySelector('#model-status');
const replay = document.querySelector('#replay');
const modelMode = document.querySelector('#model-mode');
const videoMode = document.querySelector('#video-mode');
const loadVideo = document.querySelector('#load-video');

model.addEventListener('load', () => {
  modelStatus.hidden = true;
  replay.disabled = !model.availableAnimations.includes('Dance');
});

model.addEventListener('error', () => {
  modelStatus.textContent = 'No se pudo cargar el modelo 3D.';
  modelStatus.hidden = false;
  replay.disabled = true;
});

model.setAttribute('src', 'https://modelviewer.dev/shared-assets/models/RobotExpressive.glb');

replay.addEventListener('click', () => {
  model.currentTime = 0;
  model.play({ repetitions: 1 });
});

function showPreview(showVideo) {
  document.querySelector('#model-panel').hidden = showVideo;
  document.querySelector('#video-panel').hidden = !showVideo;
  modelMode.setAttribute('aria-pressed', String(!showVideo));
  videoMode.setAttribute('aria-pressed', String(showVideo));

  if (showVideo) {
    model.pause?.();
  } else {
    document.querySelector('#video-frame')?.remove();
    loadVideo.hidden = false;
  }
}

modelMode.addEventListener('click', () => showPreview(false));
videoMode.addEventListener('click', () => showPreview(true));

loadVideo.addEventListener('click', () => {
  const frame = document.createElement('iframe');
  frame.id = 'video-frame';
  frame.title = 'Fortnite: There She Goes';
  frame.src = 'https://www.youtube-nocookie.com/embed/-_kVDqap08I';
  frame.allow = 'encrypted-media; picture-in-picture; fullscreen';
  frame.allowFullscreen = true;
  loadVideo.hidden = true;
  document.querySelector('#video').append(frame);
  frame.focus();
});

const dateFormat = new Intl.DateTimeFormat('es', { dateStyle: 'medium', timeStyle: 'short' });
for (const date of document.querySelectorAll('time')) {
  date.textContent = dateFormat.format(new Date(date.dateTime));
}

const extensions = new Map([
  ['image/png', 'png'],
  ['image/jpeg', 'jpg'],
  ['image/webp', 'webp'],
  ['image/gif', 'gif'],
]);

export function bindImageShare(button, status) {
  let selection;

  function updateButton() {
    const { loading, file, videoUrl, fileShareFailed, linkShareFailed } = selection ?? {};
    const nativeShare = typeof navigator.share === 'function';
    const useVideo = videoUrl && (!file || fileShareFailed);
    let mode;
    if (loading) mode = 'loading';
    else if (file && !fileShareFailed && nativeShare && navigator.canShare?.({ files: [file] })) mode = 'image';
    else if (useVideo && nativeShare && !linkShareFailed) mode = 'video';
    else if (useVideo && navigator.clipboard?.writeText) mode = 'copy';
    else if (file) mode = 'download';
    const label = {
      loading: 'Preparando imagen…',
      image: 'Compartir imagen',
      video: 'Compartir vídeo de YouTube',
      copy: 'Copiar enlace de YouTube',
      download: 'Descargar imagen',
    }[mode];

    button.hidden = !mode;
    button.disabled = mode === 'loading';
    button.classList.toggle('is-download', mode === 'download');
    button.classList.toggle('is-copy-link', mode === 'copy');
    if (label) {
      button.setAttribute('aria-label', label);
      button.title = label;
    }
    return mode;
  }

  function reset() {
    selection?.request?.abort();
    selection = undefined;
    status.textContent = '';
    updateButton();
  }

  async function prepare(url, name, youtubeId) {
    const videoUrl = youtubeId ? `https://www.youtube.com/watch?v=${encodeURIComponent(youtubeId)}` : undefined;
    if (selection && url === selection.url && name === selection.name) {
      if (videoUrl !== selection.videoUrl) {
        selection.videoUrl = videoUrl;
        selection.linkShareFailed = false;
        status.textContent = '';
        updateButton();
      }
      return;
    }
    reset();
    const current = { url, name, videoUrl };
    selection = current;
    let imageUrl;
    try {
      if (url) imageUrl = new URL(url, location.href);
    } catch { /* A missing or invalid image leaves the video as the available source. */ }
    if (!imageUrl || (imageUrl.protocol !== 'https:' &&
        !(imageUrl.protocol === 'http:' && imageUrl.origin === location.origin))) {
      updateButton();
      return;
    }

    const request = new AbortController();
    current.request = request;
    current.loading = true;
    updateButton();
    const timeout = setTimeout(() => request.abort(), 6000);
    try {
      const response = await fetch(imageUrl.href, {
        signal: request.signal,
        referrerPolicy: 'no-referrer',
      });
      if (!response.ok) return;
      const blob = await response.blob();
      const extension = extensions.get(blob.type);
      if (!extension || !blob.size || request.signal.aborted) return;

      const filename = name.replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '').slice(0, 100);
      current.file = new File([blob], `${filename || 'articulo'}.${extension}`, { type: blob.type });
    } catch { /* Network and CORS errors leave the video as the available source. */ } finally {
      clearTimeout(timeout);
      current.loading = false;
      if (selection === current) updateButton();
    }
  }

  button.addEventListener('click', async () => {
    const current = selection;
    if (!current || current.busy) return;
    const mode = updateButton();
    status.textContent = '';

    if (mode === 'download') {
      const download = document.createElement('a');
      const blobUrl = URL.createObjectURL(current.file);
      download.href = blobUrl;
      download.download = current.file.name;
      download.click();
      setTimeout(() => URL.revokeObjectURL(blobUrl), 30_000);
    } else if (mode === 'image' || mode === 'video' || mode === 'copy') {
      const videoUrl = current.videoUrl;
      current.busy = true;
      try {
        if (mode === 'copy') {
          await navigator.clipboard.writeText(videoUrl);
          if (selection === current && current.videoUrl === videoUrl) status.textContent = 'Enlace de YouTube copiado.';
        } else {
          await navigator.share(mode === 'image' ? { files: [current.file] } : { url: videoUrl });
        }
      } catch (error) {
        if (selection !== current || error?.name === 'AbortError') return;
        if (mode === 'image') {
          current.fileShareFailed = true;
          status.textContent = 'No se pudo compartir la imagen.';
        } else if (current.videoUrl === videoUrl) {
          current.linkShareFailed = true;
          status.textContent = 'No se pudo compartir el enlace.';
        }
        updateButton();
      } finally {
        current.busy = false;
      }
    }
  });

  return { prepare, reset };
}

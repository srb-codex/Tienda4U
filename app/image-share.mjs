const extensions = new Map([
  ['image/png', 'png'],
  ['image/jpeg', 'jpg'],
  ['image/webp', 'webp'],
  ['image/gif', 'gif'],
]);

export function bindImageShare(button, original, status) {
  let request;
  let selectedUrl;
  let file;
  let busy = false;

  function labelButton(label) {
    button.setAttribute('aria-label', label);
    button.title = label;
  }

  function reset() {
    request?.abort();
    request = undefined;
    selectedUrl = undefined;
    file = undefined;
    busy = false;
    button.hidden = true;
    button.disabled = false;
    button.classList.remove('is-download');
    original.hidden = true;
    original.removeAttribute('href');
    status.textContent = '';
  }

  async function prepare(url, name) {
    if (url === selectedUrl) return;
    reset();
    if (!url) return;
    let imageUrl;
    try {
      imageUrl = new URL(url, location.href);
    } catch {
      return;
    }
    if (imageUrl.protocol !== 'https:' &&
        !(imageUrl.protocol === 'http:' && imageUrl.origin === location.origin)) return;
    selectedUrl = url;
    original.href = imageUrl.href;
    const controller = new AbortController();
    request = controller;
    labelButton('Preparando imagen…');
    button.hidden = false;
    button.disabled = true;

    const timeout = setTimeout(() => controller.abort(), 6000);
    try {
      const response = await fetch(imageUrl.href, {
        signal: controller.signal,
        referrerPolicy: 'no-referrer',
      });
      if (!response.ok) throw new Error('Imagen no disponible');
      const blob = await response.blob();
      const extension = extensions.get(blob.type);
      if (!extension || !blob.size) throw new Error('Formato de imagen no compatible');
      if (controller.signal.aborted) return;

      const filename = name.replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '').slice(0, 100);
      file = new File([blob], `${filename || 'articulo'}.${extension}`, { type: blob.type });
      const canShareFile = typeof navigator.share === 'function' && navigator.canShare?.({ files: [file] });
      labelButton(canShareFile ? 'Compartir imagen' : 'Descargar imagen');
      button.classList.toggle('is-download', !canShareFile);
      button.disabled = false;
    } catch {
      if (request !== controller) return;
      button.hidden = true;
      original.hidden = false;
    } finally {
      clearTimeout(timeout);
    }
  }

  button.addEventListener('click', async () => {
    if (!file || busy) return;
    const data = { files: [file] };
    if (typeof navigator.share === 'function' && navigator.canShare?.(data)) {
      const activeRequest = request;
      busy = true;
      try {
        await navigator.share(data);
      } catch (error) {
        if (request === activeRequest && error?.name !== 'AbortError') {
          status.textContent = 'No se pudo compartir la imagen.';
          button.hidden = true;
          original.hidden = false;
        }
      } finally {
        if (request === activeRequest) busy = false;
      }
      return;
    }

    const download = document.createElement('a');
    const blobUrl = URL.createObjectURL(file);
    download.href = blobUrl;
    download.download = file.name;
    download.click();
    setTimeout(() => URL.revokeObjectURL(blobUrl), 30_000);
  });

  return { prepare, reset };
}

import { bindImageShare } from './image-share.mjs';
import { normalizeCatalog, SHOP_URL } from './catalog-contract.mjs';
import { hasCatalogMedia, lookupCatalogMedia, mediaForOffer, renderOfferMedia } from './offer-media.mjs';
import { formatExitCountdown, isLeavingWithin24h, nextLeavingFilterChange, offersEnteredOn, recentEntryDates } from './entry-dates.mjs';

const usesPublicCatalog = document.documentElement.dataset.catalogSource === 'public';
const sectionsContainer = document.querySelector('#sections');
const status = document.querySelector('#catalog-status');
const filter = document.querySelector('#type-filter');
const leavingTodayFilter = document.querySelector('#leaving-today-filter');
const dateFilter = document.querySelector('#date-filter');
const storePanel = document.querySelector('#store-panel');
const newPanel = document.querySelector('#new-panel');
const showStore = document.querySelector('#show-store');
const showNew = document.querySelector('#show-new');
const newOffers = document.querySelector('#new-offers');
const storeEmpty = document.querySelector('#store-empty');
const newEmpty = document.querySelector('#new-empty');
const heading = document.querySelector('h1');
const retry = document.querySelector('#retry');
const detail = document.querySelector('#offer-detail');
const offerPreview = document.querySelector('#offer-preview');
const videoControls = document.querySelector('#offer-video-controls');
const imageShare = bindImageShare(
  document.querySelector('#share-image'),
  document.querySelector('#share-image-status'),
);
const offerExit = document.querySelector('#offer-exit');
const offerExitDate = document.querySelector('#offer-exit-date');
const openSections = new Set();

const labels = new Map([
  ['Outfit', 'Traje'],
  ['Emote', 'Gesto'],
  ['Back Bling', 'Accesorio mochilero'],
  ['Pickaxe', 'Pico'],
  ['Bundle', 'Lote'],
  ['Glider', 'Ala delta'],
  ['Jam Track', 'Pista musical'],
  ['Wrap', 'Envoltorio'],
  ['Shoes', 'Calzado'],
]);

const dateFormat = new Intl.DateTimeFormat('es', { dateStyle: 'medium', timeStyle: 'short' });
const dayFormat = new Intl.DateTimeFormat('es', { weekday: 'short', day: 'numeric', month: 'short' });
const numberFormat = new Intl.NumberFormat('es');
let catalog;
let loading = false;
let previousToday;
let mediaRequest;
let exitTimer;
let leavingFilterTimer;
let activeOffer;

function typeLabel(type) {
  return labels.get(type) ?? type ?? 'Tipo sin especificar';
}

function formatDate(value) {
  return value ? dateFormat.format(new Date(value)) : 'Fecha no disponible';
}

function renderPrice(container, price) {
  if (price.amount === null) {
    container.textContent = price.label ?? 'Precio no disponible';
    return;
  }

  const amount = numberFormat.format(price.amount);
  if (price.currency !== 'V-Bucks') {
    container.textContent = [amount, price.currency].filter(Boolean).join(' ');
    return;
  }

  const coin = document.createElement('img');
  coin.className = 'price-coin';
  coin.src = 'https://itemshop.gg/currency/vbuck.svg';
  coin.alt = 'paVos';
  container.replaceChildren(amount, ' ', coin);
}

function setImage(image, url) {
  if (!url) {
    image.removeAttribute('src');
    image.hidden = true;
    return;
  }
  image.hidden = false;
  image.src = url;
}

function updateExitCountdown(offer) {
  clearTimeout(exitTimer);
  const now = Date.now();
  offerExit.textContent = formatExitCountdown(offer.leavesAt, now);
  const remaining = Date.parse(offer.leavesAt) - now;
  if (remaining > 0) {
    exitTimer = setTimeout(() => {
      if (detail.open && activeOffer === offer) updateExitCountdown(offer);
    }, Math.min(60_000, remaining));
  }
}

function prepareOfferImage() {
  if (!detail.open || !activeOffer) return;
  const image = offerPreview.querySelector('.preview-image');
  imageShare.prepare(
    image?.src ?? activeOffer.thumbnail ?? activeOffer.renderImage,
    activeOffer.name,
    offerPreview.dataset.youtubeId,
  );
}

new MutationObserver(prepareOfferImage).observe(offerPreview, {
  childList: true,
  subtree: true,
  attributes: true,
  attributeFilter: ['src', 'data-youtube-id'],
});

function openOffer(offer) {
  imageShare.reset();
  const artist = document.querySelector('#offer-artist');
  artist.textContent = offer.artist ?? '';
  artist.hidden = !offer.artist;
  document.querySelector('#offer-name').textContent = offer.name;
  document.querySelector('#offer-type').textContent = typeLabel(offer.type);
  renderPrice(document.querySelector('#offer-price'), offer.price);
  document.querySelector('#offer-entry').textContent = formatDate(offer.enteredAt);
  activeOffer = offer;
  updateExitCountdown(offer);
  const exitMs = Date.parse(offer.leavesAt);
  offerExitDate.hidden = !Number.isFinite(exitMs);
  if (offerExitDate.hidden) {
    offerExitDate.removeAttribute('datetime');
    offerExitDate.textContent = '';
  } else {
    offerExitDate.dateTime = new Date(exitMs).toISOString();
    offerExitDate.textContent = formatDate(offer.leavesAt);
  }
  detail.showModal();
  mediaRequest?.abort();
  const localMedia = mediaForOffer(offer);
  const hasLookup = hasCatalogMedia(offer);
  renderOfferMedia(offerPreview, videoControls, offer, localMedia, hasLookup);
  prepareOfferImage();
  if (!hasLookup) return;

  const request = new AbortController();
  mediaRequest = request;
  lookupCatalogMedia(offer, request.signal).catch(() => ({})).then(media => {
    if (!request.signal.aborted && detail.open && !offerPreview.classList.contains('is-playing')) {
      renderOfferMedia(offerPreview, videoControls, offer, { ...localMedia, ...media });
    }
  });
}

function createCard(offer) {
  const card = document.createElement('button');
  card.type = 'button';
  card.className = 'card';

  const media = document.createElement('span');
  media.className = 'card-media';
  const image = document.createElement('img');
  image.alt = '';
  image.loading = 'lazy';
  image.referrerPolicy = 'no-referrer';
  image.addEventListener('error', () => { image.hidden = true; });
  setImage(image, offer.thumbnail);
  media.append(image);
  const { youtubeId, youtubeAuthor } = mediaForOffer(offer);
  if (youtubeId && !youtubeAuthor) {
    const videoLabel = document.createElement('span');
    videoLabel.className = 'card-video-label';
    videoLabel.textContent = 'Vídeo oficial';
    media.append(videoLabel);
  }

  const name = document.createElement('span');
  name.className = 'card-name';
  name.textContent = offer.name;

  const type = document.createElement('span');
  type.className = 'card-type';
  type.textContent = typeLabel(offer.type);

  card.append(media, name, type);
  card.addEventListener('click', () => openOffer(offer));
  return card;
}

function rememberExpandedSections() {
  for (const section of sectionsContainer.querySelectorAll('details')) {
    if (section.open) openSections.add(section.dataset.section);
    else openSections.delete(section.dataset.section);
  }
}

function renderSections() {
  clearTimeout(leavingFilterTimer);
  rememberExpandedSections();
  const fragment = document.createDocumentFragment();
  const onlyLeavingToday = leavingTodayFilter.checked;
  const nowMs = Date.now();
  let nextChange = Infinity;

  catalog.sections.forEach((section, index) => {
    const offers = section.offers.filter(offer => {
      if (filter.value && offer.type !== filter.value) return false;
      if (!onlyLeavingToday) return true;
      nextChange = Math.min(nextChange, nextLeavingFilterChange(offer, nowMs));
      return isLeavingWithin24h(offer, nowMs);
    });
    if (!offers.length) return;

    const category = document.createElement('details');
    category.className = 'section';
    category.dataset.section = JSON.stringify([index, section.title]);
    category.open = openSections.has(category.dataset.section);

    const summary = document.createElement('summary');
    summary.textContent = section.title;
    const cards = document.createElement('div');
    cards.className = 'cards';

    const fillCards = () => {
      if (!cards.childElementCount) cards.append(...offers.map(createCard));
    };
    if (category.open) fillCards();
    category.addEventListener('toggle', () => {
      if (category.open) fillCards();
    });

    category.append(summary, cards);
    fragment.append(category);
  });

  if (fragment.childElementCount) {
    storeEmpty.textContent = '';
  } else if (filter.value && onlyLeavingToday) {
    storeEmpty.textContent = 'No hay ofertas de este tipo que salgan en menos de 24 h.';
  } else if (onlyLeavingToday) {
    storeEmpty.textContent = 'No hay ofertas que salgan en menos de 24 h.';
  } else if (filter.value) {
    storeEmpty.textContent = 'No hay ofertas de este tipo.';
  } else {
    storeEmpty.textContent = 'La tienda está vacía.';
  }
  sectionsContainer.replaceChildren(fragment);
  if (Number.isFinite(nextChange) && !document.hidden && !storePanel.hidden) {
    const delay = Math.min(Math.max(0, nextChange - Date.now()), 2_147_483_647);
    leavingFilterTimer = setTimeout(renderSections, delay);
  }
}

function renderFilters() {
  const selection = filter.value;
  const types = new Set(catalog.sections.flatMap(section => section.offers.map(offer => offer.type)));
  types.delete(null);
  const options = [...types]
    .sort((a, b) => typeLabel(a).localeCompare(typeLabel(b), 'es'))
    .map(type => new Option(typeLabel(type), type));
  filter.replaceChildren(new Option('Todos', ''), ...options);
  filter.value = types.has(selection) ? selection : '';
  filter.disabled = types.size === 0;
  leavingTodayFilter.disabled = !catalog.sections.some(section => section.offers.length > 0);
}

function renderDateFilter() {
  const days = recentEntryDates();
  const today = days[0].key;
  const selection = dateFilter.value === previousToday ? today : dateFilter.value;
  dateFilter.replaceChildren(...days.map(day => new Option(
    day.today ? 'Hoy' : dayFormat.format(day.date),
    day.key,
  )));
  dateFilter.value = days.some(day => day.key === selection) ? selection : today;
  previousToday = today;
}

function renderNewOffers() {
  renderDateFilter();
  if (!catalog) return;

  const offers = offersEnteredOn(catalog.sections, dateFilter.value);
  newOffers.replaceChildren(...offers.map(createCard));
  newEmpty.textContent = offers.length ? '' : 'No hay artículos disponibles que entraran ese día.';
}

function switchView(view) {
  const isNew = view === 'Nuevo';
  storePanel.hidden = isNew;
  newPanel.hidden = !isNew;
  showStore.setAttribute('aria-pressed', String(!isNew));
  showNew.setAttribute('aria-pressed', String(isNew));
  heading.textContent = view;
  document.title = `${view} · Tienda4U`;
  if (isNew) {
    clearTimeout(leavingFilterTimer);
    renderNewOffers();
  } else if (catalog && leavingTodayFilter.checked) {
    renderSections();
  }
}

async function loadCatalog() {
  if (loading) return;
  loading = true;
  retry.hidden = true;
  if (!catalog) status.textContent = 'Cargando la tienda…';

  try {
    const response = await fetch(usesPublicCatalog ? SHOP_URL : './api/catalog', {
      signal: AbortSignal.timeout(12_000),
    });
    if (!response.ok) throw new Error('No se pudo actualizar la tienda');
    const payload = await response.json();
    catalog = usesPublicCatalog ? normalizeCatalog(payload) : payload;
    renderFilters();
    renderSections();
    if (!newPanel.hidden) renderNewOffers();
    status.textContent = '';
  } catch {
    status.textContent = catalog
      ? 'No se pudo actualizar la tienda. Estás viendo la última consulta.'
      : 'No se pudo cargar la tienda.';
    retry.hidden = false;
  } finally {
    loading = false;
  }
}

filter.addEventListener('change', renderSections);
leavingTodayFilter.addEventListener('change', renderSections);
dateFilter.addEventListener('change', renderNewOffers);
showStore.addEventListener('click', () => switchView('Tienda'));
showNew.addEventListener('click', () => switchView('Nuevo'));
retry.addEventListener('click', loadCatalog);
detail.addEventListener('close', () => {
  if (!detail.open) {
    clearTimeout(exitTimer);
    exitTimer = undefined;
    activeOffer = undefined;
    imageShare.reset();
    mediaRequest?.abort();
    offerPreview.replaceChildren();
    videoControls.replaceChildren();
  }
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    clearTimeout(leavingFilterTimer);
    return;
  }
  if (!newPanel.hidden) renderNewOffers();
  else if (catalog && leavingTodayFilter.checked) renderSections();
  if (detail.open && activeOffer) updateExitCountdown(activeOffer);
  loadCatalog();
});
loadCatalog();

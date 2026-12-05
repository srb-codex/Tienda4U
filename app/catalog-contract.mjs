export const SHOP_URL = 'https://itemshop.gg/api/v1/shop/fortnite';
const ATTRIBUTION_URL = 'https://itemshop.gg/';

function normalizeType(type) {
  if (typeof type !== 'string' || !type.trim()) {
    return { type: null, artist: null };
  }

  const trackPrefix = 'Jam Track · ';
  if (type.startsWith(trackPrefix)) {
    return { type: 'Jam Track', artist: type.slice(trackPrefix.length) };
  }

  return { type, artist: null };
}

export function dateOrNull(value) {
  return typeof value === 'string' && Number.isFinite(Date.parse(value)) ? value : null;
}

function normalizeOffer(offer) {
  const id = offer?.itemKey ?? offer?.id;
  if (typeof id !== 'string' || !id || typeof offer.name !== 'string') {
    throw new Error('Oferta del proveedor sin identificador o nombre');
  }

  const cosmetics = Array.isArray(offer.contents) ? offer.contents : [];
  return {
    id,
    name: offer.name,
    ...normalizeType(offer.type),
    thumbnail: offer.images?.card ?? offer.images?.render ?? null,
    renderImage: offer.images?.render ?? null,
    price: {
      amount: Number.isFinite(offer.price?.amount) ? offer.price.amount : null,
      currency: offer.price?.currency ?? null,
      label: offer.price?.label ?? null,
    },
    enteredAt: dateOrNull(offer.availability?.from),
    leavesAt: dateOrNull(offer.availability?.until),
    cosmetics: cosmetics.filter(cosmetic => cosmetic?.itemKey).map(cosmetic => ({
      id: cosmetic.itemKey,
      name: cosmetic.name ?? null,
      ...normalizeType(cosmetic.type),
      thumbnail: cosmetic.image ?? null,
      quantity: cosmetic.quantity ?? null,
    })),
  };
}

export function normalizeCatalog(payload) {
  const data = payload?.data;
  const updatedAt = dateOrNull(data?.updatedAt);
  if (!Array.isArray(data?.sections) || !updatedAt || data.stale !== false) {
    throw new Error('Rotación del proveedor ausente, inválida o desactualizada');
  }

  const sections = data.sections.filter(section => section?.upcoming !== true).map(section => {
    if (!Array.isArray(section?.items)) {
      throw new Error('Sección del proveedor sin lista de ofertas');
    }

    return {
      title: typeof section.title === 'string' && section.title.trim()
        ? section.title
        : 'Sin sección',
      offers: section.items.map(normalizeOffer),
    };
  });

  return {
    updatedAt,
    attribution: { label: 'Data from itemshop.gg', url: ATTRIBUTION_URL },
    sections,
  };
}

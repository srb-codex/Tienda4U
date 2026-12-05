const MINUTE_MS = 60_000;
const DAY_MS = 24 * 60 * MINUTE_MS;

function localDateKey(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function recentEntryDates(now = new Date()) {
  const date = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 12);
  return Array.from({ length: 7 }, (_, index) => {
    const day = { key: localDateKey(date), date: new Date(date), today: index === 0 };
    date.setDate(date.getDate() - 1);
    return day;
  });
}

export function offersEnteredOn(sections, dateKey) {
  const matches = new Map();
  for (const { offers } of sections) {
    for (const offer of offers) {
      if (offer.enteredAt && localDateKey(new Date(offer.enteredAt)) === dateKey) {
        if (!matches.has(offer.id)) matches.set(offer.id, offer);
      }
    }
  }
  return [...matches.values()];
}

function toEpochMs(value) {
  return value instanceof Date ? value.getTime() : Number(value);
}

export function isLeavingWithin24h(offer, now = Date.now()) {
  const exitMs = offer?.leavesAt ? Date.parse(offer.leavesAt) : NaN;
  if (!Number.isFinite(exitMs)) return false;
  const remainingMs = exitMs - toEpochMs(now);
  return remainingMs > 0 && remainingMs < DAY_MS;
}

export function nextLeavingFilterChange(offer, now) {
  const exitMs = Date.parse(offer.leavesAt);
  if (!Number.isFinite(exitMs) || exitMs <= now) return Infinity;
  const entersAt = exitMs - DAY_MS + 1;
  return entersAt > now ? entersAt : exitMs;
}

export function formatExitCountdown(leavesAt, now = Date.now()) {
  if (!leavesAt) return 'Fecha no disponible';
  const exitMs = Date.parse(leavesAt);
  if (!Number.isFinite(exitMs)) return 'Fecha no disponible';

  const remainingMs = exitMs - toEpochMs(now);
  if (remainingMs <= 0) return 'Finalizada';
  if (remainingMs < MINUTE_MS) return '< 1 min';

  const totalMinutes = Math.floor(remainingMs / MINUTE_MS);
  const days = Math.floor(totalMinutes / 1440);
  const hours = Math.floor((totalMinutes % 1440) / 60);
  const minutes = totalMinutes % 60;

  if (days > 0) {
    const unit = days === 1 ? 'día' : 'días';
    return hours > 0 ? `${days} ${unit} ${hours} h` : `${days} ${unit}`;
  }
  if (hours > 0) {
    return minutes > 0 ? `${hours} h ${minutes} min` : `${hours} h`;
  }
  return `${minutes} min`;
}

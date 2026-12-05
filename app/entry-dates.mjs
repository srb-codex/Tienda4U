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

import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  formatExitCountdown,
  isLeavingWithin24h,
  nextLeavingFilterChange,
  offersEnteredOn,
  recentEntryDates,
} from '../app/entry-dates.mjs';

const NOW = Date.parse('2026-12-05T19:00:00.000Z');
const MIN = 60_000;
const HOUR = 60 * MIN;
const isoAfter = ms => new Date(NOW + ms).toISOString();

test('formatExitCountdown formatea días, horas, minutos y casos límite', () => {
  assert.equal(formatExitCountdown(null, NOW), 'Fecha no disponible');
  assert.equal(formatExitCountdown('no-es-fecha', NOW), 'Fecha no disponible');
  assert.equal(formatExitCountdown(isoAfter(0), NOW), 'Finalizada');
  assert.equal(formatExitCountdown(isoAfter(-5 * MIN), NOW), 'Finalizada');
  assert.equal(formatExitCountdown(isoAfter(30_000), NOW), '< 1 min');
  assert.equal(formatExitCountdown(isoAfter(45 * MIN), NOW), '45 min');
  assert.equal(formatExitCountdown(isoAfter(5 * HOUR), NOW), '5 h');
  assert.equal(formatExitCountdown(isoAfter(24 * HOUR - 1), NOW), '23 h 59 min');
  assert.equal(formatExitCountdown(isoAfter(24 * HOUR), NOW), '1 día');
  assert.equal(formatExitCountdown(isoAfter(48 * HOUR), NOW), '2 días');
  assert.equal(formatExitCountdown(isoAfter(52 * HOUR + 15 * MIN), NOW), '2 días 4 h');
});

test('isLeavingWithin24h filtra estrictamente ofertas activas con salida en menos de 24 h', () => {
  assert.equal(isLeavingWithin24h({ leavesAt: isoAfter(MIN) }, NOW), true);
  assert.equal(isLeavingWithin24h({ leavesAt: isoAfter(12 * HOUR) }, NOW), true);
  assert.equal(isLeavingWithin24h({ leavesAt: isoAfter(24 * HOUR - 1) }, NOW), true);

  assert.equal(isLeavingWithin24h({ leavesAt: isoAfter(24 * HOUR) }, NOW), false);
  assert.equal(isLeavingWithin24h({ leavesAt: isoAfter(25 * HOUR) }, NOW), false);
  assert.equal(isLeavingWithin24h({ leavesAt: isoAfter(0) }, NOW), false);
  assert.equal(isLeavingWithin24h({ leavesAt: isoAfter(-1000) }, NOW), false);
  assert.equal(isLeavingWithin24h({ leavesAt: null }, NOW), false);
  assert.equal(isLeavingWithin24h({ leavesAt: 'invalida' }, NOW), false);
});

test('recentEntryDates y offersEnteredOn conservan el comportamiento de Nuevo', () => {
  const days = recentEntryDates(new Date(2026, 11, 5, 19, 0, 0));
  assert.equal(days.length, 7);
  assert.equal(days[0].today, true);
  assert.equal(days[0].key, '2026-12-05');

  const sections = [
    {
      title: 'A',
      offers: [
        { id: '1', enteredAt: new Date(2026, 11, 5, 10, 0, 0).toISOString() },
        { id: '2', enteredAt: new Date(2026, 11, 4, 10, 0, 0).toISOString() },
      ],
    },
    {
      title: 'B',
      offers: [{ id: '1', enteredAt: new Date(2026, 11, 5, 10, 0, 0).toISOString() }],
    },
  ];

  const matched = offersEnteredOn(sections, '2026-12-05');
  assert.deepEqual(matched.map(o => o.id), ['1']);
});

test('el filtro cambia al entrar en las últimas 24 h y en el instante de salida', () => {
  const offer = { leavesAt: isoAfter(25 * HOUR) };
  const entersAt = nextLeavingFilterChange(offer, NOW);
  assert.equal(entersAt, NOW + HOUR + 1);
  assert.equal(isLeavingWithin24h(offer, entersAt - 1), false);
  assert.equal(isLeavingWithin24h(offer, entersAt), true);

  const exitsAt = nextLeavingFilterChange(offer, entersAt);
  assert.equal(exitsAt, NOW + 25 * HOUR);
  assert.equal(isLeavingWithin24h(offer, exitsAt - 1), true);
  assert.equal(isLeavingWithin24h(offer, exitsAt), false);
  assert.equal(nextLeavingFilterChange(offer, exitsAt), Infinity);
  assert.equal(nextLeavingFilterChange({ leavesAt: null }, NOW), Infinity);
});

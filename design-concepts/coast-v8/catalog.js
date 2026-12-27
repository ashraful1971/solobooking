// Matches the BookingType fields. Currency values are cents, percentages are whole numbers.
// This fixture and session storage are the only data layer in the concept.
const samples = [
  {
    id: 1,
    name: 'Strategy session',
    description: 'A focused hour to clarify your goals and map out your next steps.',
    duration: 60,
    price: 12000,
    buffer_time: 15,
    deposit_type: 'percent',
    deposit_amount: 25,
    active: true,
    bookings_count: 18,
  },
  {
    id: 2,
    name: 'Discovery call',
    description: 'A quick introduction to your project and a chance to see if we’re a good fit.',
    duration: 30,
    price: 0,
    buffer_time: 5,
    active: true,
    bookings_count: 24,
  },
  {
    id: 3,
    name: 'Web design consultation',
    description:
      'Bring your website and we’ll explore practical improvements to its layout, content and navigation.',
    duration: 60,
    price: 15000,
    buffer_time: 15,
    deposit_type: 'fixed',
    deposit_amount: 5000,
    active: true,
    bookings_count: 12,
  },
  {
    id: 4,
    name: 'Portfolio review',
    description: 'Get specific feedback on your best work and how to present it to potential clients.',
    duration: 45,
    price: 9000,
    buffer_time: 10,
    active: true,
    bookings_count: 8,
  },
  {
    id: 5,
    name: 'Brand workshop',
    description:
      'Define your audience and map out the voice, colors and visual direction of your brand.',
    duration: 90,
    price: 24000,
    buffer_time: 30,
    deposit_type: 'percent',
    deposit_amount: 50,
    active: false,
    bookings_count: 0,
  },
];
const storageKey = storePrefix + '-services';
const initialServices = ['start', 'blank'].includes(demo)
  ? []
  : startingEmpty
  ? samples.slice(0, demo === 'empty' ? 3 : 1).map((s) => ({ ...s, bookings_count: 0 }))
  : samples;
function readServices() {
  try {
    return JSON.parse(sessionStorage.getItem(storageKey)) ?? initialServices;
  } catch {
    return initialServices;
  }
}
let services = readServices();

const dollars = (cents) => moneyIn(cents, owner.currency);
const priceLabel = (cents) => (cents ? dollars(cents) : 'Free');
const duration = (mins) =>
  mins < 60 ? mins + ' min' : Math.floor(mins / 60) + 'h' + (mins % 60 ? ' ' + (mins % 60) + 'm' : '');
const deposit = (s) =>
  s.deposit_type === 'percent'
    ? Math.round((s.price * s.deposit_amount) / 100)
    : s.deposit_type === 'fixed'
    ? s.deposit_amount
    : 0;
const depositLabel = (s) =>
  s.deposit_type === 'percent' ? s.deposit_amount + '%' : dollars(deposit(s));
const serviceById = (id) => services.find((s) => s.id === id);
const escapeText = (value) => {
  const el = document.createElement('div');
  el.textContent = value;
  return el.innerHTML.replaceAll('"', '&quot;');
};

// A stable palette per service, independent of sorting, filtering and name changes.
const tileColors = ['peach', 'lilac', 'aqua', 'honey', 'blue', 'rose', 'mint', 'orchid'];
const letters =
  typeof Intl.Segmenter === 'function'
    ? new Intl.Segmenter(undefined, { granularity: 'grapheme' })
    : null;
function tileInitial(text) {
  const name = text.trim();
  const letter = letters
    ? letters.segment(name)[Symbol.iterator]().next().value?.segment
    : Array.from(name)[0];
  const capital = (letter || '?').toLocaleUpperCase();
  return Array.from(capital).length > Array.from(letter || '?').length ? letter : capital;
}
const paletteKey = storageKey + '-colors';
let palette = {};
try {
  palette = JSON.parse(sessionStorage.getItem(paletteKey)) || {};
} catch {}
function serviceColor(s) {
  if (!tileColors.includes(palette[s.id])) {
    const used = new Set(
      services
        .filter((item) => tileInitial(item.name) === tileInitial(s.name))
        .map((item) => palette[item.id]),
    );
    const index = (s.id - 1) % tileColors.length;
    const choices = tileColors.slice(index).concat(tileColors.slice(0, index));
    palette[s.id] = choices.find((c) => !used.has(c)) || choices[0];
    try {
      sessionStorage.setItem(paletteKey, JSON.stringify(palette));
    } catch {}
  }
  return palette[s.id];
}
services.forEach(serviceColor);
function letterTile(s) {
  return (
    '<span class="symbol ' +
    serviceColor(s) +
    '" aria-hidden="true">' +
    escapeText(tileInitial(s.name)) +
    '</span>'
  );
}

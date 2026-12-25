import data from '../emergency_numbers.json';
import helplines from '../helplines.json';

export const { checked, countries, unconfirmed } = data;

const SERVICES = [
  { key: 'police', label: 'Police' },
  { key: 'ambulance', label: 'Ambulance' },
  { key: 'fire', label: 'Fire' },
];

// Everyday names that differ from the ones in the list.
const ALIASES = {
  AE: 'UAE Emirates Dubai',
  CD: 'DRC',
  CI: "Côte d'Ivoire",
  CZ: 'Czech Republic',
  GB: 'UK Great Britain England Scotland Wales Northern Ireland',
  KR: 'Republic of Korea',
  MM: 'Burma',
  NL: 'Holland',
  SZ: 'Swaziland',
  TL: 'East Timor',
  TR: 'Türkiye',
  US: 'USA America',
};

const joinWords = (words) =>
  words.length < 2 ? words.join('') : `${words.slice(0, -1).join(', ')} and ${words.at(-1)}`;

const sentenceCase = (text) => text.charAt(0).toUpperCase() + text.slice(1).toLowerCase();

// Services that share a number are listed together: "112, Ambulance and fire".
export const numberGroups = (country) => {
  const groups = [];
  SERVICES.forEach(({ key, label }) => {
    const numbers = country[key];
    if (numbers.length === 0) return;
    const same = groups.find((group) => group.numbers.join() === numbers.join());
    if (same) same.services.push(label);
    else groups.push({ numbers, services: [label] });
  });
  return groups.map(({ numbers, services }) => ({
    numbers,
    label: sentenceCase(joinWords(services)),
  }));
};

export const missingServices = (country) => {
  const missing = SERVICES.filter(({ key }) => country[key].length === 0);
  return joinWords(missing.map(({ label }) => label.toLowerCase()));
};

// For the list: one number when it reaches every service, otherwise the main
// number for each.
export const numberSummary = (country) => {
  const shared = country.police.find(
    (number) => country.ambulance.includes(number) && country.fire.includes(number)
  );
  if (shared) return shared;
  return [...new Set(numberGroups(country).map((group) => group.numbers[0]))].join(', ');
};

const TOPICS = [
  { id: 'health', label: 'Health' },
  { id: 'people', label: 'Safety and support' },
  { id: 'travel', label: 'Travel' },
  { id: 'services', label: 'Everyday services' },
];

export const helplinesOf = (country) => helplines[country.code] || [];

export const helplineGroups = (country) =>
  TOPICS.map((topic) => ({
    ...topic,
    items: helplinesOf(country).filter((line) => line.topic === topic.id),
  })).filter((topic) => topic.items.length > 0);

export const helplineContact = (country, line) => ({
  'Display Name': `${line.name}, ${country.name}`,
  'Mobile Phone': line.number,
  Notes: line.hint || '',
  Categories: 'Helpline',
});

export const emergencyText = (country) =>
  [
    `Emergency numbers in ${country.name}`,
    ...numberGroups(country).map(({ label, numbers }) => `${label}: ${numbers.join(' or ')}`),
    ...helplinesOf(country).map(({ name, number }) => `${name}: ${number}`),
  ].join('\n');

export const emergencyContacts = (country) =>
  numberGroups(country).map(({ label, numbers }) => ({
    'Display Name': `${country.name}: ${label.toLowerCase()}`,
    'Mobile Phone': numbers[0],
    'Home Phone': numbers[1] || '',
    Categories: 'Emergency',
  }));

const plain = (text) =>
  text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();

const searchable = new Map(
  countries.map((country) => [
    country.code,
    plain(` ${country.name} ${ALIASES[country.code] || ''}`),
  ])
);

export const findCountries = (query) => {
  const text = plain(query.trim());
  if (!text) return countries;
  return countries.filter((country) => searchable.get(country.code).includes(` ${text}`));
};

const zonesOf = (code) => {
  const locale = new Intl.Locale(`und-${code}`);
  return (locale.getTimeZones ? locale.getTimeZones() : locale.timeZones) || [];
};

// Works from the device's time zone, so nothing is sent anywhere and no
// location permission is needed. Returns null when the browser can't tell.
export const localCountryCode = (timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone) => {
  try {
    const match = countries.find(({ code }) => zonesOf(code).includes(timeZone));
    return match ? match.code : null;
  } catch {
    return null;
  }
};

import {
  countries,
  emergencyContacts,
  emergencyText,
  findCountries,
  helplineContact,
  helplineGroups,
  helplinesOf,
  localCountryCode,
  missingServices,
  numberGroups,
  numberSummary,
  unconfirmed,
} from './emergency';

const country = (code) => countries.find((item) => item.code === code);

test('every listed country has a dialable number and appears once', () => {
  expect(new Set(countries.map((item) => item.code)).size).toBe(countries.length);
  countries.forEach((item) => {
    const numbers = [...item.police, ...item.ambulance, ...item.fire];
    expect(numbers.length).toBeGreaterThan(0);
    numbers.forEach((number) => expect(number).toMatch(/^\d{2,6}$/));
    expect(unconfirmed).not.toContain(item.name);
  });
});

test('well-known numbers are right', () => {
  const main = (code) => ['police', 'ambulance', 'fire'].map((key) => country(code)[key][0]);
  expect(main('IN')).toEqual(['112', '112', '112']);
  expect(main('US')).toEqual(['911', '911', '911']);
  expect(main('GB')).toEqual(['999', '999', '999']);
  expect(main('AU')).toEqual(['000', '000', '000']);
  expect(main('DE')).toEqual(['110', '112', '112']);
  expect(main('JP')).toEqual(['110', '119', '119']);
  expect(main('ZA')).toEqual(['10111', '10177', '10177']);
});

test('services sharing a number are grouped', () => {
  expect(numberGroups(country('IN'))).toEqual([
    { numbers: ['112'], label: 'Police, ambulance and fire' },
  ]);
  expect(numberGroups(country('DE')).map((group) => group.label)).toEqual([
    'Police',
    'Ambulance and fire',
  ]);
  expect(emergencyText(country('DE'))).toContain(
    'Emergency numbers in Germany\nPolice: 110\nAmbulance and fire: 112\n'
  );
});

test('the list shows a number that reaches every service when there is one', () => {
  expect(numberSummary(country('GR'))).toBe('112');
  expect(numberSummary(country('DE'))).toBe('110, 112');
});

test('services without a confirmed number are named', () => {
  expect(missingServices(country('NA'))).toBe('ambulance and fire');
  expect(missingServices(country('IN'))).toBe('');
});

test('saved contacts keep both numbers and the label', () => {
  expect(emergencyContacts(country('GB'))).toEqual([
    {
      'Display Name': 'United Kingdom: police, ambulance and fire',
      'Mobile Phone': '999',
      'Home Phone': '112',
      Categories: 'Emergency',
    },
  ]);
});

test('countries are found by name, everyday name or without accents', () => {
  const names = (query) => findCountries(query).map((item) => item.code);
  expect(names('uk')).toContain('GB');
  expect(names('usa')).toEqual(['US']);
  expect(names('reunion')).toEqual(['RE']);
  expect(names('zealand')).toEqual(['NZ']);
  expect(names('zzz')).toEqual([]);
});

test('every helpline has a topic, a name and a dialable number', () => {
  countries.forEach((item) => {
    const lines = helplinesOf(item);
    expect(helplineGroups(item).flatMap((group) => group.items)).toHaveLength(lines.length);
    lines.forEach(({ name, number, source }) => {
      expect(name).toBeTruthy();
      expect(number).toMatch(/^\+?[\d -]{3,20}$/);
      expect(source === undefined || source.startsWith('https://')).toBe(true);
    });
  });
});

test('India lists its national helplines, each with an official source', () => {
  const lines = helplinesOf(country('IN'));
  const number = (name) => lines.find((line) => line.name === name).number;
  expect(number('Women in distress')).toBe('181');
  expect(number('Child in danger or need')).toBe('1098');
  expect(number('Online fraud and cyber crime')).toBe('1930');
  expect(number('Trains and stations')).toBe('139');
  expect(lines.every((line) => line.source)).toBe(true);
  expect(helplineContact(country('IN'), lines[0])).toMatchObject({
    'Display Name': 'Ambulance, India',
    'Mobile Phone': '108',
    Categories: 'Helpline',
  });
});

test('an unknown time zone gives no country', () => {
  expect(localCountryCode('Nowhere/Here')).toBeNull();
});

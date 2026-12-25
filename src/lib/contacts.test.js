import {
  birthdayCountdown,
  daysToBirthday,
  groupByLetter,
  initialsOf,
  labelsOf,
  letterOf,
  mailHref,
  matchesQuery,
  sortContacts,
  toCsv,
  toQrCard,
  toVcard,
  withLabel,
  withoutLabel,
} from './contacts';

const kim = {
  _id: '1',
  'Display Name': 'Kim Harper',
  'E-mail Address': 'junecrane@furnitech.com',
  'Home Phone': '(883) 482-3894',
  Notes: 'Met in Pune, "booth 4"',
};
const elan = { _id: '2', 'Display Name': 'Élan Ortiz', _updatedAt: 50 };
const numeric = { _id: '3', 'Display Name': '24h Plumber' };

describe('matchesQuery', () => {
  test('matches words in any order and across fields', () => {
    expect(matchesQuery(kim, 'harper kim')).toBe(true);
    expect(matchesQuery(kim, 'kim furnitech')).toBe(true);
    expect(matchesQuery(kim, 'kim ortiz')).toBe(false);
  });

  test('matches phone numbers however they are typed', () => {
    expect(matchesQuery(kim, '883482')).toBe(true);
    expect(matchesQuery(kim, '883 482 3894')).toBe(true);
    expect(matchesQuery(kim, '999')).toBe(false);
    expect(matchesQuery(elan, '883')).toBe(false);
  });

  test('a blank query matches everything', () => {
    expect(matchesQuery(elan, '  ')).toBe(true);
  });
});

test('accented names file under their base letter, others under #', () => {
  expect(letterOf(elan)).toBe('E');
  expect(letterOf(numeric)).toBe('#');
  expect(initialsOf(kim)).toBe('KH');
});

test('sorts and groups', () => {
  const names = (list) => list.map((contact) => contact._id);
  expect(names(sortContacts([kim, elan, numeric], 'name-asc'))).toEqual(['3', '2', '1']);
  expect(names(sortContacts([kim, elan, numeric], 'name-desc'))).toEqual(['1', '2', '3']);
  expect(names(sortContacts([kim, elan], 'recent'))).toEqual(['2', '1']);
  expect(groupByLetter([numeric, elan, kim]).map((group) => group.letter)).toEqual(['#', 'E', 'K']);
});

test('CSV quotes commas and quotation marks', () => {
  const [header, row] = toCsv([kim]).split('\r\n');
  expect(header.startsWith('Display Name,First Name')).toBe(true);
  expect(row.endsWith('"Met in Pune, ""booth 4"""')).toBe(true);
});

test('contact card escapes text and skips empty fields', () => {
  const card = toVcard(kim);
  expect(card).toContain('TEL;TYPE=HOME:(883) 482-3894');
  expect(card).toContain('NOTE:Met in Pune\\, "booth 4"');
  expect(card).not.toContain('ORG:');
});

test('labels ignore case and blanks, and can be removed', () => {
  const labelled = withLabel(withLabel(kim, 'Work; Family'), ' work ');
  expect(labelsOf(labelled)).toEqual(['Work', 'Family']);
  expect(labelsOf(withoutLabel(labelled, 'Work'))).toEqual(['Family']);
  expect(matchesQuery(labelled, 'family')).toBe(true);
  expect(toVcard(labelled)).toContain('CATEGORIES:Work,Family');
});

test('counts down to the next birthday', () => {
  const now = new Date(2026, 11, 25, 18);
  const born = (Birthday) => ({ ...kim, Birthday });
  expect(birthdayCountdown(born('1990-12-25'), now)).toBe('today');
  expect(birthdayCountdown(born('1990-12-26'), now)).toBe('tomorrow');
  expect(daysToBirthday(born('1990-12-24'), now)).toBe(364);
  expect(daysToBirthday(born('14 March'), now)).toBe(null);
});

test('the QR card leaves out private notes and labels', () => {
  const card = toQrCard(withLabel(kim, 'Work'));
  expect(card).toContain('FN:Kim Harper');
  expect(card).not.toMatch(/NOTE|CATEGORIES/);
});

test('exported text cannot run as a spreadsheet formula, and phone numbers stay plain', () => {
  const csv = toCsv([
    {
      'Display Name': '=HYPERLINK("http://x")',
      Notes: '@SUM(A1)',
      'Mobile Phone': '+91 98200 00000',
    },
  ]);
  expect(csv).toContain(`"'=HYPERLINK(""http://x"")"`);
  expect(csv).toContain("'@SUM(A1)");
  expect(csv).toContain(',+91 98200 00000,');
});

test('exported text stays safe when a spreadsheet splits cells on semicolons', () => {
  const csv = toCsv([{ 'Display Name': 'Kim;=1+1', Notes: 'a\n=2+2; "@SUM(A1)' }]);
  const cells = csv.split(/[;\t\r\n]/).map((cell) => cell.replace(/^[ "]+/, ''));
  expect(cells.filter((cell) => /^[=+\-@]/.test(cell))).toEqual([]);
});

test('a line break of any kind cannot add a line to a contact card', () => {
  const card = toVcard({ 'Display Name': 'Kim\rTEL:1\nTEL:2\r\nTEL:3' });
  expect(card).toContain('FN:Kim\\nTEL:1\\nTEL:2\\nTEL:3\r\n');
  expect(card.split(/[\r\n]+/).filter((line) => line.startsWith('TEL'))).toEqual([]);
});

test('an email address cannot add fields to the message', () => {
  expect(mailHref('kim@example.com')).toBe('mailto:kim@example.com');
  expect(mailHref('a@b.com?bcc=c@d.com&body=hi')).toBe(
    'mailto:a@b.com%3Fbcc%3Dc@d.com%26body%3Dhi'
  );
});

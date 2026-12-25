import { parseCsv, readContacts } from './importCsv';
import { toCsv } from './contacts';

test('parses quotes, commas, line breaks and a byte order mark', () => {
  expect(parseCsv('\uFEFFName,Notes\r\n"Ortiz, Elan","said ""hi""\nthen left"\r\n\r\n')).toEqual([
    ['Name', 'Notes'],
    ['Ortiz, Elan', 'said "hi"\nthen left'],
  ]);
  expect(parseCsv('Name;Phone\nKim;123')).toEqual([
    ['Name', 'Phone'],
    ['Kim', '123'],
  ]);
});

test('reads Google Contacts columns and builds a missing name', () => {
  const { added } = readContacts(
    'First Name,Last Name,Organization Name,E-mail 1 - Value,Phone 1 - Value\nAda,Baird,Acme,ada@example.com,555 0100\n,,,,\n',
    []
  );
  expect(added).toEqual([
    {
      'Display Name': 'Ada Baird',
      'First Name': 'Ada',
      'Last Name': 'Baird',
      Organization: 'Acme',
      'E-mail Address': 'ada@example.com',
      'Mobile Phone': '555 0100',
    },
  ]);
});

test('an exported file imports back unchanged, and skips people already there', () => {
  const contact = {
    'Display Name': 'Kim Harper',
    'E-mail Address': 'kim@example.com',
    Birthday: '1990-03-14',
    Categories: 'Work; Family',
    Notes: 'Line one\nLine "two", end',
  };
  expect(readContacts(toCsv([contact]), []).added).toEqual([contact]);
  expect(readContacts(toCsv([contact, contact]), [contact])).toMatchObject({
    added: [],
    skipped: 2,
  });
});

test('rejects a file with no contact columns', () => {
  expect(readContacts('sku,price\n1,2', []).recognised).toBe(false);
});

test('formula-like text survives an export and import, and control characters are dropped', () => {
  const contact = { 'Display Name': '=Kim', Notes: '-later;=x\n- milk; "@home"' };
  expect(readContacts(toCsv([contact]), []).added).toEqual([contact]);
  expect(parseCsv('Name\rKi\u0000m\r')).toEqual([['Name'], ['Kim']]);
});

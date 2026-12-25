import { EXPORT_FIELDS, fullNameOf, primaryEmail, primaryPhone } from './contacts';

// Headers used by other contact apps, mapped to ours.
const ALIASES = {
  name: 'Display Name',
  'full name': 'Display Name',
  'given name': 'First Name',
  'family name': 'Last Name',
  email: 'E-mail Address',
  'e-mail': 'E-mail Address',
  'email address': 'E-mail Address',
  'e-mail 1 - value': 'E-mail Address',
  'e-mail 2 - value': 'E-mail 2 Address',
  'e-mail 3 - value': 'E-mail 3 Address',
  phone: 'Mobile Phone',
  mobile: 'Mobile Phone',
  'phone number': 'Mobile Phone',
  'phone 1 - value': 'Mobile Phone',
  'phone 2 - value': 'Home Phone',
  'phone 3 - value': 'Business Phone',
  company: 'Organization',
  'organization name': 'Organization',
  'organization 1 - name': 'Organization',
  title: 'Job Title',
  'organization title': 'Job Title',
  'organization 1 - title': 'Job Title',
  labels: 'Categories',
};
EXPORT_FIELDS.forEach((field) => {
  ALIASES[field.toLowerCase()] = field;
});

export const parseCsv = (source) => {
  const text = source
    .replace(/^\uFEFF/, '')
    .replace(/\r\n?/g, '\n')
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u0008\u000B-\u001F\u007F]/g, '');
  const firstLine = text.split('\n', 1)[0];
  const delimiter = !firstLine.includes(',') && firstLine.includes(';') ? ';' : ',';

  const rows = [];
  let row = [];
  let cell = '';
  let quoted = false;
  const endCell = () => {
    row.push(cell);
    cell = '';
  };
  const endRow = () => {
    endCell();
    if (row.some((value) => value.trim())) rows.push(row);
    row = [];
  };

  for (let i = 0; i < text.length; i += 1) {
    const char = text[i];
    if (quoted) {
      if (char !== '"') cell += char;
      else if (text[i + 1] === '"') {
        cell += '"';
        i += 1;
      } else quoted = false;
    } else if (char === '"' && cell === '') quoted = true;
    else if (char === delimiter) endCell();
    else if (char === '\n') endRow();
    else cell += char;
  }
  endRow();
  return rows;
};

const identity = (contact) =>
  [contact['Display Name'], primaryEmail(contact), primaryPhone(contact)]
    .map((value) => (value || '').trim().toLowerCase())
    .join('\n');

// Returns the contacts to add, how many were already in the book, and whether
// the file had any column we recognise.
export const readContacts = (source, existing) => {
  const [header = [], ...rows] = parseCsv(source);
  const fields = header.map((name) => ALIASES[name.trim().toLowerCase()]);
  if (!fields.some(Boolean)) return { recognised: false, added: [], skipped: 0 };

  const seen = new Set(existing.map(identity));
  const added = [];
  let skipped = 0;

  rows.forEach((row) => {
    const contact = {};
    fields.forEach((field, index) => {
      // Our own export puts an apostrophe before text that looks like a formula.
      const value = (row[index] || '').trim().replace(/^'(?=[=+\-@])/, '');
      if (field && value && !contact[field]) contact[field] = value;
    });
    contact['Display Name'] =
      contact['Display Name'] ||
      fullNameOf(contact) ||
      contact['Organization'] ||
      primaryEmail(contact) ||
      primaryPhone(contact);
    if (!contact['Display Name']) return;

    const key = identity(contact);
    if (seen.has(key)) {
      skipped += 1;
      return;
    }
    seen.add(key);
    added.push(contact);
  });
  return { recognised: true, added, skipped };
};

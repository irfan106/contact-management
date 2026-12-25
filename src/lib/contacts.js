// Field names match the columns of the source data, which are also the headers
// Google Contacts and Outlook expect in a CSV import.
export const EMAIL_FIELDS = [
  { key: 'E-mail Address', label: 'Email' },
  { key: 'E-mail 2 Address', label: 'Second email' },
  { key: 'E-mail 3 Address', label: 'Third email' },
];

export const PHONE_FIELDS = [
  { key: 'Mobile Phone', label: 'Mobile' },
  { key: 'Home Phone', label: 'Home phone' },
  { key: 'Business Phone', label: 'Work phone' },
];

export const EXPORT_FIELDS = [
  'Display Name',
  'First Name',
  'Last Name',
  'Job Title',
  'Organization',
  ...EMAIL_FIELDS.map((field) => field.key),
  ...PHONE_FIELDS.map((field) => field.key),
  'Birthday',
  'Categories',
  'Notes',
];

const collator = new Intl.Collator(undefined, { sensitivity: 'base' });

export const nameOf = (contact) => contact['Display Name'] || 'Unnamed contact';

export const fullNameOf = (contact) =>
  [contact['First Name'], contact['Last Name']].filter(Boolean).join(' ');

export const primaryEmail = (contact) =>
  EMAIL_FIELDS.map((field) => contact[field.key]).find(Boolean) || '';

export const primaryPhone = (contact) =>
  PHONE_FIELDS.map((field) => contact[field.key]).find(Boolean) || '';

export const initialsOf = (contact) => {
  const words = nameOf(contact).trim().split(/\s+/);
  const letters = words.length > 1 ? [words[0], words[words.length - 1]] : [words[0]];
  return letters.map((word) => Array.from(word)[0]).join('').toUpperCase();
};

export const letterOf = (contact) => {
  const first = nameOf(contact).trim().normalize('NFD').charAt(0).toUpperCase();
  return first >= 'A' && first <= 'Z' ? first : '#';
};

// Labels live in the "Categories" column, separated by semicolons.
export const labelsOf = (contact) =>
  (contact['Categories'] || '').split(';').map((label) => label.trim()).filter(Boolean);

export const withLabel = (contact, text) => {
  const labels = labelsOf(contact);
  const isNew = (label) => !labels.some((item) => item.toLowerCase() === label.toLowerCase());
  text
    .split(';')
    .map((label) => label.trim())
    .filter(Boolean)
    .forEach((label) => isNew(label) && labels.push(label));
  return { ...contact, Categories: labels.join('; ') };
};

export const withoutLabel = (contact, label) => ({
  ...contact,
  Categories: labelsOf(contact).filter((item) => item !== label).join('; '),
});

export const allLabels = (contacts) =>
  [...new Set(contacts.flatMap(labelsOf))].sort(collator.compare);

// Birthdays are stored as YYYY-MM-DD. Imported files may hold other formats,
// which are shown as they are but can't be counted down to.
const parseBirthday = (contact) => {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(contact['Birthday'] || '');
  return match && { year: Number(match[1]), month: Number(match[2]) - 1, day: Number(match[3]) };
};

export const daysToBirthday = (contact, now = new Date()) => {
  const birthday = parseBirthday(contact);
  if (!birthday) return null;
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  let next = new Date(today.getFullYear(), birthday.month, birthday.day);
  if (next < today) next = new Date(today.getFullYear() + 1, birthday.month, birthday.day);
  return Math.round((next - today) / 86400000);
};

export const birthdayCountdown = (contact, now) => {
  const days = daysToBirthday(contact, now);
  if (days === null) return '';
  if (days === 0) return 'today';
  return days === 1 ? 'tomorrow' : `in ${days} days`;
};

export const birthdayText = (contact) => {
  const birthday = parseBirthday(contact);
  if (!birthday) return contact['Birthday'] || '';
  return new Date(birthday.year, birthday.month, birthday.day).toLocaleDateString(undefined, {
    dateStyle: 'long',
  });
};

// Every word typed has to match somewhere. Phone numbers also match on digits
// alone, so "883482" finds "(883) 482-3894".
export const matchesQuery = (contact, query) => {
  const trimmed = query.trim().toLowerCase();
  if (!trimmed) return true;

  const text = EXPORT_FIELDS.map((field) => contact[field] || '').join('\n').toLowerCase();
  if (trimmed.split(/\s+/).every((word) => text.includes(word))) return true;

  if (!/^[\d\s()+.-]+$/.test(trimmed)) return false;
  const digits = trimmed.replace(/\D/g, '');
  return (
    digits.length > 0 &&
    PHONE_FIELDS.some((field) => (contact[field.key] || '').replace(/\D/g, '').includes(digits))
  );
};

export const sortContacts = (contacts, sort) => {
  const byName = (a, b) => collator.compare(nameOf(a), nameOf(b));
  const sorted = [...contacts];
  if (sort === 'name-desc') return sorted.sort((a, b) => byName(b, a));
  if (sort === 'recent') {
    return sorted.sort((a, b) => (b._updatedAt || 0) - (a._updatedAt || 0) || byName(a, b));
  }
  if (sort === 'birthday') {
    const days = (contact) => daysToBirthday(contact) ?? Infinity;
    return sorted.sort((a, b) => (days(a) === days(b) ? byName(a, b) : days(a) - days(b)));
  }
  return sorted.sort(byName);
};

// Splits an already name-sorted list into [{ letter, contacts }].
export const groupByLetter = (contacts) => {
  const groups = new Map();
  contacts.forEach((contact) => {
    const letter = letterOf(contact);
    if (!groups.has(letter)) groups.set(letter, []);
    groups.get(letter).push(contact);
  });
  return Array.from(groups, ([letter, items]) => ({ letter, contacts: items }));
};

// A spreadsheet runs a cell that starts with = + - or @ as a formula, so such text
// gets a leading apostrophe. Some regions split cells on semicolons or tabs, so the
// text after those and after line breaks is covered too. Plain phone numbers like
// +91 98… are left alone.
const FORMULA_START = /(^|[;\t\r\n])([ "]*)(?=[=+\-@])/g;
const ESCAPED_FORMULA = /(^|[;\t\r\n])([ "]*)'(?=[=+\-@])/g;
const PLAIN_PHONE = /^\+?[\d\s().-]+$/;

const csvCell = (value) => {
  const safe = PLAIN_PHONE.test(value) ? value : value.replace(FORMULA_START, "$1$2'");
  return /[",\r\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
};

// Undoes the apostrophes when a file is imported again.
export const unescapeFormulas = (value) => value.replace(ESCAPED_FORMULA, '$1$2');

export const toCsv = (contacts) =>
  [EXPORT_FIELDS, ...contacts.map((contact) => EXPORT_FIELDS.map((field) => contact[field] || ''))]
    .map((row) => row.map(csvCell).join(','))
    .join('\r\n');

const vcardText = (value = '') =>
  value.replace(/\\/g, '\\\\').replace(/\r\n|\r|\n/g, '\\n').replace(/([,;])/g, '\\$1');

const vcardLabels = (contact) => labelsOf(contact).map(vcardText).join(',');

export const toVcard = (contact) => {
  const phoneTypes = { 'Mobile Phone': 'CELL', 'Home Phone': 'HOME', 'Business Phone': 'WORK' };
  const lines = [
    'BEGIN:VCARD',
    'VERSION:3.0',
    `FN:${vcardText(nameOf(contact))}`,
    `N:${vcardText(contact['Last Name'])};${vcardText(contact['First Name'])};;;`,
    contact['Organization'] && `ORG:${vcardText(contact['Organization'])}`,
    contact['Job Title'] && `TITLE:${vcardText(contact['Job Title'])}`,
    ...EMAIL_FIELDS.map(({ key }) => contact[key] && `EMAIL:${vcardText(contact[key])}`),
    ...PHONE_FIELDS.map(
      ({ key }) => contact[key] && `TEL;TYPE=${phoneTypes[key]}:${vcardText(contact[key])}`
    ),
    parseBirthday(contact) && `BDAY:${contact['Birthday']}`,
    labelsOf(contact).length > 0 && `CATEGORIES:${vcardLabels(contact)}`,
    contact['Notes'] && `NOTE:${vcardText(contact['Notes'])}`,
    'END:VCARD',
  ];
  return `${lines.filter(Boolean).join('\r\n')}\r\n`;
};

// Notes and labels are private to this book, and a short card scans more easily.
export const toQrCard = (contact) => toVcard({ ...contact, Notes: '', Categories: '' });

// Encoded so an address can't add its own subject, body or recipients.
export const mailHref = (email) =>
  `mailto:${encodeURIComponent(email.trim()).replace(/%40/g, '@')}`;

export const toPlainText = (contact) =>
  [
    nameOf(contact),
    [contact['Job Title'], contact['Organization']].filter(Boolean).join(', '),
    ...[...EMAIL_FIELDS, ...PHONE_FIELDS].map(({ key }) => contact[key]),
  ]
    .filter(Boolean)
    .join('\n');

export const downloadFile = (filename, content, type) => {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};

// The clipboard API is missing on plain http and can be refused by permission
// settings, so fall back to copying a selection.
export const copyText = async (text) => {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const previousFocus = document.activeElement;
    const field = document.createElement('textarea');
    field.value = text;
    field.style.position = 'fixed';
    field.style.opacity = '0';
    // An open dialog pulls focus back from anything outside it.
    (previousFocus?.closest('[role="dialog"]') || document.body).appendChild(field);
    field.select();
    const copied = document.execCommand('copy');
    field.remove();
    previousFocus?.focus();
    return copied;
  }
};

export const countLabel = (count) =>
  `${count.toLocaleString()} ${count === 1 ? 'contact' : 'contacts'}`;

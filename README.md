# Contact Management

Emergency numbers and helplines by country, next to your own contacts, in the browser.

Live site: https://irfan-contact-management.netlify.app/

## Features

- Police, ambulance and fire numbers for 217 countries, opening on the one that matches your time zone
- Helplines for 135 countries: mental health, children, women, travel, gas leaks, fraud and more
- Save any number to your own contacts
- Search by name, email, phone number (any format) or notes. Press `/` to jump to search.
- A–Z index for jumping to any letter
- Turn through contacts with the arrow buttons or the left and right arrow keys
- Write notes directly on a contact's page
- Sorting, and filters for favourites and contacts with no phone number
- Add, edit and delete contacts, with undo after deleting
- Select several contacts to copy their emails, favourite, export or delete them
- Label contacts (Family, Work and so on) one at a time or in bulk, and filter by label
- Birthdays with a countdown, and a list sorted by who is next
- Import from CSV, including files from Google Contacts and Outlook, skipping people already there
- Export to CSV, or share one contact as a QR code or contact card (`.vcf`)
- Call, email or copy details in one click

Contacts are saved in the browser's local storage and never leave the device.

Emergency numbers are in `src/emergency_numbers.json`. A number is only included when at least two
of three public lists give it: [Wikipedia](https://en.wikipedia.org/wiki/List_of_emergency_telephone_numbers),
[Android](https://source.android.com/docs/core/connect/emergency-number-db) and
[Microsoft Teams](https://learn.microsoft.com/en-us/microsoftteams/emergency-numbers-reference).
Countries where they disagree are left out.

Helplines are in `src/helplines.json`. Entries with a `source` were found on that official page. The
rest are members of [Child Helpline International](https://childhelplineinternational.org/helplines/)
or appear in two public lists. Numbers were last compared on 25 December 2026.

## Development

```
npm install
npm start        # http://localhost:3000
npm test
npm run build
```

import React, { useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import NumbersIcon from '@mui/icons-material/LocalPhoneOutlined';
import IconButton from '@mui/material/IconButton';
import Menu from '@mui/material/Menu';
import MenuItem from '@mui/material/MenuItem';
import Snackbar from '@mui/material/Snackbar';
import CloseIcon from '@mui/icons-material/CloseRounded';
import MoreIcon from '@mui/icons-material/MoreVertRounded';
import SearchIcon from '@mui/icons-material/SearchRounded';
import PeopleIcon from '@mui/icons-material/PeopleAltOutlined';
import ContactDetails from './ContactDetails';
import ContactDialog from './ContactDialog';
import ImportantNumbers from './ImportantNumbers';
import LabelInput from './LabelInput';
import ShareDialog from './ShareDialog';
import Sidebar from './Sidebar';
import useContacts from '../hooks/useContacts';
import {
  countries,
  emergencyContacts,
  emergencyText,
  findCountries,
  helplineContact,
  localCountryCode,
} from '../lib/emergency';
import { readContacts } from '../lib/importCsv';
import {
  allLabels,
  copyText,
  countLabel,
  downloadFile,
  groupByLetter,
  labelsOf,
  matchesQuery,
  nameOf,
  primaryEmail,
  primaryPhone,
  sortContacts,
  toCsv,
  toPlainText,
  toVcard,
  withLabel,
  withoutLabel,
} from '../lib/contacts';

const Home = () => {
  const {
    contacts,
    favourites,
    saveFailed,
    saveContact,
    saveContacts,
    deleteContacts,
    restoreContacts,
    setFavourite,
  } = useContacts();

  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('all');
  const [sort, setSort] = useState('name-asc');
  const [chosenLabel, setChosenLabel] = useState('');
  const [openId, setOpenId] = useState(null);
  const [turn, setTurn] = useState('next'); // which way the page slides in
  const [selectedIds, setSelectedIds] = useState(() => new Set());
  const [editing, setEditing] = useState(null);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [sharing, setSharing] = useState(false);
  const [labelling, setLabelling] = useState(false);
  const [toast, setToast] = useState(null);
  const [menuAnchor, setMenuAnchor] = useState(null);
  const [inNumbers, setInNumbers] = useState(() => window.location.hash !== '#contacts');
  const [countryQuery, setCountryQuery] = useState('');
  const [localCode] = useState(() => localCountryCode());
  const [countryCode, setCountryCode] = useState(localCode);
  // Small screens show one pane at a time.
  const [showDetails, setShowDetails] = useState(inNumbers && Boolean(localCode));
  const importRef = useRef(null);
  const searchRef = useRef(null);

  const notify = (message, onUndo) => setToast({ id: Date.now(), message, onUndo });

  const deferredQuery = useDeferredValue(query);
  const labels = useMemo(() => allLabels(contacts), [contacts]);
  // A label disappears once no contact carries it.
  const label = labels.includes(chosenLabel) ? chosenLabel : '';
  const searched = useMemo(
    () =>
      contacts.filter(
        (contact) =>
          (!label || labelsOf(contact).includes(label)) && matchesQuery(contact, deferredQuery)
      ),
    [contacts, deferredQuery, label]
  );

  const filters = useMemo(() => {
    const starred = searched.filter((contact) => favourites.has(contact._id));
    const noPhone = searched.filter((contact) => !primaryPhone(contact));
    return [
      { id: 'all', label: 'All', items: searched },
      { id: 'favourites', label: 'Favourites', items: starred },
      { id: 'no-phone', label: 'No phone', items: noPhone },
    ].map((item) => ({ ...item, count: item.items.length }));
  }, [searched, favourites]);

  const { visible, groups } = useMemo(() => {
    const sorted = sortContacts(filters.find((item) => item.id === filter).items, sort);
    return {
      visible: sorted,
      groups:
        sort === 'recent' || sort === 'birthday'
          ? [{ letter: '', contacts: sorted }].filter((group) => group.contacts.length > 0)
          : groupByLetter(sorted),
    };
  }, [filters, filter, sort]);

  const openContact = contacts.find((contact) => contact._id === openId) || visible[0] || null;
  const allVisibleSelected =
    visible.length > 0 && visible.every((contact) => selectedIds.has(contact._id));
  const selectedContacts = contacts.filter((contact) => selectedIds.has(contact._id));

  const position = openContact ? visible.indexOf(openContact) : -1;

  const handleTurn = (step) => {
    const next = visible[position + step];
    if (!next) return;
    setTurn(step > 0 ? 'next' : 'previous');
    setOpenId(next._id);
  };

  const matchingCountries = useMemo(() => findCountries(countryQuery), [countryQuery]);
  const openCountry = countries.find((country) => country.code === countryCode) || null;

  const handleOpenCountry = (code) => {
    setCountryCode(code);
    setShowDetails(true);
  };

  // The address remembers which page is open, so a reload stays there.
  const showPage = (hash) =>
    window.history.replaceState(null, '', hash || window.location.pathname);

  const handleShowNumbers = () => {
    setInNumbers(true);
    setCountryQuery('');
    // On small screens, go straight to the numbers when the country is known.
    setShowDetails(Boolean(countryCode));
    showPage('');
  };

  const handleShowContacts = () => {
    setInNumbers(false);
    setShowDetails(false);
    showPage('#contacts');
  };

  const handleSaveNumbers = (items) => {
    const existing = new Set(contacts.map(nameOf));
    const added = items.filter((item) => !existing.has(nameOf(item)));
    if (added.length === 0) {
      notify('Already in your contacts');
      return;
    }
    const ids = saveContacts(added);
    notify(`Saved ${added.map(nameOf).join(' and ')}`, () => deleteContacts(ids));
  };

  // Outside text fields and dialogs, "/" jumps to search and the left and right
  // arrows turn the page.
  const isDialogOpen =
    Boolean(editing) || confirmingDelete || sharing || labelling || Boolean(menuAnchor);
  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.ctrlKey || event.metaKey || event.altKey || isDialogOpen) return;
      if (event.target.closest?.('input:not([type="checkbox"]), textarea, select')) return;
      if (event.key === 'ArrowLeft' && !inNumbers) handleTurn(-1);
      if (event.key === 'ArrowRight' && !inNumbers) handleTurn(1);
      if (event.key === '/') {
        event.preventDefault();
        // The search box is hidden behind the open contact on small screens.
        flushSync(() => setShowDetails(false));
        searchRef.current?.focus();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  });

  const latest = useRef();
  useEffect(() => {
    latest.current = { visible, position };
  });

  const handleOpen = useCallback((id) => {
    const target = latest.current.visible.findIndex((contact) => contact._id === id);
    setTurn(target < latest.current.position ? 'previous' : 'next');
    setOpenId(id);
    setShowDetails(true);
  }, []);

  const handleToggleSelect = useCallback((id) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (!next.delete(id)) next.add(id);
      return next;
    });
  }, []);

  const handleToggleSelectAll = () => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      visible.forEach((contact) =>
        allVisibleSelected ? next.delete(contact._id) : next.add(contact._id)
      );
      return next;
    });
  };

  const handleToggleFavourite = useCallback(
    (id) => setFavourite([id], !favourites.has(id)),
    [favourites, setFavourite]
  );

  // One search box serves whichever list is showing.
  const search = inNumbers
    ? {
        value: countryQuery,
        onChange: setCountryQuery,
        openFirst: () => matchingCountries[0] && handleOpenCountry(matchingCountries[0].code),
        placeholder: 'Search countries',
        label: 'Search countries',
      }
    : {
        value: query,
        onChange: setQuery,
        openFirst: () => visible[0] && handleOpen(visible[0]._id),
        placeholder: 'Search name, email or phone',
        label: 'Search contacts',
      };

  const handleSearchKeyDown = (event) => {
    if (event.key === 'Escape') search.onChange('');
    if (event.key === 'Enter') search.openFirst();
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      document.querySelector('.row-main')?.focus();
    }
  };

  const handleSave = (contact) => {
    const isNew = !contact._id;
    const saved = saveContact(contact);
    setEditing(null);
    if (isNew) {
      setQuery('');
      setFilter('all');
      setChosenLabel('');
    }
    handleOpen(saved._id);
    notify(isNew ? `Added ${nameOf(saved)}` : 'Changes saved');
  };

  const handleSaveNotes = (notes) => {
    saveContact({ ...openContact, Notes: notes });
    notify('Note saved');
  };

  const handleLabelSelected = (text) => {
    setLabelling(false);
    saveContacts(selectedContacts.map((contact) => withLabel(contact, text)));
    notify(`Labelled ${countLabel(selectedContacts.length)}`);
  };

  const handleImport = async (event) => {
    const [file] = event.target.files;
    event.target.value = ''; // so the same file can be chosen again
    if (!file) return;
    let result;
    try {
      result = readContacts(await file.text(), contacts);
    } catch {
      notify(`${file.name} couldn’t be read. Check that it’s a CSV file.`);
      return;
    }
    const { recognised, added, skipped } = result;
    if (!recognised) {
      notify('No contact columns found. The first row needs headings like Name, Email and Phone.');
      return;
    }
    const skippedNote = skipped > 0 ? `, skipped ${skipped.toLocaleString()} already here` : '';
    if (added.length === 0) {
      notify(`No new contacts to import${skippedNote}`);
      return;
    }
    const ids = saveContacts(added);
    setQuery('');
    setFilter('all');
    setChosenLabel('');
    setSort('recent');
    handleOpen(ids[0]);
    setShowDetails(false);
    notify(`Imported ${countLabel(added.length)}${skippedNote}`, () => deleteContacts(ids));
  };

  const handleDelete = (ids, message) => {
    const removed = new Set(ids);
    if (openContact && removed.has(openContact._id)) {
      const position = visible.findIndex((contact) => contact._id === openContact._id);
      const remaining = (contact) => !removed.has(contact._id);
      const next =
        visible.slice(position + 1).find(remaining) ||
        visible.slice(0, Math.max(position, 0)).reverse().find(remaining);
      setOpenId(next ? next._id : null);
      setShowDetails(false);
    }
    setSelectedIds((prev) => new Set([...prev].filter((id) => !removed.has(id))));
    deleteContacts(ids);
    notify(message, () => restoreContacts(ids));
  };

  const handleDeleteSelected = () => {
    setConfirmingDelete(false);
    handleDelete([...selectedIds], `Deleted ${countLabel(selectedIds.size)}`);
  };

  const handleCopy = async (text, message = 'Copied') => {
    const copied = await copyText(text);
    notify(copied ? message : 'Your browser blocked copying. Select the text and copy it instead.');
  };

  const handleCopySelected = () => {
    const emails = selectedContacts.map(primaryEmail).filter(Boolean);
    if (emails.length === 0) {
      notify('None of the selected contacts have an email address');
      return;
    }
    handleCopy(
      emails.join(', '),
      `Copied ${emails.length.toLocaleString()} email ${emails.length === 1 ? 'address' : 'addresses'}`
    );
  };

  const exportCsv = (items) => {
    // The byte order mark makes Excel read accented names correctly.
    downloadFile('contacts.csv', `\uFEFF${toCsv(items)}`, 'text/csv;charset=utf-8');
    notify(`Exported ${countLabel(items.length)}`);
  };

  const handleSaveCard = () => {
    const filename =
      nameOf(openContact)
        .replace(/[\\/:*?"<>|]+/g, ' ')
        .trim() || 'contact';
    downloadFile(`${filename}.vcf`, toVcard(openContact), 'text/vcard;charset=utf-8');
    notify(`Saved a contact card for ${nameOf(openContact)}`);
  };

  const emptyMessage = query.trim() ? (
    <>
      <p>No contacts match “{query.trim()}”.</p>
      <Button onClick={() => setQuery('')}>Clear search</Button>
    </>
  ) : label ? (
    <>
      <p>No one labelled {label} is in this list.</p>
      <Button onClick={() => setChosenLabel('')}>Show all labels</Button>
    </>
  ) : filter === 'favourites' ? (
    <p>Star a contact to keep it here.</p>
  ) : filter === 'no-phone' ? (
    <p>Every contact has a phone number.</p>
  ) : (
    <>
      <p>You have no contacts yet.</p>
      <Button onClick={() => setEditing({})}>Add contact</Button>
    </>
  );

  const hasSearch = inNumbers || contacts.length > 0;

  const topbar = (
    <header className="topbar">
      <h1 className="brand">
        <img src={`${process.env.PUBLIC_URL}/favicon.svg`} alt="" width="26" height="26" />
        Contact Management
      </h1>
      <div className="search">
        <SearchIcon className="search-icon" fontSize="small" />
        <input
          ref={searchRef}
          type="text"
          value={search.value}
          onChange={(event) => search.onChange(event.target.value)}
          onKeyDown={handleSearchKeyDown}
          placeholder={search.placeholder}
          aria-label={search.label}
        />
        {search.value ? (
          <button
            type="button"
            className="search-clear"
            onClick={() => {
              search.onChange('');
              searchRef.current.focus();
            }}
            aria-label="Clear search"
          >
            <CloseIcon fontSize="small" />
          </button>
        ) : (
          <kbd title="Press / to search">/</kbd>
        )}
      </div>
      <nav className="pages" aria-label="Pages">
        <button
          type="button"
          onClick={handleShowNumbers}
          aria-current={inNumbers ? 'page' : undefined}
        >
          <NumbersIcon />
          Important numbers
        </button>
        <button
          type="button"
          onClick={handleShowContacts}
          aria-current={inNumbers ? undefined : 'page'}
        >
          <PeopleIcon />
          My contacts
        </button>
      </nav>
      <div className="topbar-actions">
        <input ref={importRef} type="file" accept=".csv,text/csv" hidden onChange={handleImport} />
        {!inNumbers && contacts.length > 0 && (
          <>
            <Button variant="contained" onClick={() => setEditing({})}>
              Add<span className="wide-only">&nbsp;contact</span>
            </Button>
            <IconButton
              onClick={(event) => setMenuAnchor(event.currentTarget)}
              aria-label="More"
              aria-haspopup="menu"
              aria-expanded={Boolean(menuAnchor)}
              edge="end"
              size="small"
            >
              <MoreIcon />
            </IconButton>
          </>
        )}
        <Menu anchorEl={menuAnchor} open={Boolean(menuAnchor)} onClose={() => setMenuAnchor(null)}>
          <MenuItem
            onClick={() => {
              setMenuAnchor(null);
              importRef.current.click();
            }}
          >
            Import from CSV
          </MenuItem>
          <MenuItem
            disabled={visible.length === 0}
            onClick={() => {
              setMenuAnchor(null);
              exportCsv(visible);
            }}
          >
            Export {countLabel(visible.length)} as CSV
          </MenuItem>
        </Menu>
      </div>
    </header>
  );

  return (
    <div
      className={`app${showDetails ? ' app-show-details' : ''}${hasSearch ? '' : ' app-no-search'}`}
    >
      <a className="skip-link" href="#contact">
        {inNumbers ? 'Skip to numbers' : 'Skip to open contact'}
      </a>

      {topbar}

      {saveFailed && (
        <Alert severity="warning" square>
          This browser isn’t storing your changes. They’ll be lost when you close the page, so
          export a CSV to keep them.
        </Alert>
      )}

      {inNumbers ? (
        <ImportantNumbers
          matches={matchingCountries}
          query={countryQuery}
          country={openCountry}
          localCode={localCode}
          onOpen={handleOpenCountry}
          onClearSearch={() => setCountryQuery('')}
          onBack={() => setShowDetails(false)}
          onCopy={() => handleCopy(emergencyText(openCountry), 'Numbers copied')}
          onSave={() => handleSaveNumbers(emergencyContacts(openCountry))}
          onSaveHelpline={(line) => handleSaveNumbers([helplineContact(openCountry, line)])}
        />
      ) : contacts.length === 0 ? (
        <main className="welcome" id="contact" tabIndex={-1}>
          <h2>Who would you call first?</h2>
          <p>
            Add your family, your doctor or a neighbour. Contacts are stored only in this browser.
          </p>
          <div className="welcome-actions">
            <Button variant="contained" size="large" onClick={() => setEditing({})}>
              Add contact
            </Button>
            <Button variant="outlined" size="large" onClick={() => importRef.current.click()}>
              Import from CSV
            </Button>
          </div>
        </main>
      ) : (
        <main className="workspace">
          <Sidebar
            filters={filters}
            filter={filter}
            onFilterChange={setFilter}
            sort={sort}
            onSortChange={setSort}
            labels={labels}
            label={label}
            onLabelChange={setChosenLabel}
            groups={groups}
            visibleCount={visible.length}
            openId={openContact ? openContact._id : null}
            selectedIds={selectedIds}
            allVisibleSelected={allVisibleSelected}
            favourites={favourites}
            emptyMessage={emptyMessage}
            onOpen={handleOpen}
            onToggleSelect={handleToggleSelect}
            onToggleSelectAll={handleToggleSelectAll}
            onToggleFavourite={handleToggleFavourite}
            onClearSelection={() => setSelectedIds(new Set())}
            onCopySelected={handleCopySelected}
            onFavouriteSelected={() => {
              setFavourite([...selectedIds], true);
              notify(`Added ${countLabel(selectedIds.size)} to favourites`);
            }}
            onLabelSelected={() => setLabelling(true)}
            onExportSelected={() => exportCsv(selectedContacts)}
            onDeleteSelected={() => setConfirmingDelete(true)}
          />
          <section className="sheet" id="contact" tabIndex={-1} aria-label="Open contact">
            {openContact ? (
              <ContactDetails
                contact={openContact}
                isFavourite={favourites.has(openContact._id)}
                position={position}
                total={visible.length}
                turn={turn}
                onTurn={handleTurn}
                onBack={() => setShowDetails(false)}
                onEdit={() => setEditing(openContact)}
                onDelete={() => handleDelete([openContact._id], `Deleted ${nameOf(openContact)}`)}
                onCopy={(text) => handleCopy(text)}
                onSaveNotes={handleSaveNotes}
                onShare={() => setSharing(true)}
                knownLabels={labels}
                onAddLabel={(text) => saveContact(withLabel(openContact, text))}
                onRemoveLabel={(item) => saveContact(withoutLabel(openContact, item))}
                onShowLabel={(item) => {
                  setChosenLabel(item);
                  setFilter('all');
                  setQuery('');
                  setShowDetails(false);
                }}
                onToggleFavourite={handleToggleFavourite}
              />
            ) : (
              <p className="sheet-empty">Open a contact to see their details here.</p>
            )}
          </section>
        </main>
      )}

      {editing && (
        <ContactDialog contact={editing} onClose={() => setEditing(null)} onSave={handleSave} />
      )}

      {sharing && openContact && (
        <ShareDialog
          contact={openContact}
          onClose={() => setSharing(false)}
          onCopyDetails={() => handleCopy(toPlainText(openContact), 'Details copied')}
          onSaveCard={handleSaveCard}
        />
      )}

      <Dialog open={labelling} onClose={() => setLabelling(false)} aria-labelledby="label-title">
        <DialogTitle id="label-title">Label {countLabel(selectedIds.size)}</DialogTitle>
        <DialogContent>
          <p className="dialog-hint">Type a label and press Enter.</p>
          <LabelInput knownLabels={labels} onAdd={handleLabelSelected} autoFocus />
        </DialogContent>
        <DialogActions sx={{ padding: '12px 24px 20px' }}>
          <Button onClick={() => setLabelling(false)}>Cancel</Button>
        </DialogActions>
      </Dialog>

      <Dialog
        open={confirmingDelete}
        onClose={() => setConfirmingDelete(false)}
        aria-labelledby="delete-title"
      >
        <DialogTitle id="delete-title" sx={{ fontWeight: 700 }}>
          Delete {countLabel(selectedIds.size)}?
        </DialogTitle>
        <DialogContent>You can undo this for a few seconds afterwards.</DialogContent>
        <DialogActions sx={{ padding: '12px 24px 20px' }}>
          <Button onClick={() => setConfirmingDelete(false)}>Cancel</Button>
          <Button variant="contained" color="error" onClick={handleDeleteSelected}>
            Delete
          </Button>
        </DialogActions>
      </Dialog>

      <Snackbar
        key={toast?.id}
        open={Boolean(toast)}
        autoHideDuration={toast?.onUndo ? 8000 : 3000}
        onClose={(event, reason) => reason !== 'clickaway' && setToast(null)}
        message={toast?.message}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
        action={
          toast?.onUndo && (
            <Button
              size="small"
              sx={{ color: '#b9ccf7' }}
              onClick={() => {
                toast.onUndo();
                setToast(null);
              }}
            >
              Undo
            </Button>
          )
        }
      />
    </div>
  );
};

export default Home;

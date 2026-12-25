import React, { useEffect, useRef } from 'react';
import Button from '@mui/material/Button';
import IconButton from '@mui/material/IconButton';
import Tooltip from '@mui/material/Tooltip';
import CallIcon from '@mui/icons-material/CallOutlined';
import CopyIcon from '@mui/icons-material/ContentCopyRounded';
import PersonAddIcon from '@mui/icons-material/PersonAddAltOutlined';
import PreviousIcon from '@mui/icons-material/ChevronLeftRounded';
import {
  checked,
  helplineGroups,
  missingServices,
  numberGroups,
  numberSummary,
  unconfirmed,
} from '../lib/emergency';

const SOURCES = [
  {
    name: 'Wikipedia',
    href: 'https://en.wikipedia.org/wiki/List_of_emergency_telephone_numbers',
  },
  {
    name: 'Android',
    href: 'https://source.android.com/docs/core/connect/emergency-number-db',
  },
  {
    name: 'Microsoft Teams',
    href: 'https://learn.microsoft.com/en-us/microsoftteams/emergency-numbers-reference',
  },
];

const checkedOn = new Date(`${checked}T12:00`).toLocaleDateString(undefined, { dateStyle: 'long' });

const Helpline = ({ line, onSave }) => (
  <li>
    <div className="helpline-text">
      <span className="helpline-name">{line.name}</span>
      {(line.hint || line.source) && (
        <span className="helpline-hint">
          {line.hint}
          {line.hint && line.source && '. '}
          {line.source && (
            <a
              href={line.source}
              target="_blank"
              rel="noreferrer"
              aria-label={`Source for ${line.name}`}
            >
              Source
            </a>
          )}
        </span>
      )}
    </div>
    <a className="helpline-number" href={`tel:${line.number.replace(/[^\d+]/g, '')}`}>
      {line.number}
    </a>
    <Tooltip title="Save to my contacts">
      <IconButton size="small" onClick={onSave} aria-label={`Save ${line.name} to my contacts`}>
        <PersonAddIcon fontSize="small" />
      </IconButton>
    </Tooltip>
  </li>
);

const Country = ({ country, isLocal, onBack, onCopy, onSave, onSaveHelpline }) => {
  const missing = missingServices(country);
  const groups = helplineGroups(country);
  return (
    <article className="details emergency">
      <div className="pager">
        <button type="button" className="text-button back" onClick={onBack}>
          <PreviousIcon fontSize="small" />
          All countries
        </button>
      </div>

      <div key={country.code} className="turn-next">
        <header className="details-title">
          <h2>{country.name}</h2>
          {isLocal && <p>Where you are now, going by your time zone</p>}
        </header>

        <ul className="numbers">
          {numberGroups(country).map(({ label, numbers }) => (
            <li key={label}>
              <div>
                <h3>{label}</h3>
                <p className="number">
                  <a href={`tel:${numbers[0]}`}>{numbers[0]}</a>
                  {numbers[1] && (
                    <span>
                      or <a href={`tel:${numbers[1]}`}>{numbers[1]}</a>
                    </span>
                  )}
                </p>
              </div>
              <Button
                variant="contained"
                size="large"
                startIcon={<CallIcon />}
                href={`tel:${numbers[0]}`}
                aria-label={`Call ${numbers[0]}, ${label.toLowerCase()}`}
              >
                Call
              </Button>
            </li>
          ))}
        </ul>

        {missing && (
          <p className="numbers-missing">
            The sources disagree on {missing} here, so no number is shown. Ask locally.
          </p>
        )}

        <div className="details-actions">
          <Button variant="outlined" startIcon={<PersonAddIcon />} onClick={onSave}>
            Save to my contacts
          </Button>
          <Button variant="outlined" startIcon={<CopyIcon />} onClick={onCopy}>
            Copy all
          </Button>
        </div>

        {groups.map((group) => (
          <section className="helplines" key={group.id}>
            <h3>{group.label}</h3>
            <ul>
              {group.items.map((line) => (
                <Helpline key={line.name} line={line} onSave={() => onSaveHelpline(line)} />
              ))}
            </ul>
          </section>
        ))}

        <footer className="sources">
          <p>
            Emergency numbers appear in at least two of three public lists (
            {SOURCES.map(({ name, href }, index) => (
              <React.Fragment key={name}>
                {index > 0 && ', '}
                <a href={href} target="_blank" rel="noreferrer">
                  {name}
                </a>
              </React.Fragment>
            ))}
            ).
            {groups.length > 0 && (
              <>
                {' '}
                Other helplines come from the operator’s own page where a source is linked, from{' '}
                <a
                  href="https://childhelplineinternational.org/helplines/"
                  target="_blank"
                  rel="noreferrer"
                >
                  Child Helpline International
                </a>
                , or from two matching public lists.
              </>
            )}{' '}
            Checked on {checkedOn}. Numbers and opening hours change, so check locally before you
            rely on one.
          </p>
        </footer>
      </div>
    </article>
  );
};

const ImportantNumbers = ({
  matches,
  query,
  country,
  localCode,
  onOpen,
  onClearSearch,
  onBack,
  onCopy,
  onSave,
  onSaveHelpline,
}) => {
  const listRef = useRef(null);

  const hasScrolled = useRef(false);

  // Start with the open country mid-list, then only move the list when needed.
  useEffect(() => {
    listRef.current
      .querySelector('.row-open')
      ?.scrollIntoView({ block: hasScrolled.current ? 'nearest' : 'center' });
    hasScrolled.current = true;
  }, [country]);

  const handleKeyDown = (event) => {
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
    const rows = Array.from(listRef.current.querySelectorAll('.row-main'));
    const next = rows[rows.indexOf(event.target) + (event.key === 'ArrowDown' ? 1 : -1)];
    if (!next) return;
    event.preventDefault();
    next.focus();
  };

  return (
    <main className="workspace">
      <aside className="sidebar sidebar-plain" aria-label="Countries">
        <div className="list-pane">
          <h2 className="list-title">Countries</h2>
          <div className="list-scroll" ref={listRef} onKeyDown={handleKeyDown}>
            <ul className="rows">
              {matches.map((item) => (
                <li
                  key={item.code}
                  className={`row${item.code === country?.code ? ' row-open' : ''}`}
                >
                  <button
                    type="button"
                    className="row-main country-row"
                    onClick={() => onOpen(item.code)}
                    aria-current={item.code === country?.code ? 'true' : undefined}
                  >
                    <span className="row-name">{item.name}</span>
                    <span className="country-number">{numberSummary(item)}</span>
                  </button>
                </li>
              ))}
            </ul>
            {matches.length === 0 && (
              <div className="list-empty">
                <p>No country matches “{query.trim()}”.</p>
                <Button onClick={onClearSearch}>Clear search</Button>
              </div>
            )}
            <p className="list-note">
              Not listed because the sources disagree: {unconfirmed.join(', ')}.
            </p>
          </div>
        </div>
      </aside>
      <section className="sheet" id="contact" tabIndex={-1} aria-label="Important numbers">
        {country ? (
          <Country
            country={country}
            isLocal={country.code === localCode}
            onBack={onBack}
            onCopy={onCopy}
            onSave={onSave}
            onSaveHelpline={onSaveHelpline}
          />
        ) : (
          <p className="sheet-empty">Choose a country to see its important numbers.</p>
        )}
      </section>
    </main>
  );
};

export default ImportantNumbers;

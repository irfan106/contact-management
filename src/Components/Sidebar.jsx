import React, { memo, useEffect, useRef, useState } from 'react';
import IconButton from '@mui/material/IconButton';
import Tooltip from '@mui/material/Tooltip';
import StarIcon from '@mui/icons-material/StarRounded';
import StarOutlineIcon from '@mui/icons-material/StarOutlineRounded';
import CopyIcon from '@mui/icons-material/ContentCopyRounded';
import DownloadIcon from '@mui/icons-material/FileDownloadOutlined';
import LabelIcon from '@mui/icons-material/LabelOutlined';
import DeleteIcon from '@mui/icons-material/DeleteOutlineRounded';
import Avatar from './Avatar';
import { birthdayCountdown, nameOf, primaryEmail, primaryPhone } from '../lib/contacts';

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');

const ContactRow = memo(
  ({ contact, isOpen, isSelected, isFavourite, showBirthday, onOpen, onToggleSelect, onToggleFavourite }) => {
    const name = nameOf(contact);
    const countdown = showBirthday && birthdayCountdown(contact);
    return (
      <li
        className={`row${isOpen ? ' row-open' : ''}${isSelected ? ' row-selected' : ''}`}
      >
        {/* Sits over the avatar; shown on hover, on focus and while selecting. */}
        <label className="row-check">
          <input
            type="checkbox"
            checked={isSelected}
            onChange={() => onToggleSelect(contact._id)}
            aria-label={`Select ${name}`}
          />
        </label>
        <button
          type="button"
          className="row-main"
          onClick={() => onOpen(contact._id)}
          aria-current={isOpen ? 'true' : undefined}
        >
          <Avatar contact={contact} />
          <span className="row-text">
            <span className="row-name">{name}</span>
            <span className="row-sub">
              {countdown
                ? `Birthday ${countdown}`
                : primaryEmail(contact) || primaryPhone(contact) || 'No email or phone'}
            </span>
          </span>
        </button>
        <button
          type="button"
          className={`star${isFavourite ? ' star-on' : ''}`}
          onClick={() => onToggleFavourite(contact._id)}
          aria-pressed={isFavourite}
          aria-label={`Favourite ${name}`}
        >
          {isFavourite ? <StarIcon fontSize="small" /> : <StarOutlineIcon fontSize="small" />}
        </button>
      </li>
    );
  }
);

const Sidebar = ({
  filters,
  filter,
  onFilterChange,
  sort,
  onSortChange,
  labels,
  label,
  onLabelChange,
  groups,
  visibleCount,
  openId,
  selectedIds,
  allVisibleSelected,
  favourites,
  emptyMessage,
  onOpen,
  onToggleSelect,
  onToggleSelectAll,
  onToggleFavourite,
  onClearSelection,
  onCopySelected,
  onFavouriteSelected,
  onLabelSelected,
  onExportSelected,
  onDeleteSelected,
}) => {
  const listRef = useRef(null);
  const jumpedTo = useRef(null);
  const [activeLetter, setActiveLetter] = useState(null);
  const [selectMode, setSelectMode] = useState(false);
  const isSelecting = selectMode || selectedIds.size > 0;

  // Keep the open contact in sight when it changes from outside the list.
  useEffect(() => {
    listRef.current?.querySelector('.row-open')?.scrollIntoView({ block: 'nearest' });
  }, [openId]);

  const stopSelecting = () => {
    setSelectMode(false);
    onClearSelection();
  };

  const bulkActions = [
    { label: 'Copy email addresses', Icon: CopyIcon, onClick: onCopySelected },
    { label: 'Add to favourites', Icon: StarOutlineIcon, onClick: onFavouriteSelected },
    { label: 'Add a label', Icon: LabelIcon, onClick: onLabelSelected },
    { label: 'Export as CSV', Icon: DownloadIcon, onClick: onExportSelected },
    { label: 'Delete', Icon: DeleteIcon, onClick: onDeleteSelected },
  ];

  const isAlphabetical = sort === 'name-asc' || sort === 'name-desc';
  const letters = groups.map((group) => group.letter);
  const indexLetters = [...ALPHABET, ...(letters.includes('#') ? ['#'] : [])];
  if (sort === 'name-desc') indexLetters.reverse();

  const updateActiveLetter = () => {
    const list = listRef.current;
    // The last few letters can't always scroll to the top, so trust the click
    // for as long as the list stays where that click left it.
    if (jumpedTo.current?.top === list.scrollTop) {
      setActiveLetter(jumpedTo.current.letter);
      return;
    }
    jumpedTo.current = null;
    let current = null;
    list.querySelectorAll('[data-letter]').forEach((section) => {
      if (current === null || section.offsetTop <= list.scrollTop + 1) {
        current = section.dataset.letter;
      }
    });
    setActiveLetter(current);
  };

  const jumpTo = (letter) => {
    const list = listRef.current;
    const section = list.querySelector(`[data-letter="${letter}"]`);
    list.scrollTop = section.offsetTop;
    jumpedTo.current = { letter, top: list.scrollTop };
    setActiveLetter(letter);
  };

  const letterKey = letters.join('');
  useEffect(() => {
    jumpedTo.current = null;
    updateActiveLetter();
  }, [letterKey]);

  const handleListKeyDown = (event) => {
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
    const rows = Array.from(listRef.current.querySelectorAll('.row-main'));
    const current = rows.indexOf(event.target);
    if (current === -1) return;
    event.preventDefault();
    const next = rows[current + (event.key === 'ArrowDown' ? 1 : -1)];
    if (next) next.focus();
  };

  return (
    <aside className="sidebar" aria-label="Contact list">
      <div className={`list-pane${isSelecting ? ' selecting' : ''}`}>
        <div
          className="filters"
          role="group"
          aria-label="Filter contacts"
        >
          {filters.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`filter${filter === item.id ? ' filter-on' : ''}`}
              aria-pressed={filter === item.id}
              onClick={() => onFilterChange(item.id)}
            >
              {item.label} <span className="filter-count">{item.count.toLocaleString()}</span>
            </button>
          ))}
        </div>

        <div className="list-tools">
          <span className="visually-hidden" role="status">
            {visibleCount.toLocaleString()} shown
          </span>
          {isSelecting ? (
            <>
              <label className="select-all">
                <input
                  type="checkbox"
                  checked={allVisibleSelected}
                  disabled={visibleCount === 0}
                  onChange={onToggleSelectAll}
                  aria-label="Select all"
                />
                {selectedIds.size > 0 ? `${selectedIds.size.toLocaleString()} selected` : 'Select all'}
              </label>
              {selectedIds.size > 0 && (
                <div className="bulk" role="group" aria-label="Selected contacts">
                  {bulkActions.map(({ label, Icon, onClick }) => (
                    <Tooltip title={label} key={label}>
                      <IconButton size="small" onClick={onClick} aria-label={label}>
                        <Icon fontSize="small" />
                      </IconButton>
                    </Tooltip>
                  ))}
                </div>
              )}
              <button type="button" className="text-button" onClick={stopSelecting}>
                Done
              </button>
            </>
          ) : (
            <>
              <select
                className="sort"
                value={sort}
                onChange={(event) => onSortChange(event.target.value)}
                aria-label="Sort contacts"
              >
                <option value="name-asc">Name, A to Z</option>
                <option value="name-desc">Name, Z to A</option>
                <option value="recent">Recently edited</option>
                <option value="birthday">Next birthday</option>
              </select>
              {labels.length > 0 && (
                <select
                  className={`sort${label ? ' sort-on' : ''}`}
                  value={label}
                  onChange={(event) => onLabelChange(event.target.value)}
                  aria-label="Filter by label"
                >
                  <option value="">All labels</option>
                  {labels.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
              )}
              <button
                type="button"
                className="text-button"
                onClick={() => setSelectMode(true)}
                disabled={visibleCount === 0}
              >
                Select
              </button>
            </>
          )}
        </div>

        {/* A new key per filter and sort puts the list back at the top. */}
        <div
          className="list-scroll"
          key={`${filter}-${sort}-${label}`}
          ref={listRef}
          onScroll={updateActiveLetter}
          onKeyDown={handleListKeyDown}
        >
          {groups.map((group) => (
            <section
              key={group.letter}
              data-letter={group.letter}
            >
              {isAlphabetical && <h2 className="group-letter">{group.letter}</h2>}
              <ul className="rows">
                {group.contacts.map((contact) => (
                  <ContactRow
                    key={contact._id}
                    contact={contact}
                    isOpen={contact._id === openId}
                    isSelected={selectedIds.has(contact._id)}
                    isFavourite={favourites.has(contact._id)}
                    showBirthday={sort === 'birthday'}
                    onOpen={onOpen}
                    onToggleSelect={onToggleSelect}
                    onToggleFavourite={onToggleFavourite}
                  />
                ))}
              </ul>
            </section>
          ))}
          {visibleCount === 0 && <div className="list-empty">{emptyMessage}</div>}
        </div>

      </div>

      <nav className="letter-index" aria-label="Jump to letter">
        {isAlphabetical &&
          indexLetters.map((letter) => (
            <button
              key={letter}
              type="button"
              className={`letter${letter === activeLetter ? ' letter-on' : ''}`}
              disabled={!letters.includes(letter)}
              onClick={() => jumpTo(letter)}
              aria-current={letter === activeLetter ? 'true' : undefined}
            >
              <span>{letter}</span>
            </button>
          ))}
      </nav>
    </aside>
  );
};

export default Sidebar;

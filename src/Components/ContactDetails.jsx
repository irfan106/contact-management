import React, { useState } from 'react';
import Button from '@mui/material/Button';
import IconButton from '@mui/material/IconButton';
import Tooltip from '@mui/material/Tooltip';
import CloseIcon from '@mui/icons-material/CloseRounded';
import PreviousIcon from '@mui/icons-material/ChevronLeftRounded';
import NextIcon from '@mui/icons-material/ChevronRightRounded';
import CallIcon from '@mui/icons-material/CallOutlined';
import DeleteIcon from '@mui/icons-material/DeleteOutlineRounded';
import EditIcon from '@mui/icons-material/EditOutlined';
import MailIcon from '@mui/icons-material/MailOutlineRounded';
import QrIcon from '@mui/icons-material/QrCode2Rounded';
import CopyIcon from '@mui/icons-material/ContentCopyRounded';
import StarIcon from '@mui/icons-material/StarRounded';
import StarOutlineIcon from '@mui/icons-material/StarOutlineRounded';
import Avatar from './Avatar';
import LabelInput from './LabelInput';
import {
  EMAIL_FIELDS,
  PHONE_FIELDS,
  birthdayCountdown,
  birthdayText,
  fullNameOf,
  labelsOf,
  mailHref,
  nameOf,
  primaryEmail,
  primaryPhone,
} from '../lib/contacts';

const telHref = (phone) => `tel:${phone.replace(/[^\d+]/g, '')}`;

const Detail = ({ label, children }) => (
  <div className="detail">
    <dt>{label}</dt>
    <dd>{children}</dd>
  </div>
);

const LinkedValue = ({ value, href, onCopy }) => (
  <>
    <a href={href}>{value}</a>
    <Tooltip title="Copy">
      <IconButton
        className="copy"
        size="small"
        onClick={() => onCopy(value)}
        aria-label={`Copy ${value}`}
      >
        <CopyIcon sx={{ fontSize: 16 }} />
      </IconButton>
    </Tooltip>
  </>
);

// Saves when focus leaves the field.
const Notes = ({ contact, onSave }) => {
  const saved = contact['Notes'] || '';
  const [text, setText] = useState(saved);
  // Grow with the note, counting wrapped lines at roughly 60 characters each.
  const rows = text.split('\n').reduce((sum, line) => sum + Math.max(1, Math.ceil(line.length / 60)), 0);
  return (
    <textarea
      className="notes"
      rows={rows}
      value={text}
      placeholder="Add a note"
      aria-label="Notes"
      onChange={(event) => setText(event.target.value)}
      onBlur={() => text.trim() !== saved && onSave(text.trim())}
    />
  );
};

const ContactDetails = ({
  contact,
  isFavourite,
  position,
  total,
  turn,
  onTurn,
  onBack,
  onEdit,
  onDelete,
  onCopy,
  onShare,
  knownLabels,
  onAddLabel,
  onRemoveLabel,
  onShowLabel,
  onSaveNotes,
  onToggleFavourite,
}) => {
  const name = nameOf(contact);
  const email = primaryEmail(contact);
  const phone = primaryPhone(contact);
  const fullName = fullNameOf(contact);
  const role = [contact['Job Title'], contact['Organization']].filter(Boolean).join(', ');

  return (
    <article className="details">
      <div className="pager">
        <button type="button" className="text-button back" onClick={onBack}>
          <PreviousIcon fontSize="small" />
          All contacts
        </button>
        {position >= 0 && (
          <span className="pager-position">
            {(position + 1).toLocaleString()} of {total.toLocaleString()}
          </span>
        )}
        <IconButton
          size="small"
          onClick={() => onTurn(-1)}
          disabled={position <= 0}
          aria-label="Previous contact"
          title="Previous contact (left arrow)"
        >
          <PreviousIcon />
        </IconButton>
        <IconButton
          size="small"
          onClick={() => onTurn(1)}
          disabled={position >= total - 1}
          aria-label="Next contact"
          title="Next contact (right arrow)"
        >
          <NextIcon />
        </IconButton>
      </div>

      {/* A new key per contact replays the page turn. */}
      <div key={contact._id} className={`turn-${turn}`}>
        <header className="details-header">
          <Avatar contact={contact} large />
          <div className="details-title">
            <h2>{name}</h2>
            {role && <p>{role}</p>}
          </div>
          <button
            type="button"
            className={`star${isFavourite ? ' star-on' : ''}`}
            onClick={() => onToggleFavourite(contact._id)}
            aria-pressed={isFavourite}
            aria-label={`Favourite ${name}`}
            title={isFavourite ? 'Remove from favourites' : 'Add to favourites'}
          >
            {isFavourite ? <StarIcon /> : <StarOutlineIcon />}
          </button>
        </header>

        <div className="details-actions">
          {email && (
            <Button variant="contained" startIcon={<MailIcon />} href={mailHref(email)}>
              Email
            </Button>
          )}
          {phone && (
            <Button
              variant={email ? 'outlined' : 'contained'}
              startIcon={<CallIcon />}
              href={telHref(phone)}
            >
              Call
            </Button>
          )}
          <Button variant="outlined" startIcon={<EditIcon />} onClick={onEdit}>
            Edit
          </Button>
          <Button variant="outlined" startIcon={<QrIcon />} onClick={onShare}>
            Share
          </Button>
        </div>

        <dl className="detail-list">
          {EMAIL_FIELDS.filter((field) => contact[field.key]).map((field) => (
            <Detail key={field.key} label={field.label}>
              <LinkedValue
                value={contact[field.key]}
                href={mailHref(contact[field.key])}
                onCopy={onCopy}
              />
            </Detail>
          ))}
          {!email && (
            <Detail label="Email">
              <button type="button" className="link-button" onClick={onEdit}>
                Add an email address
              </button>
            </Detail>
          )}
          {PHONE_FIELDS.filter((field) => contact[field.key]).map((field) => (
            <Detail key={field.key} label={field.label}>
              <LinkedValue
                value={contact[field.key]}
                href={telHref(contact[field.key])}
                onCopy={onCopy}
              />
            </Detail>
          ))}
          {!phone && (
            <Detail label="Phone">
              <button type="button" className="link-button" onClick={onEdit}>
                Add a phone number
              </button>
            </Detail>
          )}
          {fullName && fullName !== name && <Detail label="Full name">{fullName}</Detail>}
          {contact['Birthday'] && (
            <Detail label="Birthday">
              {birthdayText(contact)}
              <span className="countdown">{birthdayCountdown(contact)}</span>
            </Detail>
          )}
          <Detail label="Labels">
            <div className="labels">
              {labelsOf(contact).map((label) => (
                <span className="label" key={label}>
                  <button
                    type="button"
                    onClick={() => onShowLabel(label)}
                    title={`Show everyone labelled ${label}`}
                  >
                    {label}
                  </button>
                  <button
                    type="button"
                    className="label-remove"
                    onClick={() => onRemoveLabel(label)}
                    aria-label={`Remove label ${label}`}
                  >
                    <CloseIcon sx={{ fontSize: 14 }} />
                  </button>
                </span>
              ))}
              <LabelInput knownLabels={knownLabels} onAdd={onAddLabel} />
            </div>
          </Detail>
          <Detail label="Notes">
            <Notes key={contact._updatedAt} contact={contact} onSave={onSaveNotes} />
          </Detail>
        </dl>

        <footer className="details-footer">
          <Button
            className="delete-button"
            variant="outlined"
            color="error"
            startIcon={<DeleteIcon />}
            onClick={onDelete}
          >
            Delete contact
          </Button>
          {contact._updatedAt && (
            <span className="edited-on">
              Edited{' '}
              {new Date(contact._updatedAt).toLocaleDateString(undefined, { dateStyle: 'medium' })}
            </span>
          )}
        </footer>
      </div>
    </article>
  );
};

export default ContactDetails;

import React, { useState } from 'react';
import Dialog from '@mui/material/Dialog';
import DialogTitle from '@mui/material/DialogTitle';
import DialogContent from '@mui/material/DialogContent';
import DialogActions from '@mui/material/DialogActions';
import Button from '@mui/material/Button';
import TextField from '@mui/material/TextField';
import { EMAIL_FIELDS, PHONE_FIELDS } from '../lib/contacts';

const FIELDS = [
  { key: 'Display Name', label: 'Display name', wide: true, required: true },
  { key: 'First Name', label: 'First name' },
  { key: 'Last Name', label: 'Last name' },
  { key: 'Job Title', label: 'Job title' },
  { key: 'Organization', label: 'Organisation' },
  ...EMAIL_FIELDS.map((field, index) => ({ ...field, type: 'email', wide: index === 0 })),
  ...PHONE_FIELDS.map((field) => ({ ...field, type: 'tel' })),
  { key: 'Birthday', label: 'Birthday', type: 'date' },
  { key: 'Notes', label: 'Notes', wide: true, multiline: true },
];

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const validate = (values) => {
  const errors = {};
  if (!values['Display Name']) errors['Display Name'] = 'Enter a name';
  EMAIL_FIELDS.forEach(({ key }) => {
    if (values[key] && !EMAIL_PATTERN.test(values[key])) {
      errors[key] = 'Enter a full address, like name@example.com';
    }
  });
  return errors;
};

// Mounted fresh each time it opens, so its state always starts from `contact`.
const ContactDialog = ({ contact, onClose, onSave }) => {
  const isNew = !contact._id;
  const [values, setValues] = useState(() =>
    Object.fromEntries(FIELDS.map(({ key }) => [key, contact[key] || '']))
  );
  const [errors, setErrors] = useState({});

  const handleChange = (key, value) => {
    setValues((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => ({ ...prev, [key]: undefined }));
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    const trimmed = Object.fromEntries(
      Object.entries(values).map(([key, value]) => [key, value.trim()])
    );
    const nextErrors = validate(trimmed);
    const firstInvalid = FIELDS.find(({ key }) => nextErrors[key]);
    if (firstInvalid) {
      setErrors(nextErrors);
      event.currentTarget.elements[firstInvalid.key].focus();
      return;
    }
    onSave({ ...contact, ...trimmed });
  };

  return (
    <Dialog open onClose={onClose} maxWidth="sm" fullWidth aria-labelledby="contact-dialog-title">
      <form className="dialog-form" onSubmit={handleSubmit} noValidate>
        <DialogTitle id="contact-dialog-title" sx={{ fontWeight: 700 }}>
          {isNew ? 'Add contact' : 'Edit contact'}
        </DialogTitle>
        <DialogContent>
          <div className="dialog-grid">
            {FIELDS.map((field) => (
              <TextField
                key={field.key}
                id={`field-${field.key.replace(/\W+/g, '-')}`}
                name={field.key}
                label={field.label}
                type={field.type || 'text'}
                size="small"
                autoComplete="off"
                autoFocus={field.key === 'Display Name'}
                required={field.required}
                InputLabelProps={field.type === 'date' ? { shrink: true } : undefined}
                multiline={field.multiline}
                minRows={field.multiline ? 3 : undefined}
                className={field.wide ? 'dialog-wide' : undefined}
                value={values[field.key]}
                onChange={(event) => handleChange(field.key, event.target.value)}
                error={Boolean(errors[field.key])}
                helperText={errors[field.key]}
              />
            ))}
          </div>
        </DialogContent>
        <DialogActions sx={{ padding: '12px 24px 20px' }}>
          <Button onClick={onClose}>Cancel</Button>
          <Button type="submit" variant="contained">
            {isNew ? 'Add contact' : 'Save changes'}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
};

export default ContactDialog;

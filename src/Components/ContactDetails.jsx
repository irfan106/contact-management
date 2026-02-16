import React, { useState, useEffect } from 'react';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Typography from '@mui/material/Typography';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import EditContactDialog from './EditContactDialog';
import '.././App.css';

const ContactDetails = ({
  selectedContact,
  selectedContacts,
  focusedContactId,
  onFocusContact,
  onContactUpdate,
  avatarUrl,
}) => {
  const [editedContact, setEditedContact] = useState(selectedContact);
  const [isDialogOpen, setIsDialogOpen] = useState(false);

  useEffect(() => {
    setEditedContact(selectedContact);
  }, [selectedContact]);

  const toggleDialog = () => {
    setIsDialogOpen(!isDialogOpen);
  };

  const handleSave = (updatedContact) => {
    setEditedContact(updatedContact);
    onContactUpdate(updatedContact);
    toggleDialog();
  };

  const fullName = `${editedContact['First Name'] || ''} ${editedContact['Last Name'] || ''}`.trim();
  const detailRows = [
    { label: 'Full name', value: fullName || '-' },
    { label: 'Email address', value: editedContact['E-mail Address'] || '-' },
    { label: 'Home phone', value: editedContact['Home Phone'] || '-' },
    { label: 'Email 2 address', value: editedContact['E-mail 2 Address'] || '-' },
    { label: 'Notes', value: editedContact['Notes'] || '-' },
  ];

  return (
    <Card variant="outlined" className="card">
      <CardContent>
        {selectedContact ? (
          <div className="details-shell">
            {selectedContacts.length > 1 && (
              <div className="selection-summary">
                <Typography variant="body2" className="selection-label">
                  {selectedContacts.length} contacts selected
                </Typography>
                <div className="selection-chips">
                  {selectedContacts.map((contact, index) => (
                    <Chip
                      key={contact._id || `${contact['E-mail Address'] || contact['Display Name']}-${index}`}
                      label={contact['Display Name']}
                      onClick={() => onFocusContact(contact._id)}
                      className={`selection-chip ${contact._id === focusedContactId ? 'selection-chip-active' : ''}`}
                      size="small"
                    />
                  ))}
                </div>
              </div>
            )}
            <div className="header">
              <div>
                <Typography variant="h4" className="display-name">{editedContact['Display Name']}</Typography>
                <Typography variant="body2" className="subline">Primary contact profile</Typography>
              </div>
              <img
                src={avatarUrl}
                alt={`${editedContact['Display Name']}'s Avatar`}
                className="avatar-contact-detail"
              />
            </div>
            <div className="edit-container">
              <Button variant="outlined" color="inherit" onClick={toggleDialog} className="edit-button">
                Edit
              </Button>
            </div>
            <div className="details-grid">
              {detailRows.map((item) => (
                <div className="detail-row" key={item.label}>
                  <Typography variant="overline" className="detail-label">{item.label}</Typography>
                  <Typography variant="body1" className="detail-value">{item.value}</Typography>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <Typography variant="h5">Select a contact to view details.</Typography>
        )}
      </CardContent>

      <EditContactDialog
        open={isDialogOpen}
        handleClose={toggleDialog}
        contact={editedContact}
        handleSave={handleSave}
      />
    </Card>
  );
};

export default ContactDetails;

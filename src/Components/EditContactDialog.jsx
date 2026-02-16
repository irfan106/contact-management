import React, { useState, useEffect } from 'react';
import Dialog from '@mui/material/Dialog';
import DialogTitle from '@mui/material/DialogTitle';
import DialogContent from '@mui/material/DialogContent';
import DialogActions from '@mui/material/DialogActions';
import Button from '@mui/material/Button';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import '.././App.css';

const EditContactDialog = ({ open, handleClose, contact, handleSave }) => {
  const [editedContact, setEditedContact] = useState(contact);

  useEffect(() => {
    setEditedContact(contact);
  }, [contact]);

  const handleFieldChange = (e, field) => {
    setEditedContact({ ...editedContact, [field]: e.target.value });
  };

  const handleSaveChanges = () => {
    handleSave(editedContact);
    handleClose();
  };

  return (
    <Dialog
      open={open}
      onClose={handleClose}
      maxWidth="sm"
      fullWidth
      scroll="body"
      PaperProps={{ className: 'edit-dialog-paper' }}
    >
      <DialogTitle className="dialog-title">Edit Contact</DialogTitle>
      <DialogContent className="dialog-content">
        <form className="dialog-form">
          <div className="dialog-field-group">
            <Typography className="dialog-field-label">Display Name</Typography>
            <TextField
              fullWidth
              variant="outlined"
              value={editedContact['Display Name']}
              onChange={(e) => handleFieldChange(e, 'Display Name')}
              className="dialog-field"
              InputProps={{ style: { color: 'white' } }}
            />
          </div>
          <div className="dialog-field-group">
            <Typography className="dialog-field-label">E-mail Address</Typography>
            <TextField
              fullWidth
              variant="outlined"
              value={editedContact['E-mail Address']}
              onChange={(e) => handleFieldChange(e, 'E-mail Address')}
              className="dialog-field"
              InputProps={{ style: { color: 'white' } }}
            />
          </div>
          <div className="dialog-field-group">
            <Typography className="dialog-field-label">Home Phone</Typography>
            <TextField
              fullWidth
              variant="outlined"
              value={editedContact['Home Phone']}
              onChange={(e) => handleFieldChange(e, 'Home Phone')}
              className="dialog-field"
              InputProps={{ style: { color: 'white' } }}
            />
          </div>
          <div className="dialog-field-group">
            <Typography className="dialog-field-label">Notes</Typography>
            <TextField
              fullWidth
              multiline
              minRows={2}
              variant="outlined"
              value={editedContact['Notes']}
              onChange={(e) => handleFieldChange(e, 'Notes')}
              className="dialog-field"
              InputProps={{ style: { color: 'white' } }}
            />
          </div>
        </form>
      </DialogContent>
      <DialogActions className="dialog-actions">
        <Button onClick={handleClose} className="dialog-btn dialog-btn-cancel">
          Cancel
        </Button>
        <Button onClick={handleSaveChanges} className="dialog-btn dialog-btn-save">
          Save
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default EditContactDialog;

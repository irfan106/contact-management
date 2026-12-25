import React from 'react';
import { QRCodeSVG } from 'qrcode.react';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogTitle from '@mui/material/DialogTitle';
import { nameOf, toQrCard } from '../lib/contacts';

const ShareDialog = ({ contact, onClose, onCopyDetails, onSaveCard }) => (
  <Dialog open onClose={onClose} aria-labelledby="share-title">
    <DialogTitle id="share-title">Share {nameOf(contact)}</DialogTitle>
    <div className="share">
      <QRCodeSVG
        value={toQrCard(contact)}
        size={212}
        level="M"
        marginSize={4}
        fgColor="#14171f"
        title={`QR code for ${nameOf(contact)}`}
      />
      <p>Point a phone camera at the code to save this contact.</p>
      <div className="share-actions">
        <Button variant="outlined" onClick={onCopyDetails}>
          Copy details
        </Button>
        <Button variant="outlined" onClick={onSaveCard}>
          Download card
        </Button>
        <Button onClick={onClose}>Close</Button>
      </div>
    </div>
  </Dialog>
);

export default ShareDialog;

import React, { useState, useEffect } from 'react';
import contactsData from '.././contacts_file.json';
import Typography from '@mui/material/Typography';
import ContactDetails from './ContactDetails';
import Sidebar from './Sidebar';
import gravatar from 'gravatar';
import '.././App.css';


const Home = () => {
    const [contacts, setContacts] = useState([]);
    const [selectedContactIds, setSelectedContactIds] = useState([]);
    const [focusedContactId, setFocusedContactId] = useState(null);
    const [searchQuery, setSearchQuery] = useState('');
    
    const getGravatarUrl = (email) => {
        const options = {
            size: 40,
            default: 'identicon',
        };
        return gravatar.url(email, options);
    };
    useEffect(() => {
        const normalizedContacts = contactsData.map((contact, index) => ({
            ...contact,
            _id: `${contact['E-mail Address'] || 'contact'}-${index}`,
        }));
        setContacts(normalizedContacts);
    }, []);

    const handleContactClick = (contactId) => {
        setSelectedContactIds((prevSelectedIds) => {
            const isAlreadySelected = prevSelectedIds.includes(contactId);
            const updatedSelection = isAlreadySelected
                ? prevSelectedIds.filter((id) => id !== contactId)
                : [...prevSelectedIds, contactId];

            if (updatedSelection.length === 0) {
                setFocusedContactId(null);
            } else if (!isAlreadySelected) {
                setFocusedContactId(contactId);
            } else if (focusedContactId === contactId) {
                setFocusedContactId(updatedSelection[updatedSelection.length - 1]);
            }

            return updatedSelection;
        });
    };

    const handleFocusContact = (contactId) => {
        if (selectedContactIds.includes(contactId)) {
            setFocusedContactId(contactId);
        }
    };

    const handleContactUpdate = (updatedContact) => {
        setContacts((prevContacts) =>
            prevContacts.map((contact) =>
                contact._id === updatedContact._id ? updatedContact : contact
            )
        );
    };

    const handleSearchChange = (e) => {
        setSearchQuery(e.target.value);
    };

    const filteredContacts = contacts.filter((contact) => {
        const displayName = contact['Display Name'] || '';
        const homePhone = contact['Home Phone'] || '';
        const email = contact['E-mail Address'] || '';
        const query = searchQuery.toLowerCase();
        return displayName.toLowerCase().includes(query) || homePhone.toLowerCase().includes(query) || email.toLowerCase().includes(query);
    });

    const selectedContacts = selectedContactIds
        .map((id) => contacts.find((contact) => contact._id === id))
        .filter(Boolean);

    const focusedContact =
        contacts.find((contact) => contact._id === focusedContactId) ||
        selectedContacts[selectedContacts.length - 1] ||
        null;

    return (
        <div className="home-container">
            <aside className="sidebar">
                <Sidebar
                    searchQuery={searchQuery}
                    handleSearchChange={handleSearchChange}
                    filteredContacts={filteredContacts}
                    handleContactClick={handleContactClick}
                    handleFocusContact={handleFocusContact}
                    selectedContacts={selectedContacts}
                    focusedContactId={focusedContact ? focusedContact._id : null}
                />
            </aside>
            <section className="contact-details">
                <Typography variant="h4" className="panel-title" component="h2">
                    {selectedContacts.length > 1 ? 'Contact profiles' : 'Contact profile'}
                </Typography>
                {focusedContact ? (
                    <ContactDetails
                        selectedContact={focusedContact}
                        selectedContacts={selectedContacts}
                        focusedContactId={focusedContact._id}
                        onFocusContact={handleFocusContact}
                        onContactUpdate={handleContactUpdate}
                        avatarUrl={getGravatarUrl(focusedContact['E-mail Address'])}
                    />
                ) : (
                    <div className="empty-state">
                        <Typography variant="h6">Select a contact to view details.</Typography>
                        <Typography variant="body1">Click any contact card to add/remove it from selection. Click a selected chip to focus it.</Typography>
                    </div>
                )}
            </section>
        </div>
    );
};

export default Home;

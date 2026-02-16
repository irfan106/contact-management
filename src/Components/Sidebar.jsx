import React from 'react';
import Typography from '@mui/material/Typography';
import TextField from '@mui/material/TextField';
import Checkbox from '@mui/material/Checkbox';
import gravatar from 'gravatar';

const Sidebar = ({
    searchQuery,
    handleSearchChange,
    filteredContacts,
    handleContactClick,
    handleFocusContact,
    selectedContacts,
    focusedContactId,
}) => {
    
    const getGravatarUrl = (email) => {
        const options = {
            size: 40, 
            default: 'identicon',
        };
        return gravatar.url(email, options);
    };

    return (
        <>
            <div className="sidebar-header">
                <Typography variant="h4" className="contacts-heading">
                    Contacts
                </Typography>
                <Typography variant="body2" className="contacts-count">
                    {filteredContacts.length} matches
                </Typography>
            </div>
            <TextField
                variant="outlined"
                label="Search contacts"
                value={searchQuery}
                onChange={handleSearchChange}
                className="search-field"
                InputProps={{ style: { color: 'white' } }}
            />
            <ul className="contact-list" id="style-2">
                {filteredContacts.map((contact, index) => {
                    const isSelected = selectedContacts.some((item) => item._id === contact._id);
                    const isFocused = focusedContactId === contact._id;

                    return (
                    <li
                        key={contact._id || index}
                        onClick={() => handleContactClick(contact._id)}
                        className={`${isSelected ? 'active' : ''} ${isFocused ? 'focused-row' : ''}`.trim()}
                    >
                        <div className="contact-info">
                            <Checkbox
                                checked={isSelected}
                                onClick={(e) => e.stopPropagation()}
                                onChange={() => handleContactClick(contact._id)}
                                className="contact-checkbox"
                                size="small"
                            />
                            <button
                                type="button"
                                className={`contact-name-btn ${focusedContactId === contact._id ? 'focused' : ''}`}
                                onClick={(event) => {
                                    event.stopPropagation();
                                    handleFocusContact(contact._id);
                                }}
                            >
                                {contact['Display Name']}
                            </button>
                            <div className="contact-avatar">
                                <img
                                    src={getGravatarUrl(contact['E-mail Address'])}
                                    alt={`${contact['Display Name']}'s Avatar`}
                                    className="avatar"
                                />
                            </div>
                        </div>
                    </li>
                )})}
            </ul>
        </>
    );
};

export default Sidebar;

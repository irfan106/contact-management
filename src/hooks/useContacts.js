import { useCallback, useEffect, useMemo, useState } from 'react';

const STORAGE_KEY = 'contact-management:changes';

// What is stored:
//   saved       contacts, by id
//   deleted     ids of removed contacts, kept until the next visit for undo
//   favourites  ids of starred contacts
const readChanges = () => {
  let stored = {};
  try {
    stored = JSON.parse(window.localStorage.getItem(STORAGE_KEY)) || {};
  } catch {
    // Unreadable or blocked storage: start empty.
  }
  return {
    saved: stored.saved || {},
    deleted: stored.deleted || [],
    favourites: stored.favourites || [],
  };
};

const dropDeleted = ({ saved, deleted, favourites }) => {
  const gone = new Set(deleted);
  return {
    saved: Object.fromEntries(Object.entries(saved).filter(([id]) => !gone.has(id))),
    deleted: [],
    favourites: favourites.filter((id) => saved[id] && !gone.has(id)),
  };
};

const useContacts = () => {
  const [changes, setChanges] = useState(() => dropDeleted(readChanges()));
  const [saveFailed, setSaveFailed] = useState(false);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(changes));
      setSaveFailed(false);
    } catch {
      setSaveFailed(true);
    }
  }, [changes]);

  // Keep other open tabs in step.
  useEffect(() => {
    const handleStorage = (event) => {
      if (event.key === STORAGE_KEY) setChanges(readChanges());
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  const contacts = useMemo(() => {
    const gone = new Set(changes.deleted);
    return Object.values(changes.saved).filter((contact) => !gone.has(contact._id));
  }, [changes.saved, changes.deleted]);

  const favourites = useMemo(() => new Set(changes.favourites), [changes.favourites]);

  const saveContact = useCallback((contact) => {
    const saved = {
      ...contact,
      _id: contact._id || `added-${Date.now()}`,
      _updatedAt: Date.now(),
    };
    setChanges((prev) => ({ ...prev, saved: { ...prev.saved, [saved._id]: saved } }));
    return saved;
  }, []);

  // Saves several at once and returns their ids.
  const saveContacts = useCallback((items) => {
    const now = Date.now();
    const saved = Object.fromEntries(
      items.map((contact, index) => {
        const id = contact._id || `added-${now}-${index}`;
        return [id, { ...contact, _id: id, _updatedAt: now }];
      })
    );
    setChanges((prev) => ({ ...prev, saved: { ...prev.saved, ...saved } }));
    return Object.keys(saved);
  }, []);

  const deleteContacts = useCallback((ids) => {
    setChanges((prev) => ({ ...prev, deleted: [...new Set([...prev.deleted, ...ids])] }));
  }, []);

  const restoreContacts = useCallback((ids) => {
    setChanges((prev) => ({ ...prev, deleted: prev.deleted.filter((id) => !ids.includes(id)) }));
  }, []);

  const setFavourite = useCallback((ids, isFavourite) => {
    setChanges((prev) => {
      const others = prev.favourites.filter((id) => !ids.includes(id));
      return { ...prev, favourites: isFavourite ? [...others, ...ids] : others };
    });
  }, []);

  return {
    contacts,
    favourites,
    saveFailed,
    saveContact,
    saveContacts,
    deleteContacts,
    restoreContacts,
    setFavourite,
  };
};

export default useContacts;

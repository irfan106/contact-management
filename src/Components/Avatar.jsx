import React from 'react';
import { initialsOf } from '../lib/contacts';

const TINTS = 5;

const tintOf = (id) => {
  let hash = 0;
  for (const char of id) hash = (hash * 31 + char.charCodeAt(0)) % 9973;
  return hash % TINTS;
};

const Avatar = ({ contact, large = false }) => (
  <span
    className={`avatar avatar-tint-${tintOf(contact._id)}${large ? ' avatar-large' : ''}`}
    aria-hidden="true"
  >
    {initialsOf(contact)}
  </span>
);

export default Avatar;

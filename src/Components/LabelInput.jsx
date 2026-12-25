import React, { useState } from 'react';

const DEFAULT_LABELS = ['Family', 'Friends', 'Work', 'Clients'];

// A small text field that suggests labels already in use.
const LabelInput = ({ knownLabels, onAdd, autoFocus = false }) => {
  const [text, setText] = useState('');

  const commit = () => {
    if (text.trim()) onAdd(text);
    setText('');
  };

  return (
    <>
      <input
        className="label-input"
        list="known-labels"
        value={text}
        placeholder="Add a label"
        aria-label="Add a label"
        autoFocus={autoFocus}
        onChange={(event) => setText(event.target.value)}
        onBlur={commit}
        onKeyDown={(event) => {
          if (event.key !== 'Enter' && event.key !== ',') return;
          event.preventDefault();
          commit();
        }}
      />
      <datalist id="known-labels">
        {[...new Set([...knownLabels, ...DEFAULT_LABELS])].map((label) => (
          <option key={label} value={label} />
        ))}
      </datalist>
    </>
  );
};

export default LabelInput;

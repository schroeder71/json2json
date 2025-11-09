'use client';

import React from 'react';
import Modal from './Modal';

/**
 * Props for the ChainingModal component.
 * @property {boolean} isOpen - Whether the modal is open.
 * @property {() => void} onClose - Function to call when the modal should be closed.
 * @property {() => void} onConcat - Function to call when the "Concatenate" option is chosen.
 * @property {() => void} onArrayAdd - Function to call when the "Add to Array" option is chosen.
 */
type ChainingModalProps = {
  isOpen: boolean;
  onClose: () => void;
  onConcat: () => void;
  onArrayAdd: () => void;
};

/**
 * A modal dialog that prompts the user to choose a chaining strategy
 * when mapping to an already-mapped target field.
 * @param {ChainingModalProps} props - The component props.
 * @returns {JSX.Element | null} The rendered ChainingModal component.
 */
const ChainingModal = ({ isOpen, onClose, onConcat, onArrayAdd }: ChainingModalProps) => {
  if (!isOpen) {
    return null;
  }

  return (
    <Modal isOpen={isOpen} onClose={onClose}>
      <h2 className="text-lg font-semibold">Target Already Mapped</h2>
      <p className="mt-2">This target field already has a mapping. How would you like to proceed?</p>
      <div className="mt-4 flex justify-end space-x-2">
        <button
          onClick={onConcat}
          className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600"
        >
          Concatenate
        </button>
        <button
          onClick={onArrayAdd}
          className="px-4 py-2 bg-green-500 text-white rounded hover:bg-green-600"
        >
          Add to Array
        </button>
        <button
          onClick={onClose}
          className="px-4 py-2 bg-gray-300 text-black rounded hover:bg-gray-400"
        >
          Cancel
        </button>
      </div>
    </Modal>
  );
};

export default ChainingModal;

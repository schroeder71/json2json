'use client';

import React from 'react';

type TopBarProps = {
  onTest: () => void;
  onUpload: (event: React.ChangeEvent<HTMLInputElement>) => void;
  onDownload: () => void;
};

const TopBar: React.FC<TopBarProps> = ({ onTest, onUpload, onDownload }) => {
  const uploadInputRef = React.useRef<HTMLInputElement>(null);

  const handleUploadClick = () => {
    uploadInputRef.current?.click();
  };

  return (
    <div className="flex items-center justify-end p-2 bg-gray-100 border-b">
      <input
        type="file"
        ref={uploadInputRef}
        onChange={onUpload}
        className="hidden"
        accept=".json"
      />
      <button
        onClick={handleUploadClick}
        className="px-4 py-2 bg-gray-500 text-white rounded mr-2"
      >
        Upload Mapping
      </button>
      <button
        onClick={onDownload}
        className="px-4 py-2 bg-blue-500 text-white rounded mr-2"
      >
        Download Mapping
      </button>
      <button onClick={onTest} className="px-4 py-2 bg-green-500 text-white rounded">
        Test Transformation
      </button>
    </div>
  );
};

export default TopBar;

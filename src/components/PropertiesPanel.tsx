'use client';

import React, { useState } from 'react';
import { useStoreTree } from '@/store/useStoreTree';
import { get } from 'lodash';

/**
 * A panel that displays properties of the selected target node.
 * It is fixed to the bottom right of the screen and can be collapsed.
 * @returns {React.ReactElement | null} The rendered component.
 */
const PropertiesPanel = (): React.ReactElement | null => {
  const [isCollapsed, setIsCollapsed] = useState(false);
  const {
    selectedPath,
    targetSchemaJson,
    getSelectedTransformations,
    updateStaticValue,
  } = useStoreTree();

  // Derive state directly instead of using useEffect to avoid cascading renders
  const isTargetNode = !!(selectedPath && targetSchemaJson && get(targetSchemaJson, selectedPath) !== undefined);
  const currentTargetPath = isTargetNode ? selectedPath : null;
  const currentTransformations = currentTargetPath ? getSelectedTransformations() : [];


  if (!currentTargetPath) {
    return null;
  }

  const handleToggleCollapse = () => {
    setIsCollapsed(!isCollapsed);
  };

  const handleStaticValueChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (currentTargetPath) {
        const staticTransformation = currentTransformations.find(t => t.type === 'STATIC');
        if (staticTransformation) {
            updateStaticValue(currentTargetPath, e.target.value);
        }
    }
  };

  return (
    <div
      style={{
        position: 'fixed',
        bottom: '0',
        right: '20px',
        width: 'calc(50% - 40px)',
        zIndex: 1000,
      }}
      className="bg-white shadow-2xl rounded-lg border border-gray-300"
    >
      <div
        className="flex justify-between items-center p-3 bg-gray-100 rounded-t-lg cursor-pointer border-b border-gray-300"
        onClick={handleToggleCollapse}
      >
        <h3 className="font-bold text-lg text-gray-800">Properties</h3>
        <button className="text-gray-600 hover:text-gray-900 text-xl">
          {isCollapsed ? '▲' : '▼'}
        </button>
      </div>
      {!isCollapsed && (
        <div className="p-4 space-y-4 max-h-80 overflow-y-auto">
          <div>
            <label className="font-semibold text-gray-700 block mb-1">
              Target Field:
            </label>
            <p className="text-sm bg-gray-50 p-2 rounded border border-gray-200 break-words">
              {currentTargetPath.join(' → ')}
            </p>
          </div>

          {currentTransformations.length > 0 ? (
            <div className="space-y-3">
              {currentTransformations.map((t, index) => (
                <div key={index} className="p-3 bg-gray-50 rounded border border-gray-200">
                  <p className="font-semibold text-gray-600">
                    <span className="text-xs font-mono p-1 bg-gray-200 rounded">{t.type}</span>
                  </p>
                  {t.type === 'STATIC' && (
                    <div className="mt-2">
                      <label className="text-sm font-medium text-gray-600 block mb-1">
                        Static Value:
                      </label>
                      <input
                        type="text"
                        value={String(t.staticValue ?? '')}
                        onChange={handleStaticValueChange}
                        className="w-full p-2 border border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500"
                      />
                    </div>
                  )}
                  {t.type === 'DIRECT' && (
                     <p className="text-sm text-gray-800 mt-1 break-words">
                       Source: {t.sourcePath.join(' → ')}
                     </p>
                  )}
                   {(t.type === 'CONCAT' || t.type === 'ARRAY_ADD') && t.sourcePaths && (
                     <ul className="text-sm text-gray-800 mt-1 list-disc list-inside break-words">
                       {t.sourcePaths.map((p, i) => <li key={i}>{p.join(' → ')}</li>)}
                     </ul>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center text-gray-500 p-4">
              <p>No mapping applied to this field.</p>
              <p className="text-xs mt-1">Drag a source field to map.</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default PropertiesPanel;

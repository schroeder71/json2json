'use client';

import React from 'react';
import { useDraggable, useDroppable } from '@dnd-kit/core';
import { useStoreTree } from '@/store/useStoreTree';
import { type TreeItem } from '@/types';

/**
 * Props for the TreeView component.
 * @property {boolean} isSource - Determines if this tree is the source or target.
 * @property {TreeItem[]} data - The hierarchical data to render.
 */
type TreeViewProps = {
  isSource: boolean;
  data: TreeItem[];
};

/**
 * Renders a hierarchical tree view of a JSON object.
 * @param {TreeViewProps} props - The component props.
 * @returns {JSX.Element} The rendered TreeView component.
 */
const TreeView = ({ isSource, data }: TreeViewProps) => {
  const {
    sourceJson,
    targetSchemaJson,
    setSelectedPath,
    selectedPath,
    highlightedPath,
    setHighlightedPath,
    isPathMapped,
    multiSelectPaths,
    addMultiSelectPath,
    getMappingType,
    openNodes,
    toggleNodeOpen,
  } = useStoreTree();

  const json = isSource ? sourceJson : targetSchemaJson;

  const handleNodeClick = (
    path: string[],
    isSource: boolean,
    e: React.MouseEvent
  ) => {
    e.stopPropagation();
    if (isSource && (e.ctrlKey || e.metaKey)) {
      addMultiSelectPath(path);
    } else {
      setSelectedPath(path);
    }
    // We don't toggle open/close here anymore, 
    // it's handled directly in the TreeNode's click handler
  };

  const handleMouseLeave = () => {
    setHighlightedPath(null);
  };

  const renderTree = (nodes: TreeItem[] | undefined) => {
    if (!nodes) return null;

    return (
      <ul className="space-y-1">
        {nodes.map((node) => (
          <TreeNode
            key={node.id}
            node={node}
            isSource={isSource}
            onNodeClick={handleNodeClick}
            onMouseEnter={setHighlightedPath}
            onMouseLeave={handleMouseLeave}
            isSelected={JSON.stringify(node.path) === JSON.stringify(selectedPath)}
            isHighlighted={JSON.stringify(node.path) === JSON.stringify(highlightedPath)}
            isMapped={!isSource && isPathMapped(node.path)}
            mappingType={!isSource ? getMappingType(node.path) : null}
            isMultiSelected={isSource && multiSelectPaths.some(p => JSON.stringify(p) === JSON.stringify(node.path))}
            selectedPath={selectedPath}
            highlightedPath={highlightedPath}
            multiSelectPaths={multiSelectPaths}
            isPathMapped={isPathMapped}
            getMappingType={getMappingType}
            openNodes={openNodes}
            toggleNodeOpen={toggleNodeOpen}
          />
        ))}
      </ul>
    );
  };

  if (!json) {
    return <div>Loading...</div>;
  }

  return <div>{renderTree(data)}</div>;
};

type TreeNodeProps = {
  node: TreeItem;
  isSource: boolean;
  onNodeClick: (path: string[], isSource: boolean, e: React.MouseEvent) => void;
  onMouseEnter: (path: string[]) => void;
  onMouseLeave: () => void;
  isSelected: boolean;
  isHighlighted: boolean;
  isMapped: boolean;
  isMultiSelected: boolean;
  mappingType: 'DIRECT' | 'STATIC' | 'CONCAT' | 'ARRAY_ADD' | 'MULTI' | null;
  // Add the state values needed for recursive rendering
  selectedPath: string[] | null;
  highlightedPath: string[] | null;
  multiSelectPaths: string[][];
  isPathMapped: (path: string[]) => boolean;
  getMappingType: (path: string[]) => 'DIRECT' | 'STATIC' | 'CONCAT' | 'ARRAY_ADD' | 'MULTI' | null;
  openNodes: Set<string>;
  toggleNodeOpen: (nodeId: string) => void;
};

const TreeNode = ({
  node,
  isSource,
  onNodeClick,
  onMouseEnter,
  onMouseLeave,
  isSelected,
  isHighlighted,
  isMapped,
  isMultiSelected,
  mappingType,
  selectedPath,
  highlightedPath,
  multiSelectPaths,
  isPathMapped,
  getMappingType,
  openNodes,
  toggleNodeOpen,
}: TreeNodeProps) => {
  const isOpen = openNodes.has(node.id);

  const {
    attributes,
    listeners,
    setNodeRef: setDraggableRef,
    isDragging,
  } = useDraggable({
    id: node.id,
    disabled: !isSource,
  });

  const { setNodeRef: setDroppableRef, isOver } = useDroppable({
    id: node.id,
    disabled: isSource,
  });

  const setNodeRef = (element: HTMLElement | null) => {
    if (isSource) {
      setDraggableRef(element);
    } else {
      setDroppableRef(element);
    }
  };

  const handleClick = (e: React.MouseEvent) => {
    // Stop propagation to prevent parent nodes from handling the click
    e.stopPropagation();
    if (node.children && node.children.length > 0) {
      toggleNodeOpen(node.id);
    }
    onNodeClick(node.path, isSource, e);
  };

  const handleMouseEnter = (e: React.MouseEvent) => {
    e.stopPropagation();
    onMouseEnter(node.path);
  };

  const handleMouseLeave = (e: React.MouseEvent) => {
    e.stopPropagation();
    onMouseLeave();
  };

  const hasChildren = node.children && node.children.length > 0;

  const getMappingColor = () => {
    if (!isMapped) return '';
    switch (mappingType) {
      case 'DIRECT':
        return 'bg-green-200';
      case 'STATIC':
        return 'bg-blue-200';
      case 'MULTI':
        return 'bg-purple-300';
      default:
        return 'bg-gray-200'; // Should not happen if isMapped is true
    }
  };

  const nodeClasses = `
    cursor-pointer relative p-1 rounded
    ${isSelected ? 'bg-blue-300' : ''}
    ${isHighlighted ? 'bg-yellow-300' : ''}
    ${getMappingColor()}
    ${isMultiSelected ? 'bg-yellow-200' : ''}
    ${isOver ? 'ring-2 ring-blue-500' : ''}
    ${isDragging ? 'opacity-50' : ''}
  `;

  return (
    <li className="pl-4">
      <div
        ref={setNodeRef}
        {...(isSource ? listeners : {})}
        {...(isSource ? attributes : {})}
        onClick={handleClick}
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
        className={nodeClasses}
      >
        <span className="inline-block w-4">
            {hasChildren ? (isOpen ? '[-]' : '[+]') : ''}
        </span>
        <span className="font-semibold">{node.label}:</span>
        {!hasChildren && (
          <span className="font-normal ml-2 text-gray-700">
            {String(node.value)}
          </span>
        )}
      </div>
      {hasChildren && isOpen && (
        <ul className="space-y-1 pl-4 border-l border-gray-300">
          {node.children?.map((childNode) => (
            <TreeNode
              key={childNode.id}
              node={childNode}
              isSource={isSource}
              onNodeClick={onNodeClick}
              onMouseEnter={onMouseEnter}
              onMouseLeave={onMouseLeave}
              isSelected={JSON.stringify(childNode.path) === JSON.stringify(selectedPath)}
              isHighlighted={JSON.stringify(childNode.path) === JSON.stringify(highlightedPath)}
              isMapped={!isSource && isPathMapped(childNode.path)}
              mappingType={!isSource ? getMappingType(childNode.path) : null}
              isMultiSelected={isSource && multiSelectPaths.some(p => JSON.stringify(p) === JSON.stringify(childNode.path))}
              selectedPath={selectedPath}
              highlightedPath={highlightedPath}
              multiSelectPaths={multiSelectPaths}
              isPathMapped={isPathMapped}
              getMappingType={getMappingType}
              openNodes={openNodes}
              toggleNodeOpen={toggleNodeOpen}
            />
          ))}
        </ul>
      )}
    </li>
  );
};

export default TreeView;

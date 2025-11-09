import { create } from 'zustand';
import { get } from 'lodash';
import { type TreeItem } from '@/types';
import { jsonToTreeData } from '@/lib/jsonToTreeData';

export type JsonValue = string | number | boolean | null | JsonObject | JsonArray;
export type JsonObject = { [key: string]: JsonValue };
export type JsonArray = JsonValue[];

export type Transformation = {
  sourcePath: string[];
  sourcePaths?: string[][]; // For CONCAT
  targetPath: string[];
  type: 'DIRECT' | 'STATIC' | 'CONCAT' | 'ARRAY_ADD';
  staticValue?: string | number | boolean;
  concatDelimiter?: string;
};

type StoreState = {
  sourceJson: JsonObject | null;
  targetJson: JsonObject | null;
  targetSchemaJson: JsonObject | null;
  sourceTreeData: TreeItem[];
  targetTreeData: TreeItem[];
  transformations: Transformation[];
  selectedPath: string[] | null;
  highlightedPath: string[] | null;
  multiSelectPaths: string[][];
  openNodes: Set<string>;
  setSourceJson: (json: JsonObject) => void;
  setTargetJson: (json: JsonObject) => void;
  setTargetSchemaJson: (json: JsonObject) => void;
  addTransformation: (transformation: Transformation) => void;
  updateTransformation: (targetPath: string[], newType: 'CONCAT' | 'ARRAY_ADD', newSourcePath: string[]) => void;
  removeTransformation: (transformation: Transformation) => void;
  updateStaticValue: (targetPath: string[], staticValue: string | number | boolean) => void;
  setTransformations: (transformations: Transformation[]) => void;
  setSelectedPath: (path: string[] | null) => void;
  setHighlightedPath: (path: string[] | null) => void;
  addMultiSelectPath: (path: string[]) => void;
  clearMultiSelectPaths: () => void;
  toggleNodeOpen: (nodeId: string) => void;
  getDisplayValue: (path: string[]) => JsonValue | undefined;
  isPathMapped: (path: string[]) => boolean;
  getMappingType: (path: string[]) => Transformation['type'] | 'MULTI' | null;
  getSelectedTransformations: () => Transformation[];
  loadInitialData: () => Promise<void>;
};

export const useStoreTree = create<StoreState>((setState, getState) => ({
  sourceJson: null,
  targetJson: null,
  targetSchemaJson: null,
  sourceTreeData: [],
  targetTreeData: [],
  transformations: [],
  selectedPath: null,
  highlightedPath: null,
  multiSelectPaths: [],
  openNodes: new Set(),
  setSourceJson: (json) => setState({ sourceJson: json }),
  setTargetJson: (json) => setState({ targetJson: json }),
  setTargetSchemaJson: (json) => setState({ targetSchemaJson: json }),
  addTransformation: (transformation) =>
    setState((state) => ({
      transformations: [...state.transformations, transformation],
    })),
  updateTransformation: (
    targetPath: string[],
    newType: 'CONCAT' | 'ARRAY_ADD',
    newSourcePath: string[]
  ) => {
    setState((state) => {
      const newTransformations = [...state.transformations];
      const existingIndex = newTransformations.findIndex(
        (t) => JSON.stringify(t.targetPath) === JSON.stringify(targetPath)
      );

      if (existingIndex === -1) {
        // Should not happen with current logic, but good to have a fallback.
        return { transformations: state.transformations };
      }

      const existing = newTransformations[existingIndex];

      // Case 1: Existing is 'DIRECT'. Convert it to the new multi-source type.
      if (existing.type === 'DIRECT') {
        newTransformations[existingIndex] = {
          ...existing,
          type: newType,
          sourcePaths: [existing.sourcePath, newSourcePath],
          sourcePath: [], // Clear single source path
        };
      }
      // Case 2: Existing is already the same multi-source type. Add to it.
      else if (existing.type === newType && existing.sourcePaths) {
        newTransformations[existingIndex] = {
          ...existing,
          sourcePaths: [...existing.sourcePaths, newSourcePath],
        };
      }
      // Other cases (e.g., trying to add a CONCAT to an ARRAY_ADD) are not
      // handled as the UI flow prevents this. We assume consistency.

      return { transformations: newTransformations };
    });
  },
  removeTransformation: (transformationToRemove) =>
    setState((state) => ({
      transformations: state.transformations.filter(
        (t) => JSON.stringify(t) !== JSON.stringify(transformationToRemove)
      ),
    })),
  updateStaticValue: (targetPath, staticValue) =>
    setState((state) => ({
      transformations: state.transformations.map((t) => {
        if (JSON.stringify(t.targetPath) === JSON.stringify(targetPath) && t.type === 'STATIC') {
          return { ...t, staticValue };
        }
        return t;
      }),
    })),
  setTransformations: (transformations) => setState({ transformations }),
  setSelectedPath: (path) => setState({ selectedPath: path }),
  setHighlightedPath: (path) => setState({ highlightedPath: path }),
  addMultiSelectPath: (path) => setState((state) => ({ multiSelectPaths: [...state.multiSelectPaths, path] })),
  clearMultiSelectPaths: () => setState({ multiSelectPaths: [] }),
  toggleNodeOpen: (nodeId) =>
    setState((state) => {
      const newOpenNodes = new Set(state.openNodes);
      if (newOpenNodes.has(nodeId)) {
        newOpenNodes.delete(nodeId);
      } else {
        newOpenNodes.add(nodeId);
      }
      return { openNodes: newOpenNodes };
    }),
  loadInitialData: async () => {
    try {
      const [sourceRes, targetRes] = await Promise.all([
        fetch('/api/source-data'),
        fetch('/api/target-schema'),
      ]);

      if (!sourceRes.ok || !targetRes.ok) {
        throw new Error('Failed to fetch initial data');
      }

      const sourceData = await sourceRes.json();
      const targetData = await targetRes.json();

      const sourceTree = jsonToTreeData(sourceData, 'source');
      const targetTree = jsonToTreeData(targetData, 'target');

      // Automatically open the root nodes
      const initialOpenNodes = new Set<string>();
      sourceTree.forEach(node => {
        if(node.children) initialOpenNodes.add(node.id);
      });
      targetTree.forEach(node => {
        if(node.children) initialOpenNodes.add(node.id);
      });


      setState({ 
        sourceJson: sourceData, 
        targetSchemaJson: targetData,
        sourceTreeData: sourceTree,
        targetTreeData: targetTree,
        openNodes: initialOpenNodes,
      });
    } catch (error) {
      console.error("Error loading initial data:", error);
      // Handle error state appropriately in a real app
    }
  },
  getDisplayValue: (path) => {
    const { transformations, sourceJson, targetSchemaJson } = getState();
    const relevantTransformations = transformations.filter(
      (t) => JSON.stringify(t.targetPath) === JSON.stringify(path)
    );

    if (relevantTransformations.length === 0) {
      // If no transformation, return the default from the schema
      return targetSchemaJson ? get(targetSchemaJson, path) : undefined;
    }

    // 1. Check for STATIC (highest priority)
    const staticTransform = relevantTransformations.find(t => t.type === 'STATIC');
    if (staticTransform) {
      return staticTransform.staticValue;
    }

    // 2. Check for CONCAT
    const concatTransform = relevantTransformations.find(t => t.type === 'CONCAT');
    if (concatTransform && sourceJson && concatTransform.sourcePaths) {
      return concatTransform.sourcePaths
        .map(p => get(sourceJson, p))
        .join(concatTransform.concatDelimiter || ' ');
    }

    // 3. Combine DIRECT and ARRAY_ADD
    const arrayTransforms = relevantTransformations.filter(
      t => t.type === 'DIRECT' || t.type === 'ARRAY_ADD'
    );

    if (arrayTransforms.length > 0 && sourceJson) {
      const values: JsonValue[] = [];
      arrayTransforms.forEach(t => {
        if (t.type === 'DIRECT' && t.sourcePath) {
          values.push(get(sourceJson, t.sourcePath));
        } else if (t.type === 'ARRAY_ADD' && t.sourcePaths) {
          t.sourcePaths.forEach(p => {
            values.push(get(sourceJson, p));
          });
        }
      });
      
      // Display combined array as a string for preview in the tree
      return `[${values.map(v => JSON.stringify(v)).join(', ')}]`;
    }
    
    // Fallback to schema value if no applicable transform was found (should be rare)
    return targetSchemaJson ? get(targetSchemaJson, path) : undefined;
  },
  isPathMapped: (path) => {
    const { transformations } = getState();
    return transformations.some(
      (t) => JSON.stringify(t.targetPath) === JSON.stringify(path)
    );
  },
  getMappingType: (path) => {
    const { transformations } = getState();
    const relevantTransformations = transformations.filter(
      (t) => JSON.stringify(t.targetPath) === JSON.stringify(path)
    );

    if (relevantTransformations.length === 0) {
      return null;
    }

    if (relevantTransformations.length > 1) {
      return 'MULTI';
    }

    const transform = relevantTransformations[0];

    if (transform.type === 'CONCAT' || (transform.type === 'ARRAY_ADD' && transform.sourcePaths && transform.sourcePaths.length > 1)) {
        return 'MULTI';
    }
    
    if (transform.type === 'DIRECT' && relevantTransformations.some(t => t.type === 'ARRAY_ADD')) {
        return 'MULTI';
    }

    return transform.type;
  },
  getSelectedTransformations: () => {
    const { transformations, selectedPath } = getState();
    if (!selectedPath) return [];
    return transformations.filter(
      (t) => JSON.stringify(t.targetPath) === JSON.stringify(selectedPath)
    );
  },
}));

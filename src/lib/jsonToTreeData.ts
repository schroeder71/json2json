import { type TreeItem } from '@/types';
import { type JsonValue, type JsonObject } from '@/store/useStoreTree';

/**
 * Generates the children for a given JSON node.
 * @param {JsonValue} obj - The JSON object or value to parse.
 * @param {'source' | 'target'} side - Specifies if the JSON is for the source or target tree.
 * @param {string[]} path - The current path to the node.
 * @returns {TreeItem[]} An array of child TreeItem nodes.
 */
const generateChildren = (
  obj: JsonValue,
  side: 'source' | 'target',
  path: string[]
): TreeItem[] => {
  if (typeof obj !== 'object' || obj === null) {
    return [];
  }

  return Object.entries(obj)
    .sort((a, b) => a[0].localeCompare(b[0]))
    .flatMap(([key, value]) => {
      const newPath = [...path, key];

      const id =
        side === 'source'
          ? `source::$.${newPath
              .map((p) => (p.includes('.') ? `['${p}']` : p))
              .join('.')}`
          : `target::${newPath.join('.')}`;

      const node: TreeItem = {
        id,
        label: key,
        value: value,
        path: newPath,
        valueType: 'default',
      };

      if (typeof value === 'object' && value !== null) {
        node.children = generateChildren(value as JsonObject, side, newPath);
      }

      return [node];
    });
};

/**
 * Recursively traverses a JSON object and transforms it into a tree data structure
 * suitable for rendering in a TreeView.
 *
 * @param {JsonValue} obj - The JSON object or value to parse.
 * @param {'source' | 'target'} side - Specifies if the JSON is for the source or target tree.
 * @param {string[]} [path=[]] - The current path to the node, used for recursion.
 * @returns {TreeItem[]} An array of TreeItem nodes.
 */
export const jsonToTreeData = (
  obj: JsonValue,
  side: 'source' | 'target',
  path: string[] = []
): TreeItem[] => {
  // At the root of the target tree, check if a virtual root is needed.
  if (side === 'target' && path.length === 0) {
    const isRootAnArray = Array.isArray(obj);
    const hasMultipleRoots =
      typeof obj === 'object' &&
      obj !== null &&
      !isRootAnArray &&
      Object.keys(obj).length > 1;

    if (isRootAnArray || hasMultipleRoots) {
      const virtualRoot: TreeItem = {
        id: 'target::(root)',
        label: '(root)',
        path: [], // Virtual root has no real path in the JSON
        value: obj,
        valueType: 'default',
        // The children are generated from the original object, starting at the real root.
        children: generateChildren(obj, side, []),
      };
      return [virtualRoot];
    }
  }

  if (typeof obj !== 'object' || obj === null) {
    return [];
  }

  return generateChildren(obj, side, path);
};

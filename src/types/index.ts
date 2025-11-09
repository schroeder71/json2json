import { type JsonValue } from '@/store/useStoreTree';

/**
 * Represents a single node in the visual tree structure.
 */
export type TreeItem = {
  id: string;
  label: string;
  value: JsonValue;
  path: string[];
  children?: TreeItem[];
  valueType?: 'default' | 'static' | 'mapped';
};

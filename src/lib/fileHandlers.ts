import { type Transformation } from '@/store/useStoreTree';

type JsonValue = string | number | boolean | null | JsonObject | JsonArray;
type JsonObject = { [key: string]: JsonValue };
type JsonArray = JsonValue[];

type Mapping = {
    target: string[];
    transform: 'DIRECT' | 'STATIC' | 'CONCAT' | 'ARRAY_ADD';
    source?: string[];
    sources?: string[][];
    value?: string | number | boolean;
    options?: {
        delimiter?: string;
    }
}

type MappingFile = {
    metadata: {
        version: string;
        description: string;
        createdAt: string;
    };
    sourceJson: JsonObject;
    targetSchema: JsonObject;
    mappings: Mapping[];
}

export const generateMappingFile = (
  transformations: Transformation[],
  sourceJson: JsonObject,
  targetSchema: JsonObject
): MappingFile => {
  const mappingFile: MappingFile = {
    metadata: {
      version: '1.0',
      description: 'JSON Transformation Mapping File',
      createdAt: new Date().toISOString(),
    },
    sourceJson,
    targetSchema,
    mappings: transformations.map((t) => {
      const baseMapping: Partial<Mapping> = {
        target: t.targetPath,
        transform: t.type,
      };
      if (t.type === 'STATIC') {
        baseMapping.value = t.staticValue;
      } else if (t.type === 'CONCAT') {
        baseMapping.sources = t.sourcePaths;
        baseMapping.options = { delimiter: t.concatDelimiter || ' ' };
      } else {
        baseMapping.source = t.sourcePath;
      }
      return baseMapping as Mapping;
    }),
  };
  return mappingFile;
};

export const downloadMappingFile = (
    transformations: Transformation[],
    sourceJson: JsonObject | null,
    targetSchema: JsonObject | null
    ): void => {
    if (!sourceJson || !targetSchema) {
        alert("Source and Target JSON must be loaded to download a mapping file.");
        return;
    }
  const mappingData = generateMappingFile(transformations, sourceJson, targetSchema);
  const jsonString = JSON.stringify(mappingData, null, 2);
  const blob = new Blob([jsonString], { type: 'application/json' });
  const href = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = href;
  link.download = 'mapping.json';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(href);
};

export const uploadMappingFile = (file: File): Promise<MappingFile> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const content = event.target?.result;
        if (typeof content !== 'string') {
          throw new Error('File content is not a string');
        }
        const parsed: MappingFile = JSON.parse(content);
        
        // Basic validation
        if (!parsed.metadata || !parsed.mappings || !parsed.sourceJson || !parsed.targetSchema) {
            throw new Error("Invalid mapping file format.");
        }

        resolve(parsed);
      } catch (error) {
        reject(error);
      }
    };
    reader.onerror = (error) => reject(error);
    reader.readAsText(file);
  });
};

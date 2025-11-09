import { get, set } from 'lodash';
import { JSONPath } from 'jsonpath-plus';
import { type Transformation } from '@/store/useStoreTree';

type JsonValue = string | number | boolean | null | JsonObject | JsonArray;
type JsonObject = { [key: string]: JsonValue };
type JsonArray = JsonValue[];

/**
 * Transforms a source JSON object into a target structure based on a set of transformation rules.
 * This function simulates the behavior of the external Groovy script.
 * @param {JsonObject} sourceJson - The source JSON data.
 * @param {JsonObject} baseTarget - The base structure of the target JSON.
 * @param {Transformation[]} transformations - An array of transformation rules.
 * @returns {JsonObject} The transformed JSON object.
 */
export const transform = (
  sourceJson: JsonObject,
  baseTarget: JsonObject,
  transformations: Transformation[]
): JsonObject => {
  // Deep-clone the base target to avoid modifying the original schema object.
  const targetResult = JSON.parse(JSON.stringify(baseTarget));

  for (const rule of transformations) {
    const targetPath = rule.targetPath;

    // The sourcePath from the store is an array of keys.
    // For JSONPath, we need to construct a valid path string.
    // This is a naive implementation assuming simple dot notation.
    // A robust solution would properly format this into a valid JSONPath string,
    // especially handling keys with special characters.
    const sourcePathString = `$.${rule.sourcePath.join('.')}`;

    switch (rule.type) {
      case 'STATIC':
        set(targetResult, targetPath, rule.staticValue);
        break;
      case 'DIRECT':
        try {
          // JSONPath.value returns the first match.
          const value = JSONPath({ path: sourcePathString, json: sourceJson, wrap: false });
          set(targetResult, targetPath, value);
        } catch (e) {
            console.error(`Error processing JSONPath for DIRECT transform: ${sourcePathString}`, e);
        }
        break;
      case 'CONCAT':
        if (rule.sourcePaths) {
          const values = rule.sourcePaths.map(sourcePathArr => {
            const pathStr = `$.${sourcePathArr.join('.')}`;
            try {
                return JSONPath({ path: pathStr, json: sourceJson, wrap: false });
            } catch(e) {
                console.error(`Error processing JSONPath for CONCAT transform: ${pathStr}`, e);
                return ''; // Return empty string for failed paths
            }
          });
          set(targetResult, targetPath, values.join(rule.concatDelimiter || ' '));
        }
        break;
      case 'ARRAY_ADD':
        try {
            const value = JSONPath({ path: sourcePathString, json: sourceJson, wrap: false });
            // Use lodash.get to safely retrieve the existing array, or default to an empty array.
            const existingArray = get(targetResult, targetPath, []);
            
            if (Array.isArray(existingArray)) {
                if (Array.isArray(value)) {
                    // If the source value is an array, spread its items into the target array.
                    set(targetResult, targetPath, [...existingArray, ...value]);
                } else {
                    // Otherwise, just add the single value.
                    set(targetResult, targetPath, [...existingArray, value]);
                }
            } else {
                // If the target is not an array, create a new array with the value.
                set(targetResult, targetPath, [value]);
            }
        } catch (e) {
            console.error(`Error processing JSONPath for ARRAY_ADD transform: ${sourcePathString}`, e);
        }
        break;
    }
  }

  return targetResult;
};

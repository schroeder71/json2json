'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { DndContext, type DragEndEvent } from '@dnd-kit/core';
import TreeView from '@/components/TreeView';
import Modal from '@/components/Modal';
import TopBar from '@/components/TopBar';
import { useStoreTree } from '@/store/useStoreTree';
import { transform } from '@/lib/transformationEngine';
import { downloadMappingFile, uploadMappingFile } from '@/lib/fileHandlers';
import { type Transformation } from '@/store/useStoreTree';
import { type TreeItem } from '@/types';
import ChainingModal from '@/components/ChainingModal';

type JsonValue = string | number | boolean | null | JsonObject | JsonArray;
type JsonObject = { [key: string]: JsonValue };
type JsonArray = JsonValue[];

export default function Home() {
  const {
    addTransformation,
    updateTransformation,
    transformations,
    sourceJson,
    targetSchemaJson,
    setTransformations,
    loadInitialData,
    setSourceJson,
    setTargetSchemaJson,
    sourceTreeData,
    targetTreeData,
  } = useStoreTree();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [testResult, setTestResult] = useState<JsonObject | null>(null);
  const [chainingModalOpen, setChainingModalOpen] = useState(false);
  const [chainingContext, setChainingContext] = useState<{
    sourcePath: string[];
    targetPath: string[];
  } | null>(null);

  useEffect(() => {
    loadInitialData();
  }, [loadInitialData]);

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;

    if (active && over && active.id && over.id) {
      const sourceId = String(active.id);
      const targetId = String(over.id);

      // Ensure we are dragging a source to a target
      if (sourceId.startsWith('source::') && targetId.startsWith('target::')) {
        // The path is stored in the ID after the '::' prefix
        // For target, we split by '.' to get the array path.
        const targetPath = targetId.replace('target::', '').split('.');
        
        // For source, the path is more complex due to JSONPath syntax.
        // We will find the node in the sourceTreeData to get the clean path array.
        const findNode = (nodes: TreeItem[], id: string): TreeItem | undefined => {
            for (const node of nodes) {
                if (node.id === id) return node;
                if (node.children) {
                    const found = findNode(node.children, id);
                    if (found) return found;
                }
            }
        };

        const sourceNode = findNode(sourceTreeData, sourceId);

        if (sourceNode) {
            const existingTransformation = transformations.find(
                (t) => JSON.stringify(t.targetPath) === JSON.stringify(targetPath)
            );

            if (existingTransformation) {
                // Target is already mapped, open the chaining modal
                setChainingContext({ sourcePath: sourceNode.path, targetPath });
                setChainingModalOpen(true);
            } else {
                // Target is not mapped, create a new DIRECT transformation
                addTransformation({
                    sourcePath: sourceNode.path,
                    targetPath,
                    type: 'DIRECT',
                });
            }
        }
      }
    }
  };

  const handleTest = useCallback(() => {
    if (sourceJson && targetSchemaJson) {
        const result = transform(sourceJson, targetSchemaJson, transformations);
        setTestResult(result);
        setIsModalOpen(true);
    }
  }, [sourceJson, targetSchemaJson, transformations]);

  const handleDownload = useCallback(() => {
    downloadMappingFile(transformations, sourceJson, targetSchemaJson);
  }, [transformations, sourceJson, targetSchemaJson]);

  const handleUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      try {
        const mappingFile = await uploadMappingFile(file);
        setSourceJson(mappingFile.sourceJson);
        setTargetSchemaJson(mappingFile.targetSchema);
        
        const newTransformations: Transformation[] = mappingFile.mappings.map((m): Transformation => {
            const baseTransformation: Partial<Transformation> = {
                targetPath: m.target,
                type: m.transform,
            };

            if (m.transform === 'STATIC') {
                baseTransformation.staticValue = m.value;
                baseTransformation.sourcePath = [];
            } else if (m.transform === 'CONCAT') {
                baseTransformation.sourcePaths = m.sources;
                baseTransformation.concatDelimiter = m.options?.delimiter;
                baseTransformation.sourcePath = [];
            } else {
                baseTransformation.sourcePath = m.source || [];
            }
            return baseTransformation as Transformation;
        });

        setTransformations(newTransformations);
      } catch (error) {
        console.error("Failed to upload and parse mapping file:", error);
        alert("Failed to upload mapping file. See console for details.");
      }
    }
  };

  const handleConcat = () => {
    if (chainingContext) {
      updateTransformation(
        chainingContext.targetPath,
        'CONCAT',
        chainingContext.sourcePath
      );
      setChainingModalOpen(false);
      setChainingContext(null);
    }
  };

  const handleArrayAdd = () => {
    if (chainingContext) {
      updateTransformation(
        chainingContext.targetPath,
        'ARRAY_ADD',
        chainingContext.sourcePath
      );
      setChainingModalOpen(false);
      setChainingContext(null);
    }
  };

  return (
    <DndContext onDragEnd={handleDragEnd}>
      <main className="flex flex-col h-screen p-4">
        <TopBar
          onUpload={handleUpload}
          onDownload={handleDownload}
          onTest={handleTest}
        />
        <div className="grid grid-cols-2 gap-4 flex-grow mt-4 min-h-0">
          {/* Source Tree Column */}
          <div className="col-span-1 flex flex-col min-h-0">
            <h2 className="text-lg font-semibold mb-2 flex-shrink-0">Source JSON</h2>
            <div className="overflow-y-auto border rounded p-2">
              <TreeView isSource={true} data={sourceTreeData} />
            </div>
          </div>

          {/* Target Tree Column */}
          <div className="col-span-1 flex flex-col min-h-0">
            <h2 className="text-lg font-semibold mb-2 flex-shrink-0">Target Schema</h2>
            <div className="overflow-y-auto border rounded p-2">
              <TreeView isSource={false} data={targetTreeData} />
            </div>
          </div>
        </div>
        <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)}>
            <h2 className="text-lg font-semibold">Test Result</h2>
            <pre className="bg-gray-100 p-2 rounded mt-2">
              {JSON.stringify(testResult, null, 2)}
            </pre>
        </Modal>
        <ChainingModal
          isOpen={chainingModalOpen}
          onClose={() => setChainingModalOpen(false)}
          onConcat={handleConcat}
          onArrayAdd={handleArrayAdd}
        />
      </main>
    </DndContext>
  );
}

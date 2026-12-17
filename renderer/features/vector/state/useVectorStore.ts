import { create } from 'zustand';
import { inspectSvgDocument } from '../services/vectorService';
import type { VectorDocumentSummary } from '../types/vectorTypes';

interface VectorState {
  summaries: Record<string, VectorDocumentSummary>;
  inspectVectorAsset: (assetId: string, url: string) => Promise<void>;
}

export const useVectorStore = create<VectorState>((set, get) => ({
  summaries: {},
  inspectVectorAsset: async (assetId, url) => {
    if (get().summaries[assetId]) return;
    const summary = await inspectSvgDocument(assetId, url);
    set((s) => ({
      summaries: { ...s.summaries, [assetId]: summary },
    }));
  },
}));

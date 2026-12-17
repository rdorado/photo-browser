import { Worker } from 'worker_threads';

export interface WorkerJobPayload {
  jobId: string;
  task: 'batch-analyze' | 'vector-inspect';
  assetPaths: string[];
  params: Record<string, string | number | boolean>;
}

export interface WorkerJobResult {
  jobId: string;
  processedCount: number;
  durationMs: number;
  outputs: Record<string, unknown>;
}

const WORKER_BOOTSTRAP_CODE = `
const { parentPort, workerData } = require('worker_threads');
const fs = require('fs');
const path = require('path');

const start = Date.now();
const { assetPaths, task } = workerData;
const results = [];

for (let i = 0; i < assetPaths.length; i++) {
  const filePath = assetPaths[i];
  let byteSize = 0;
  let ext = path.extname(filePath).toLowerCase();
  try {
    if (fs.existsSync(filePath)) {
      byteSize = fs.statSync(filePath).size;
    }
  } catch {}
  results.push({
    filePath,
    ext,
    byteSize,
    task,
    analyzed: true
  });
  parentPort.postMessage({
    type: 'progress',
    progress: Math.round(((i + 1) / Math.max(assetPaths.length, 1)) * 100),
    stage: 'Processing ' + path.basename(filePath)
  });
}

parentPort.postMessage({
  type: 'done',
  processedCount: results.length,
  durationMs: Date.now() - start,
  outputs: { items: results }
});
`;

class WorkerPoolService {
  runJob(
    payload: WorkerJobPayload,
    onProgress?: (progress: number, stage: string) => void
  ): Promise<WorkerJobResult> {
    return new Promise((resolve, reject) => {
      const worker = new Worker(WORKER_BOOTSTRAP_CODE, {
        eval: true,
        workerData: payload,
      });

      worker.on('message', (msg: { type: string; progress?: number; stage?: string; processedCount?: number; durationMs?: number; outputs?: Record<string, unknown> }) => {
        if (msg.type === 'progress' && onProgress) {
          onProgress(msg.progress ?? 0, msg.stage ?? 'Working');
        } else if (msg.type === 'done') {
          resolve({
            jobId: payload.jobId,
            processedCount: msg.processedCount ?? 0,
            durationMs: msg.durationMs ?? 0,
            outputs: msg.outputs ?? {},
          });
        }
      });

      worker.on('error', reject);
      worker.on('exit', (code) => {
        if (code !== 0) {
          reject(new Error(`Worker stopped with exit code ${code}`));
        }
      });
    });
  }
}

export const workerPool = new WorkerPoolService();

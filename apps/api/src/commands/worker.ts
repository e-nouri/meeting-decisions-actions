import { requireEnv } from "../config/env.ts";
import { openDatabase } from "../database/client.ts";
import { failExtraction, runExtraction } from "../extraction/run-extraction.ts";
import { canTryAgain, ModelError, openModels } from "../models/client.ts";
import { openQueue } from "../queue/client.ts";
import { ExtractJob, Queue } from "../types/queue.ts";

const database = openDatabase(requireEnv("DATABASE_URL"), 2);
const models = openModels({ url: requireEnv("LITELLM_URL"), key: requireEnv("LITELLM_KEY") });
const boss = openQueue(requireEnv("DATABASE_URL"));
await boss.start();

// One job at a time: the local model does not fit twice in memory.
await boss.work(Queue.Extract, { batchSize: 1, includeMetadata: true }, async ([job]) => {
  if (!job) return;
  const target = ExtractJob.parse(job.data);
  const name = `job ${job.id}: meeting ${target.meetingId}`;
  console.log(`${name}: try ${job.retryCount + 1}`);
  try {
    await runExtraction(database, models, target);
    console.log(`${name}: done`);
  } catch (error) {
    // The queue keeps the error, and another error can contain the transcript: only a ModelError is safe.
    const failure = error instanceof ModelError ? error.message : `internal error (${error instanceof Error ? error.name : "unknown"})`;
    console.error(`${name}: ${failure}`);
    const isUseful = !(error instanceof ModelError) || canTryAgain(error);
    if (isUseful && job.retryCount < job.retryLimit) throw new Error(failure);
    await failExtraction(database, target, error instanceof ModelError ? error.failure : "internal error", !isUseful);
  }
});

// The worker of this job died at each try, so nobody saved the failure. Without this, the page shows "running" forever.
await boss.work(Queue.ExtractDead, { batchSize: 1 }, async ([job]) => {
  if (!job) return;
  const target = ExtractJob.parse(job.data);
  console.error(`meeting ${target.meetingId}: all the tries failed`);
  await failExtraction(database, target, "the worker stopped");
});
console.log("worker ready");

// Compose sends SIGTERM to stop the container. Let the current job finish first.
process.once("SIGTERM", () => void boss.stop({ graceful: true }));

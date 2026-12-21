import { requireEnv } from "../config/env.ts";
import { openQueue } from "../queue/client.ts";
import { ExtractJob, Queue } from "../types/queue.ts";

const boss = openQueue(requireEnv("DATABASE_URL"));
await boss.start();

// One job at a time: the local model does not fit twice in memory.
await boss.work(Queue.Extract, { batchSize: 1 }, async ([job]) => {
  if (!job) return;
  const { meetingId } = ExtractJob.parse(job.data);
  console.log(`job ${job.id}: meeting ${meetingId}`);
  // It fails on purpose: a job must not look finished when nothing was extracted.
  throw new Error("The extraction is not written yet");
});
console.log("worker ready");

// Compose sends SIGTERM to stop the container. Let the current job finish first.
process.once("SIGTERM", () => void boss.stop({ graceful: true }));

import { processJob, type QueueJob } from "./processor";

export interface QueueAdapter {
  enqueue(job: QueueJob): void;
}

class InMemoryQueue implements QueueAdapter {
  private queue: QueueJob[] = [];
  private activeCount = 0;

  constructor(
    private handler: (job: QueueJob) => Promise<void>,
    private concurrency = 2,
  ) {}

  enqueue(job: QueueJob) {
    this.queue.push(job);
    this.run();
  }

  private run() {
    if (this.activeCount >= this.concurrency) {
      return;
    }
    const job = this.queue.shift();
    if (!job) {
      return;
    }
    this.activeCount += 1;
    this.handler(job)
      .catch((error) => {
        console.error("Queue job failed", error);
      })
      .finally(() => {
        this.activeCount -= 1;
        this.run();
      });
  }
}

declare global {
  var __villaQueue: InMemoryQueue | undefined;
}

const queue = globalThis.__villaQueue ?? new InMemoryQueue(processJob, 2);
if (!globalThis.__villaQueue) {
  globalThis.__villaQueue = queue;
}

export function enqueueJob(job: QueueJob) {
  queue.enqueue(job);
}

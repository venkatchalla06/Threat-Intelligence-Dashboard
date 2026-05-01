import { Worker, Job } from "bullmq";
const redisUrl = process.env.REDIS_URL || "redis://localhost:6379";

console.log("🚀 Starting Feed Ingestion Worker...");

const worker = new Worker(
  "feed-ingestion",
  async (job: Job) => {
    console.log(`[Worker] Processing job ${job.id} - ${job.name}`);
    
    if (job.name === "sync-cisa-kev") {
      console.log("[Worker] Fetching latest CISA KEV catalog...");
      // Simulate fetch
      await new Promise((resolve) => setTimeout(resolve, 2000));
      console.log("[Worker] CISA KEV sync complete.");
    }
    
    if (job.name === "sync-malwarebazaar") {
      console.log("[Worker] Fetching latest MalwareBazaar exports...");
      // Simulate fetch
      await new Promise((resolve) => setTimeout(resolve, 3000));
      console.log("[Worker] MalwareBazaar sync complete.");
    }

    return { success: true, timestamp: new Date().toISOString() };
  },
  {
    connection: { url: redisUrl },
  }
);

worker.on("completed", (job) => {
  console.log(`[Worker] Job ${job.id} has completed!`);
});

worker.on("failed", (job, err) => {
  console.log(`[Worker] Job ${job?.id} has failed with ${err.message}`);
});

process.on("SIGINT", async () => {
  console.log("Shutting down worker...");
  await worker.close();
  process.exit(0);
});

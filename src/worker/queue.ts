import { Queue } from "bullmq";

const redisUrl = process.env.REDIS_URL || "redis://localhost:6379";

export const ingestionQueue = new Queue("feed-ingestion", {
  connection: {
    url: redisUrl,
  },
});

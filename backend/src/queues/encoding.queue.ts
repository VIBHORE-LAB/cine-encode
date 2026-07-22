import { Queue } from "bullmq";
import { redisConnection } from "../config/redis.js";

export const encodingQueue = new Queue("encoding",{
    connection: redisConnection,
    defaultJobOptions:{
        attempts:3,
        backoff: {
            type:"exponential",
            delay: 5000
        },
        removeOnComplete: true,
        removeOnFail: false,
    }
})


export const addEncodingJob = async (jobId: string, originalUrl: string): Promise<void> => {
  await encodingQueue.add(
    "encode",
    { jobId, originalUrl },
    { jobId } // Ensure unique job processing per ID
  );
};

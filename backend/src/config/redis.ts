import { ConnectionOptions } from "bullmq";

let redisHost = "localhost";
let redisPort = 6379;

if (process.env.REDIS_URL) {
  try {
    const url = new URL(process.env.REDIS_URL);
    redisHost = url.hostname;
    redisPort = Number(url.port || 6379);
  } catch (err) {
    console.error("Failed to parse REDIS_URL:", err);
  }
} else {
  redisHost = process.env.REDIS_HOST ?? "localhost";
  redisPort = Number(process.env.REDIS_PORT ?? 6379);
}

export const redisConnection: ConnectionOptions = {
  host: redisHost,
  port: redisPort,
  maxRetriesPerRequest: null,
};

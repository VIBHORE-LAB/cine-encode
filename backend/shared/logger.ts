// Shared structured logger for backend services.
// Reads NODE_ENV directly from process.env to avoid unnecessary config abstraction.

import pino from "pino";

const isProduction = process.env.NODE_ENV === "production";

export const logger = pino({
  level: process.env.LOG_LEVEL ?? (isProduction ? "info" : "debug"),
  transport: isProduction
    ? undefined
    : {
        target: "pino-pretty",
        options: {
          colorize: true,
          translateTime: "SYS:standard",
          ignore: "pid,hostname",
        },
      },
  redact: {
    paths: [
      "req.headers.authorization",
      "req.headers.cookie",
      "headers.authorization",
      "CLOUDINARY_API_SECRET",
      "GROQ_API_KEY",
    ],
    censor: "[redacted]",
  },
});

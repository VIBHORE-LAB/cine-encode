// Fastify application factory.
// Plugins, middleware, routes, and error handling are registered here.

import cors from "@fastify/cors";
import helmet from "@fastify/helmet";
import multipart from "@fastify/multipart";
import Fastify from "fastify";
import type { AppInstance } from "./types/app-instance.js";
import { randomUUID } from "node:crypto";
import { logger } from "../../shared/logger.js";
import { errorHandler } from "./middleware/error-handler.js";
import { registerRequestLogger } from "./middleware/request-logger.js";
import { registerHealthRoutes } from "./routes/health.routes.js";

const maxUploadBytes = Number(process.env.MAX_UPLOAD_BYTES ?? 2_147_483_648);

export const buildApp = async (): Promise<AppInstance> => {
  const app = Fastify({
    logger,
    trustProxy: process.env.NODE_ENV === "production",
    requestIdHeader: "x-request-id",
    genReqId: () => randomUUID(),
    bodyLimit: maxUploadBytes,
  });

  app.setErrorHandler(errorHandler);

  await app.register(helmet);

  await app.register(cors, {
    origin: true,
    credentials: true,
  });

  await app.register(multipart, {
    limits: {
      fileSize: maxUploadBytes,
      files: 1,
    },
  });

  await registerRequestLogger(app);
  await registerHealthRoutes(app);

  return app;
};
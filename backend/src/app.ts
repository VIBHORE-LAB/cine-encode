
import express from "express";
import cors from "cors";
import helmet from "helmet";
import type { AppInstance } from "./types/app-instance.js";
import { registerHealthRoutes } from "./routes/health.routes.js";
import { router as uploadsRouter } from "./routes/uploads.routes.js";
import { router as jobsRouter } from "./routes/jobs.routes.js";

export const buildApp = (): AppInstance => {
  const app = express();

  app.use(helmet());
  app.use(cors({ origin: true, credentials: true }));
  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));

  // Register routes
  registerHealthRoutes(app);
  app.use("/api/v1/uploads", uploadsRouter);
  app.use("/api/v1/jobs", jobsRouter);

  return app;
};

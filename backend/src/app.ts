// Express application factory.
// Middleware and routes are registered here.

import express from "express";
import cors from "cors";
import helmet from "helmet";
import type { AppInstance } from "./types/app-instance.js";
import { registerHealthRoutes } from "./routes/health.routes.js";

export const buildApp = (): AppInstance => {
  const app = express();

  app.use(helmet());
  app.use(cors({ origin: true, credentials: true }));
  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));

  registerHealthRoutes(app);

  return app;
};

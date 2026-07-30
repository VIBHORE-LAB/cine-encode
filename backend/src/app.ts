
import express from "express";
import cors from "cors";
import helmet from "helmet";
import type { AppInstance } from "./types/app-instance.js";
import { registerHealthRoutes } from "./routes/health.routes.js";
import { router as uploadsRouter } from "./routes/uploads.routes.js";
import { router as jobsRouter } from "./routes/jobs.routes.js";
import { createBullBoard } from "@bull-board/api";
import { BullMQAdapter } from "@bull-board/api/bullMQAdapter";
import { ExpressAdapter } from "@bull-board/express";
import { encodingQueue } from "./queues/encoding.queue.js";

export const buildApp = (): AppInstance => {
  const app = express();

  app.use((req, res, next) => {
    if (req.path.startsWith("/admin/queues")) {
      return next();
    }
    helmet()(req, res, next);
  });
  app.use(cors({ origin: true, credentials: true }));
  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));

  const serverAdapter = new ExpressAdapter();
  serverAdapter.setBasePath("/admin/queues");
  createBullBoard({
    queues: [new BullMQAdapter(encodingQueue)],
    serverAdapter,
  });

  app.get("/admin/queues", (req, res, next) => {
    if (req.originalUrl === "/admin/queues") {
      return res.redirect("/admin/queues/");
    }
    next();
  });

  app.use("/admin/queues", serverAdapter.getRouter());

  registerHealthRoutes(app);
  app.use("/api/v1/uploads", uploadsRouter);
  app.use("/api/v1/jobs", jobsRouter);

  return app;
};

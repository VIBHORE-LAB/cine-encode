import type { AppInstance } from "../types/app-instance.js";

export const registerHealthRoutes = (app: AppInstance): void => {
  app.get("/health", (_req, res) => {
    res.json({
      status: "ok",
      timestamp: new Date().toISOString(),
      version: process.env.npm_package_version,
    });
  });

  app.get("/ready", (_req, res) => {
    res.json({
      status: "ok",
      timestamp: new Date().toISOString(),
      version: process.env.npm_package_version,
    });
  });
};

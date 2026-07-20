import dotenv from "dotenv";
dotenv.config();

import { buildApp } from "./app.js";
import { initDb } from "./db/index.js";

const PORT = Number(process.env.API_PORT || process.env.PORT || 3001);

const startServer = async (): Promise<void> => {
  try {
    // 1. Initialize DB Connection & Sync Models
    await initDb();
    console.log("Database connected & synced successfully.");

    // 2. Start Express Server
    const app = buildApp();
    app.listen(PORT, () => {
      console.log(`Server listening on port ${PORT}`);
    });
  } catch (error) {
    console.error("Failed to start server:", error);
    process.exit(1);
  }
};

startServer();

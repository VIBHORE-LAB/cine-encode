import dotenv from "dotenv";
dotenv.config();

import { createServer } from "node:http";
import { buildApp } from "./app.js";
import { initDb } from "./db/index.js";
import { startEncodingWorker } from "./queues/encoding.worker.js";
import { initializeProgressSocket } from "./socket/progress.gateway.js";

const PORT = Number(process.env.API_PORT || process.env.PORT || 3001);

const startServer = async (): Promise<void> => {
  try {

    await initDb();
    console.log("Database connected & synced successfully.");


    startEncodingWorker();
    console.log("Encoding Worker started successfully.");


    const app = buildApp();
    const server = createServer(app);


    // 4. Initialize Sockets & Bind to Kafka Consumer (non-blocking)
    initializeProgressSocket(server).catch((err) => {
      console.error("Failed to initialize WebSocket progress gateway:", err);
    });
    console.log("WebSocket Gateway attached successfully.");

    server.listen(PORT, () => {
      console.log(`Server listening on port ${PORT}`);
    });
  } catch (error) {
    console.error("Failed to start server:", error);
    process.exit(1);
  }
};

startServer();

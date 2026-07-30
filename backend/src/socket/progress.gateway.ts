import { Server as SocketIOServer } from "socket.io";
import { Server as HttpServer } from "node:http";
import { getKafkaConsumer } from "../config/kafka.js";

export const initializeProgressSocket = async (httpServer: HttpServer): Promise<SocketIOServer> => {
  const io = new SocketIOServer(httpServer, {
    cors: {
      origin: "*",
      methods: ["GET", "POST"],
    },
  });

  io.on("connection", (socket) => {
    const { jobId } = socket.handshake.query;
    if (jobId && typeof jobId === "string") {
      socket.join(jobId);
      console.log(`Socket client ${socket.id} joined channel/room: ${jobId}`);
    }

    socket.on("disconnect", () => {
      console.log(`Socket client disconnected: ${socket.id}`);
    });
  });

  try {
    const groupId = process.env.KAFKA_GROUP_ID ?? "cineencode-ws-group";
    const consumer = await getKafkaConsumer(groupId);
    await consumer.subscribe({ topic: "encoding-progress", fromBeginning: false });

    await consumer.run({
      eachMessage: async ({ message }) => {
        if (!message.value) return;
        try {
          const eventData = JSON.parse(message.value.toString());
          const { jobId } = eventData;

          if (jobId) {
            io.to(jobId).emit("progress", eventData);
          }
        } catch (err) {
          console.error("Failed to parse Kafka progress event message:", err);
        }
      },
    });
    console.log("Kafka consumer for WebSockets started successfully.");
  } catch (error) {
    console.error("Failed to initialize Kafka WS consumer:", error);
  }

  return io;
};

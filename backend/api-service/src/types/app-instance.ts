import type { FastifyInstance } from "fastify";
import type { Logger } from "pino";

export type AppInstance = FastifyInstance<
  import("node:http").Server,
  import("node:http").IncomingMessage,
  import("node:http").ServerResponse<import("node:http").IncomingMessage>,
  Logger
>;

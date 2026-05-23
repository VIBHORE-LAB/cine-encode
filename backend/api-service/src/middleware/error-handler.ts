// Central Fastify error handler.
// Operational AppError instances expose their message; unexpected failures return a safe response.

import type { FastifyError, FastifyReply, FastifyRequest } from "fastify";
import { isAppError } from "../lib/errors.js";

type ErrorResponse = {
  error: {
    code: string;
    message: string;
    requestId?: string;
    details?: unknown;
  };
};

export const errorHandler = (
  error: FastifyError | Error,
  request: FastifyRequest,
  reply: FastifyReply,
): void => {
  const requestId = request.id;

  if (isAppError(error)) {
    request.log.warn(
      {
        err: error,
        requestId,
        code: error.code,
        statusCode: error.statusCode,
      },
      "operational request error",
    );

    reply.status(error.statusCode).send({
      error: {
        code: error.code,
        message: error.message,
        requestId,
        details: error.details,
      },
    } satisfies ErrorResponse);

    return;
  }

  const statusCode =
    "statusCode" in error && typeof error.statusCode === "number"
      ? error.statusCode
      : undefined;

  if (statusCode && statusCode < 500) {
    request.log.warn({ err: error, requestId }, "request validation error");

    reply.status(statusCode).send({
      error: {
        code: "BAD_REQUEST",
        message: error.message,
        requestId,
      },
    } satisfies ErrorResponse);

    return;
  }

  request.log.error({ err: error, requestId }, "unexpected request error");

  reply.status(500).send({
    error: {
      code: "INTERNAL_SERVER_ERROR",
      message:
        process.env.NODE_ENV === "production"
          ? "Internal server error"
          : error.message,
      requestId,
    },
  } satisfies ErrorResponse);
};
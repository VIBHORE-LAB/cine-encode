import type { RouteHandlerMethod } from "fastify";

export const asyncHandler = (handler: RouteHandlerMethod): RouteHandlerMethod => {
  return async function (request, reply) {
    return handler.call(this, request, reply);
  };
};

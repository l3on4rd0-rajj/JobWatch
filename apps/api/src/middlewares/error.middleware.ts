export function registerErrorHandler(app) {
  app.setErrorHandler((error, request, reply) => {
    request.log.error(error);

    if (error.validation) {
      return reply.code(400).send({
        error: "validation_error",
        details: error.validation
      });
    }

    return reply.code(error.statusCode || 500).send({
      error: error.message || "internal_server_error"
    });
  });
}

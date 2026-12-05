
export function errorHandler(error, req, res, next) {
  // Let Express handle errors if the response has already started.
  if (res.headersSent) {
    return next(error);
  }

  // Determine the appropriate HTTP status for each error type.
  const errorStatus = error.statusCode ?? error.status;
  let status =
    Number.isInteger(errorStatus) && errorStatus >= 400 && errorStatus < 600
      ? errorStatus
      : 500;

  // A request from an untrusted origin must receive Forbidden, not Server Error.
  if (error.message === "Origin not allowed by CORS.") {
    status = 403;
  }

  if (error.name === "MulterError") {
    // An oversized upload gets 413; other Multer errors get 400.
    status = error.code === "LIMIT_FILE_SIZE" ? 413 : 400;
  } else if (
    error.name === "ValidationError" ||
    error.name === "CastError"
  ) {
    status = 400;
  } else if (error.code === 11000) {
    status = 409;
  }

  // Return clear messages without exposing internal server details.
  let message = error.message;

  if (error.code === 11000) {
    message = "A record with that value already exists.";
  } else if (
    error.name === "ValidationError" ||
    error.name === "CastError"
  ) {
    message = "Submitted data is invalid.";
  } else if (error.type === "entity.parse.failed") {
    message = "Request body contains invalid JSON.";
  } else if (error.type === "entity.too.large") {
    message = "Request body is too large.";
  } else if (status >= 500) {
    message = "An unexpected server error occurred.";
  }

  // Avoid logging the error object: request-parser errors can carry raw bodies.
  if (status >= 500) {
    console.error("API request failed", {
      method: req.method,
      path: req.path,
      status,
      errorName: error.name,
      errorCode: error.code,
    });
  }

  // Keep the existing CommunityLink API error response format.
  return res.status(status).json({
    success: false,
    message,
    ...(error.details ? { details: error.details } : {}),
  });
}

export class RequestError extends Error {}

function translateDatabaseError(error) {
  if (error.name === "ValidationError") {
    return {
      status: 400,
      body: {
        error: "Validation failed",
        details: Object.values(error.errors).map(field => field.message)
      }
    };
  }
  if (error.name === "CastError") {
    return { status: 400, body: { error: `Invalid value for ${error.path}` } };
  }
  if (error.code === 11000) {
    if (error.keyPattern?.email) {
      return { status: 409, body: { error: "This email is already registered" } };
    }
    const message = error.keyPattern?.name
      ? "An author with this name already exists"
      : "A book with this title and author already exists";
    return { status: 409, body: { error: message } };
  }
  return null;
}

export function handleError(error, req, res, next) {
  if (res.headersSent) return next(error);
  if (error.type === "entity.parse.failed") {
    return res.status(400).json({ error: "Invalid JSON in request body" });
  }
  if (error instanceof RequestError || error instanceof URIError) {
    return res.status(400).json({ error: error.message });
  }

  const response = translateDatabaseError(error);
  if (response) return res.status(response.status).json(response.body);

  console.error("Server error:", error.message);
  return res.status(500).json({ error: "Something went wrong" });
}

export function unauthorized(res, message = "Authentication required") {
  return res.set("WWW-Authenticate", "Bearer").status(401).json({ error: message });
}

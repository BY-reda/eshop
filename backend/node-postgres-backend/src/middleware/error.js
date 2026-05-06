export function notFound(req, res) {
  res.status(404).json({ error: "Route not found" });
}

export function errorHandler(error, req, res, next) {
  console.error(error);

  if (error.name === "ZodError") {
    return res.status(400).json({ error: "Validation failed", issues: error.flatten() });
  }

  if (error.code === "23505") {
    return res.status(409).json({ error: "Duplicate value" });
  }

  if (error.code === "23503") {
    return res.status(400).json({ error: "Related record not found" });
  }

  // Custom statusCode thrown by application logic (e.g. 422 out-of-stock)
  if (error.statusCode) {
    return res.status(error.statusCode).json({ error: error.message });
  }

  res.status(500).json({ error: "Internal server error" });
}

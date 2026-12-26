module.exports = (app) => {
  app.use((req, res, next) => {
    // this middleware runs whenever requested page is not available
    res.status(404).json({ message: "This route does not exist" });
  });

  app.use((err, req, res, next) => {
    // errors caused by the request itself are not server errors
    if (!res.headersSent) {
      if (err.name === "ValidationError" || err.name === "CastError") {
        return res.status(400).json({ message: err.message });
      }
      if (err.code === 11000) {
        return res.status(400).json({ message: "This value already exists" });
      }
      // malformed or too large JSON bodies
      if (err.expose && err.status >= 400 && err.status < 500) {
        return res.status(err.status).json({ message: err.message });
      }
    }

    // whenever you call next(err), this middleware will handle the error
    // always logs the error
    console.error("ERROR", req.method, req.path, err);

    // only render if the error ocurred before sending the response
    if (!res.headersSent) {
      res
        .status(500)
        .json({
          message: "Internal server error. Check the server console",
        });
    }
  });
};

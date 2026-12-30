// Takes a schema and returns a middleware that checks req.body against it
function validate(schema) {
  return (req, res, next) => {
    if (!req.body) {
      return res.status(400).json({ error: "Empty request body" });
    }

    const result = schema.safeParse(req.body);

    if (!result.success) {
      // send only the first problem
      return res.status(400).json({ error: result.error.issues[0].message });
    }

    req.body = result.data; // the checked and cleaned input
    next();
  };
}

module.exports = validate;

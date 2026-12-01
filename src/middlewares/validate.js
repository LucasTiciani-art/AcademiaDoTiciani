function validate(schema) {
  return (req, res, next) => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      const err = new (require('../utils/AppError'))(
        'Dados inválidos',
        422,
        result.error.issues.map(issue => ({ field: issue.path.join('.'), message: issue.message }))
      );
      return next(err);
    }
    req.body = result.data;
    next();
  };
}

module.exports = validate;

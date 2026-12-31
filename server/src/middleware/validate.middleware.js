// Lightweight middleware to enforce required fields in req.body
export const requireFields = (...fields) => (req, res, next) => {
  const body = req.body || {};
  const missing = fields.filter((field) => {
    const value = body[field];
    return value === undefined || value === null || (typeof value === 'string' && value.trim() === '');
  });

  if (missing.length > 0) {
    return res.status(400).json({
      success: false,
      message: `Missing required field(s): ${missing.join(', ')}`,
    });
  }

  return next();
};
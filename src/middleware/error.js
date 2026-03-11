const notFound = async (req, res) => {
  return res.status(404).json({
    success: false,
    message: `Route not found: ${req.method} ${req.originalUrl}`
  });
};

const errorHandler = async (err, req, res, next) => {
  const statusCode = res.statusCode && res.statusCode !== 200 ? res.statusCode : 500;

  if (err && err.name === 'CastError') {
    return res.status(400).json({ success: false, message: 'Invalid id' });
  }

  if (err && err.code === 11000) {
    const fields = Object.keys(err.keyValue || {});
    const message = fields.length ? `Duplicate value for: ${fields.join(', ')}` : 'Duplicate key error';
    return res.status(409).json({ success: false, message });
  }

  return res.status(statusCode).json({
    success: false,
    message: err && err.message ? err.message : 'Server error'
  });
};

module.exports = { notFound, errorHandler };

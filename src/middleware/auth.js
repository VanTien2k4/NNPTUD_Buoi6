const authMiddleware = async (req, res, next) => {
  try {
    if (String(process.env.AUTH_ENABLED).toLowerCase() !== 'true') {
      return next();
    }

    const apiKey = req.header('x-api-key');
    if (!apiKey || apiKey !== process.env.AUTH_TOKEN) {
      return res.status(401).json({
        success: false,
        message: 'Unauthorized'
      });
    }

    return next();
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = { authMiddleware };

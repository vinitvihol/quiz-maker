const jwt = require('jsonwebtoken');

let warnedDevSecret = false;

function getJwtSecret() {
  const secret = process.env.JWT_SECRET;
  if (secret && secret.trim().length > 0) {
    return secret.trim();
  }
  if (process.env.NODE_ENV === 'production') {
    throw new Error('JWT_SECRET environment variable must be set in production');
  }
  if (!warnedDevSecret) {
    console.warn('Warning: JWT_SECRET is not set. Using ephemeral development fallback secret.');
    warnedDevSecret = true;
  }
  return 'dev-insecure-jwt-secret-change-me';
}

function signToken(user) {
  return jwt.sign(
    {
      sub: user.id,
      email: user.email || null,
      displayName: user.display_name,
      isGuest: Boolean(user.is_guest),
    },
    getJwtSecret(),
    { expiresIn: '7d' }
  );
}

function extractBearerToken(req) {
  const header = req.headers.authorization;
  if (typeof header !== 'string') return null;
  const match = header.match(/^Bearer\s+(.+)$/i);
  return match ? match[1].trim() : null;
}

function optionalAuth(req, _res, next) {
  const token = extractBearerToken(req);
  if (!token) {
    req.user = null;
    return next();
  }
  try {
    const payload = jwt.verify(token, getJwtSecret());
    req.user = {
      id: payload.sub,
      email: payload.email || null,
      displayName: payload.displayName || 'Guest',
      isGuest: Boolean(payload.isGuest),
    };
  } catch {
    req.user = null;
  }
  return next();
}

function requireAuth(req, res, next) {
  const token = extractBearerToken(req);
  if (!token) {
    return res.status(401).json({ error: 'Authentication required' });
  }
  try {
    const payload = jwt.verify(token, getJwtSecret());
    if (!payload || !payload.sub) {
      return res.status(401).json({ error: 'Invalid authentication token' });
    }
    req.user = {
      id: payload.sub,
      email: payload.email || null,
      displayName: payload.displayName || 'Guest',
      isGuest: Boolean(payload.isGuest),
    };
    return next();
  } catch {
    return res.status(401).json({ error: 'Invalid or expired authentication token' });
  }
}

module.exports = {
  getJwtSecret,
  signToken,
  optionalAuth,
  requireAuth,
};

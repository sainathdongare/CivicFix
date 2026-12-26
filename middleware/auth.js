const jwt = require('jsonwebtoken');
const { db } = require('../config/db');

function getJwtSecret() {
  return process.env.JWT_SECRET || 'civicfix-local-dev-secret-change-me';
}

function parseCookies(cookieHeader) {
  const cookies = {};
  if (!cookieHeader) return cookies;
  for (const pair of cookieHeader.split(';')) {
    const idx = pair.indexOf('=');
    if (idx === -1) continue;
    const key = pair.slice(0, idx).trim();
    const val = decodeURIComponent(pair.slice(idx + 1).trim());
    cookies[key] = val;
  }
  return cookies;
}

function extractToken(req) {
  const authHeader = req.headers.authorization || '';
  if (authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7).trim();
  }
  const cookies = parseCookies(req.headers.cookie);
  if (cookies.civicfix_token) {
    return cookies.civicfix_token;
  }
  return null;
}

function signToken(user) {
  return jwt.sign(
    {
      sub: user.id,
      email: user.email,
      role: user.role,
      name: user.name,
    },
    getJwtSecret(),
    { expiresIn: '24h' }
  );
}

function authenticate(req, res, next) {
  const token = extractToken(req);
  if (!token) {
    return res.status(401).json({ error: 'Authentication required. Please log in.' });
  }

  try {
    const payload = jwt.verify(token, getJwtSecret());
    const user = db
      .prepare('SELECT id, name, email, role, neighborhood, created_at FROM users WHERE id = ?')
      .get(payload.sub);

    if (!user) {
      return res.status(401).json({ error: 'Account no longer exists. Please log in again.' });
    }

    req.user = user;
    return next();
  } catch (err) {
    return res.status(401).json({ error: 'Invalid or expired session. Please log in again.' });
  }
}

function optionalAuth(req, _res, next) {
  const token = extractToken(req);
  if (!token) return next();
  try {
    const payload = jwt.verify(token, getJwtSecret());
    const user = db
      .prepare('SELECT id, name, email, role, neighborhood, created_at FROM users WHERE id = ?')
      .get(payload.sub);
    if (user) req.user = user;
  } catch (_err) {
    // Ignore invalid token for optional auth endpoints
  }
  return next();
}

function requireRole(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required.' });
    }
    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        error: 'Access denied. You do not have permission to perform this action.',
      });
    }
    return next();
  };
}

module.exports = {
  signToken,
  authenticate,
  optionalAuth,
  requireRole,
};


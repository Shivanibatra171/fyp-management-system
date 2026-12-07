const jwt = require('jsonwebtoken');
const { User } = require('../models');

// Short-lived per-instance user cache to eliminate redundant User.findById DB round-trips across rapid API calls
const USER_CACHE_TTL_MS = 20 * 1000;
const USER_CACHE_MAX_ENTRIES = 500;
const userCache = new Map();

const getCachedUser = (userId) => {
  const entry = userCache.get(userId);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    userCache.delete(userId);
    return null;
  }
  return entry.user;
};

const setCachedUser = (userId, user) => {
  if (userCache.size >= USER_CACHE_MAX_ENTRIES) {
    const oldestKey = userCache.keys().next().value;
    if (oldestKey) userCache.delete(oldestKey);
  }
  userCache.set(userId, { user, expiresAt: Date.now() + USER_CACHE_TTL_MS });
};

const invalidateUserCache = (userId) => {
  if (userId) userCache.delete(String(userId));
};

// Protect routes - JWT verification
const protect = async (req, res, next) => {
  let token;

  if (
    req.headers.authorization &&
    req.headers.authorization.startsWith('Bearer')
  ) {
    token = req.headers.authorization.split(' ')[1];
  }

  if (!token) {
    return res.status(401).json({
      success: false,
      message: 'Access denied. No authentication token provided.',
    });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const cacheKey = String(decoded.id);

    let user = getCachedUser(cacheKey);
    if (!user) {
      const dbUser = await User.findById(decoded.id).select('-password').lean();
      if (!dbUser) {
        return res.status(401).json({
          success: false,
          message: 'The user belonging to this token no longer exists.',
        });
      }
      user = { ...dbUser, id: String(dbUser._id) };
      setCachedUser(cacheKey, user);
    }

    if (!user.isActive) {
      return res.status(403).json({
        success: false,
        message: 'Your account has been deactivated. Please contact administrator.',
      });
    }

    req.user = user;
    next();
  } catch (error) {
    return res.status(401).json({
      success: false,
      message: 'Invalid or expired authentication token.',
    });
  }
};

// Role-based authorization middleware
const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required prior to authorization.',
      });
    }

    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: `Forbidden: Role '${req.user.role}' is not authorized to access this resource. Required role(s): [${roles.join(', ')}]`,
      });
    }

    next();
  };
};

module.exports = {
  protect,
  authorize,
  invalidateUserCache,
};

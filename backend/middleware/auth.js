const jwt = require('jsonwebtoken');
const User = require('../models/User');

const auth = (req, res, next) => {
  const token = req.header('Authorization')?.replace('Bearer ', '');
  if (!token) {
    return res.status(401).json({ error: 'No token' });
  }
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded;
    next();
  } catch (err) {
    res.status(401).json({ error: 'Invalid token' });
  }
};

// Middleware to check specific permissions
const requirePermission = (resource, action) => {
  return async (req, res, next) => {
    try {
      const user = await User.findById(req.user.id);
      if (!user) {
        return res.status(401).json({ error: 'User not found' });
      }

      const hasPermission = await user.hasPermission(resource, action);
      if (!hasPermission) {
        console.log(`Permission denied: user ${req.user.id} lacks ${resource}.${action} permission`);
        return res.status(403).json({ error: 'Insufficient permissions' });
      }

      req.user.fullUser = user; // Attach full user object for further checks
      next();
    } catch (err) {
      console.error('Permission check failed:', err);
      res.status(500).json({ error: 'Permission check failed' });
    }
  };
};

// Middleware to check if user has any of the specified roles
const requireRole = (...roleNames) => {
  return (req, res, next) => {
    try {
      const user = req.user;

      if (!user || !user.role) {
        return res.status(401).json({ error: 'User role not found in token' });
      }

      const userRole = user.role.toLowerCase();
      const requiredRoles = roleNames.map(r => r.toLowerCase());

      if (!requiredRoles.includes(userRole)) {
        return res.status(403).json({ error: 'Insufficient role permissions' });
      }

      next();
    } catch (err) {
      res.status(500).json({ error: 'Role check failed' });
    }
  };
};

// Middleware to check hierarchy level (higher or equal)
const requireHierarchy = (minHierarchy) => {
  return async (req, res, next) => {
    try {
      const user = await User.findById(req.user.id).populate('role');
      if (!user || !user.role) {
        return res.status(401).json({ error: 'User or role not found' });
      }

      if (user.role.hierarchy < minHierarchy) {
        return res.status(403).json({ error: 'Insufficient hierarchy level' });
      }

      req.user.fullUser = user;
      next();
    } catch (err) {
      res.status(500).json({ error: 'Hierarchy check failed' });
    }
  };
};

module.exports = {
  auth,
  requirePermission,
  requireRole,
  requireHierarchy
};
/**
 * Must be used AFTER the protect middleware.
 * Rejects requests from non-SUPER_ADMIN users with 403.
 */
const superAdmin = (req, res, next) => {
  if (req.admin?.role !== 'SUPER_ADMIN') {
    return res.status(403).json({ message: 'Access denied. Super Admin only.' });
  }
  next();
};

module.exports = superAdmin;

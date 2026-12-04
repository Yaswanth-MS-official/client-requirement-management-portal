const { AppError } = require('../utils/apiResponse');

const authorize = (...roles) => (req, res, next) => {
  if (!req.user) {
    return next(new AppError('Authentication required', 401));
  }
  if (!roles.includes(req.user.role)) {
    return next(new AppError(`Role '${req.user.role}' is not permitted to perform this action`, 403));
  }
  next();
};

module.exports = { authorize };

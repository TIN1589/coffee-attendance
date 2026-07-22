const User = require('../models/User');

const getAll = async () =>
  User.find({}).select('-password -refreshToken').lean();

const createUser = async (data) => {
  const user = await User.create(data);
  return user.toSafeObject();
};

const updateUser = async (id, updates) => {
  // Prevent role escalation to admin via this endpoint (admin does it explicitly)
  const allowed = ['name', 'role', 'position', 'isActive'];
  const filtered = Object.fromEntries(
    Object.entries(updates).filter(([k]) => allowed.includes(k))
  );

  const user = await User.findByIdAndUpdate(id, filtered, { new: true, runValidators: true })
    .select('-password -refreshToken');

  if (!user) {
    const err = new Error('User not found');
    err.statusCode = 404;
    throw err;
  }
  return user;
};

/**
 * Dashboard stats: headcount by role/position, active count.
 */
const getDashboardStats = async () => {
  const [total, byRole, byPosition] = await Promise.all([
    User.countDocuments({ isActive: true }),
    User.aggregate([
      { $match: { isActive: true } },
      { $group: { _id: '$role', count: { $sum: 1 } } },
    ]),
    User.aggregate([
      { $match: { isActive: true } },
      { $group: { _id: '$position', count: { $sum: 1 } } },
    ]),
  ]);
  return { total, byRole, byPosition };
};

module.exports = { getAll, createUser, updateUser, getDashboardStats };

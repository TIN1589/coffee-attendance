const userService = require('../services/userService');

const getUsers = async (req, res, next) => {
  try {
    const users = await userService.getAll();
    res.json({ success: true, users });
  } catch (err) {
    next(err);
  }
};

const createUser = async (req, res, next) => {
  try {
    const user = await userService.createUser(req.body);
    res.status(201).json({ success: true, user });
  } catch (err) {
    next(err);
  }
};

const updateUser = async (req, res, next) => {
  try {
    const user = await userService.updateUser(req.params.id, req.body);
    res.json({ success: true, user });
  } catch (err) {
    next(err);
  }
};

const getDashboardStats = async (req, res, next) => {
  try {
    const stats = await userService.getDashboardStats();
    res.json({ success: true, stats });
  } catch (err) {
    next(err);
  }
};

module.exports = { getUsers, createUser, updateUser, getDashboardStats };

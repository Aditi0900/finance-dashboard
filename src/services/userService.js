const userModel = require('../models/userModel');

function listUsers(query) {
  return userModel.listUsers(query);
}

function getUser(id) {
  const user = userModel.findById(id);
  if (!user) {
    const err = new Error('User not found');
    err.status = 404;
    throw err;
  }
  return user;
}

function updateUser(id, fields, requestingUser) {
  // Non-admins can only update their own profile (name only)
  if (requestingUser.role !== 'admin') {
    if (requestingUser.id !== Number(id)) {
      const err = new Error('Access denied');
      err.status = 403;
      throw err;
    }
    // Strip privileged fields for non-admins
    delete fields.role;
    delete fields.status;
  }

  const user = userModel.findById(id);
  if (!user) {
    const err = new Error('User not found');
    err.status = 404;
    throw err;
  }

  return userModel.updateUser(id, fields);
}

module.exports = { listUsers, getUser, updateUser };

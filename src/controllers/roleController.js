const mongoose = require('mongoose');
const Role = require('../models/Role');
const User = require('../models/User');

const parsePaging = (query) => {
  const page = Math.max(parseInt(query.page || '1', 10), 1);
  const limit = Math.min(Math.max(parseInt(query.limit || '10', 10), 1), 100);
  const sortBy = String(query.sortBy || 'createdAt');
  const order = String(query.order || 'desc').toLowerCase() === 'asc' ? 1 : -1;
  return { page, limit, sort: { [sortBy]: order } };
};

exports.createRole = async (req, res, next) => {
  try {
    const { name, description } = req.body || {};
    if (!name || typeof name !== 'string') {
      return res.status(400).json({ success: false, message: 'name is required' });
    }

    const role = await Role.create({ name, description });
    console.log(`Role created: ${role._id}`);
    return res.status(201).json({ success: true, message: 'Role created', data: role });
  } catch (error) {
    return next(error);
  }
};

exports.getRoles = async (req, res, next) => {
  try {
    const { page, limit, sort } = parsePaging(req.query || {});
    const filter = {};

    const [items, total] = await Promise.all([
      Role.find(filter).sort(sort).skip((page - 1) * limit).limit(limit),
      Role.countDocuments(filter)
    ]);

    return res.status(200).json({
      success: true,
      message: 'Roles fetched',
      data: items,
      meta: { page, limit, total }
    });
  } catch (error) {
    return next(error);
  }
};

exports.getRoleById = async (req, res, next) => {
  try {
    const role = await Role.findById(req.params.id);
    if (!role) {
      return res.status(404).json({ success: false, message: 'Role not found' });
    }
    return res.status(200).json({ success: true, message: 'Role fetched', data: role });
  } catch (error) {
    return next(error);
  }
};

exports.updateRole = async (req, res, next) => {
  try {
    const role = await Role.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true
    });

    if (!role) {
      return res.status(404).json({ success: false, message: 'Role not found' });
    }

    console.log(`Role updated: ${role._id}`);
    return res.status(200).json({ success: true, message: 'Role updated', data: role });
  } catch (error) {
    return next(error);
  }
};

exports.deleteRole = async (req, res, next) => {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const role = await Role.findById(req.params.id).session(session);
    if (!role) {
      await session.abortTransaction();
      session.endSession();
      return res.status(404).json({ success: false, message: 'Role not found' });
    }

    role.isDeleted = true;
    await role.save({ session });

    await User.updateMany({ role: role._id }, { isDeleted: true }, { session });

    await session.commitTransaction();
    session.endSession();

    console.log(`Role soft-deleted: ${role._id}`);
    return res.status(200).json({ success: true, message: 'Role deleted', data: {} });
  } catch (error) {
    await session.abortTransaction();
    session.endSession();
    return next(error);
  }
};

exports.getUsersByRole = async (req, res, next) => {
  try {
    const roleId = req.params.id;
    const role = await Role.findById(roleId);
    if (!role) {
      return res.status(404).json({ success: false, message: 'Role not found' });
    }

    const { page, limit, sort } = parsePaging(req.query || {});

    const filter = { role: roleId };
    const [items, total] = await Promise.all([
      User.find(filter).sort(sort).skip((page - 1) * limit).limit(limit).populate('role', 'name'),
      User.countDocuments(filter)
    ]);

    return res.status(200).json({
      success: true,
      message: 'Users fetched',
      data: items,
      meta: { page, limit, total }
    });
  } catch (error) {
    return next(error);
  }
};

const User = require('../models/User');

const parsePaging = (query) => {
  const page = Math.max(parseInt(query.page || '1', 10), 1);
  const limit = Math.min(Math.max(parseInt(query.limit || '10', 10), 1), 100);
  const sortBy = String(query.sortBy || 'createdAt');
  const order = String(query.order || 'desc').toLowerCase() === 'asc' ? 1 : -1;
  return { page, limit, sort: { [sortBy]: order } };
};

exports.createUser = async (req, res, next) => {
  try {
    const { username, password, email } = req.body || {};
    if (!username || typeof username !== 'string') {
      return res.status(400).json({ success: false, message: 'username is required' });
    }
    if (!password || typeof password !== 'string') {
      return res.status(400).json({ success: false, message: 'password is required' });
    }
    if (!email || typeof email !== 'string') {
      return res.status(400).json({ success: false, message: 'email is required' });
    }

    const user = await User.create(req.body);
    console.log(`User created: ${user._id}`);
    return res.status(201).json({ success: true, message: 'User created', data: user });
  } catch (error) {
    return next(error);
  }
};

exports.getUsers = async (req, res, next) => {
  try {
    const { page, limit, sort } = parsePaging(req.query || {});

    const filter = {};
    if (req.query && req.query.username) {
      filter.username = { $regex: String(req.query.username), $options: 'i' };
    }

    const [items, total] = await Promise.all([
      User.find(filter)
        .sort(sort)
        .skip((page - 1) * limit)
        .limit(limit)
        .populate('role', 'name'),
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

exports.getUserById = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id).populate('role', 'name');
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }
    return res.status(200).json({ success: true, message: 'User fetched', data: user });
  } catch (error) {
    return next(error);
  }
};

exports.updateUser = async (req, res, next) => {
  try {
    const user = await User.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true
    }).populate('role', 'name');

    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    console.log(`User updated: ${user._id}`);
    return res.status(200).json({ success: true, message: 'User updated', data: user });
  } catch (error) {
    return next(error);
  }
};

exports.deleteUser = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    user.isDeleted = true;
    await user.save();
    console.log(`User soft-deleted: ${user._id}`);
    return res.status(200).json({ success: true, message: 'User deleted', data: {} });
  } catch (error) {
    return next(error);
  }
};

exports.enableUser = async (req, res, next) => {
  try {
    const { email, username } = req.body || {};
    if (!email || !username) {
      return res.status(400).json({
        success: false,
        message: 'email and username are required'
      });
    }

    const user = await User.findOne({
      email: String(email).toLowerCase(),
      username: String(username)
    });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found or credentials do not match'
      });
    }

    user.status = true;
    await user.save();
    console.log(`User enabled: ${user._id}`);

    return res.status(200).json({
      success: true,
      message: 'User enabled',
      data: user
    });
  } catch (error) {
    return next(error);
  }
};

exports.disableUser = async (req, res, next) => {
  try {
    const { email, username } = req.body || {};
    if (!email || !username) {
      return res.status(400).json({
        success: false,
        message: 'email and username are required'
      });
    }

    const user = await User.findOne({
      email: String(email).toLowerCase(),
      username: String(username)
    });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found or credentials do not match'
      });
    }

    user.status = false;
    await user.save();
    console.log(`User disabled: ${user._id}`);

    return res.status(200).json({
      success: true,
      message: 'User disabled',
      data: user
    });
  } catch (error) {
    return next(error);
  }
};

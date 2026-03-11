const express = require('express');
const {
  createRole,
  getRoles,
  getRoleById,
  updateRole,
  deleteRole,
  getUsersByRole
} = require('../controllers/roleController');
const { authMiddleware } = require('../middleware/auth');

const router = express.Router();

router.use(authMiddleware);

router.route('/').post(createRole).get(getRoles);
router.route('/:id').get(getRoleById).put(updateRole).delete(deleteRole);
router.route('/:id/users').get(getUsersByRole);

module.exports = router;

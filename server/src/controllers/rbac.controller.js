import crypto from 'crypto';
import mongoose from 'mongoose';
import { getUserModel } from '../models/tenant/User.model.js';

const ALLOWED_ROLES = ['owner', 'admin', 'member', 'viewer'];
const ALLOWED_STATUSES = ['active', 'invited', 'suspended'];

const hashPassword = (password) => {
  const salt = crypto.randomBytes(16).toString('hex');
  const derivedKey = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derivedKey}`;
};

const ensureTenantDb = (req, res) => {
  if (!req.tenantDb) {
    res.status(400).json({
      success: false,
      message: 'Tenant database connection (req.tenantDb) is missing',
    });
    return null;
  }
  return getUserModel(req.tenantDb);
};

// Simple role guard middleware for owner/admin endpoints
export const requireRole = (...allowedRoles) => (req, res, next) => {
  const userRole = req.user?.role;
  if (!userRole || !allowedRoles.includes(userRole)) {
    return res.status(403).json({
      success: false,
      message: `Access denied. Required role: ${allowedRoles.join(' or ')}`,
    });
  }
  next();
};

// GET /api/rbac/users
export const listTenantUsers = async (req, res, next) => {
  try {
    const User = ensureTenantDb(req, res);
    if (!User) return;

    const users = await User.find()
      .select('-passwordHash')
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: users.length,
      data: users,
    });
  } catch (error) {
    next(error);
  }
};

// POST /api/rbac/invite
export const inviteUser = async (req, res, next) => {
  try {
    const User = ensureTenantDb(req, res);
    if (!User) return;

    const { name, email, role } = req.body;
    if (!name || !email) {
      return res.status(400).json({
        success: false,
        message: 'name and email are required',
      });
    }

    const assignedRole = role || 'member';
    if (!ALLOWED_ROLES.includes(assignedRole)) {
      return res.status(400).json({
        success: false,
        message: `Invalid role. Must be one of: ${ALLOWED_ROLES.join(', ')}`,
      });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const existing = await User.findOne({ email: normalizedEmail });
    if (existing) {
      return res.status(409).json({
        success: false,
        message: 'User with this email already exists in this tenant',
      });
    }

    // Generate a one-time temporary password (in production, email a reset link)
    const tempPassword = crypto.randomBytes(8).toString('hex');

    const user = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      passwordHash: hashPassword(tempPassword),
      role: assignedRole,
      status: 'invited',
    });

    return res.status(201).json({
      success: true,
      data: {
        user: {
          id: user._id,
          name: user.name,
          email: user.email,
          role: user.role,
          status: user.status,
        },
        tempPassword,
      },
    });
  } catch (error) {
    next(error);
  }
};

// PATCH /api/rbac/users/:id/role
export const updateUserRole = async (req, res, next) => {
  try {
    const User = ensureTenantDb(req, res);
    if (!User) return;

    const { id } = req.params;
    const { role, status } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid user ID format',
      });
    }

    const updates = {};
    if (role !== undefined) {
      if (!ALLOWED_ROLES.includes(role)) {
        return res.status(400).json({
          success: false,
          message: `Invalid role. Must be one of: ${ALLOWED_ROLES.join(', ')}`,
        });
      }
      updates.role = role;
    }

    if (status !== undefined) {
      if (!ALLOWED_STATUSES.includes(status)) {
        return res.status(400).json({
          success: false,
          message: `Invalid status. Must be one of: ${ALLOWED_STATUSES.join(', ')}`,
        });
      }
      updates.status = status;
    }

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Provide at least role or status to update',
      });
    }

    const updatedUser = await User.findByIdAndUpdate(
      id,
      { $set: updates },
      { new: true, runValidators: true }
    ).select('-passwordHash');

    if (!updatedUser) {
      return res.status(404).json({
        success: false,
        message: 'User not found in this tenant workspace',
      });
    }

    return res.status(200).json({
      success: true,
      data: updatedUser,
    });
  } catch (error) {
    next(error);
  }
};
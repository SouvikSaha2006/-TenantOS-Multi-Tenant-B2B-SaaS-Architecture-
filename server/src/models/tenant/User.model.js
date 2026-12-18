import mongoose from 'mongoose';

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    passwordHash: {
      type: String,
      required: true,
    },
    role: {
      type: String,
      enum: ['owner', 'admin', 'member', 'viewer'],
      default: 'member',
    },
    status: {
      type: String,
      enum: ['active', 'invited', 'suspended'],
      default: 'active',
    },
  },
  { timestamps: true }
);

// Bind schema dynamically to the active tenant's isolated MongoDB connection
export const getUserModel = (tenantDb) => {
  if (!tenantDb) {
    throw new Error('tenantDb connection is required to get User model');
  }
  return tenantDb.models.User || tenantDb.model('User', userSchema);
};
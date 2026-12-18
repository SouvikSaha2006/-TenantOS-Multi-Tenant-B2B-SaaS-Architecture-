import mongoose from 'mongoose';

const projectSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    description: {
      type: String,
      default: '',
      trim: true,
    },
    status: {
      type: String,
      enum: ['active', 'archived', 'completed'],
      default: 'active',
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
  },
  { timestamps: true }
);

// Bind schema dynamically to the active tenant's isolated MongoDB connection
export const getProjectModel = (tenantDb) => {
  if (!tenantDb) {
    throw new Error('tenantDb connection is required to get Project model');
  }
  return tenantDb.models.Project || tenantDb.model('Project', projectSchema);
};
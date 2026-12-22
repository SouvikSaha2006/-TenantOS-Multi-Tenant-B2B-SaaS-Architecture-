import mongoose from 'mongoose';

const auditLogSchema = new mongoose.Schema(
  {
    actorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    action: {
      type: String,
      required: true,
      trim: true,
    },
    resource: {
      type: String,
      required: true,
      trim: true,
    },
    metadata: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
  },
  { timestamps: true }
);

// Bind schema dynamically to the active tenant's isolated MongoDB connection
export const getAuditLogModel = (tenantDb) => {
  if (!tenantDb) {
    throw new Error('tenantDb connection is required to get AuditLog model');
  }
  return tenantDb.models.AuditLog || tenantDb.model('AuditLog', auditLogSchema);
};

// Reusable helper for recording audit events from any controller
export const recordAuditLog = async (tenantDb, { actorId, action, resource, metadata = {} }) => {
  if (!tenantDb || !actorId) return null;
  const AuditLog = getAuditLogModel(tenantDb);
  return AuditLog.create({ actorId, action, resource, metadata });
};
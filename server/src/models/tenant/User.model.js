import mongoose from 'mongoose';

const featureFlagsSchema = new mongoose.Schema(
    {
        betaDashboard: {
            type: Boolean,
            default: false,
        },
        billingAccess: {
            type: Boolean,
            default: false,
        },
    },
    { _id: false }
);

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
        // Stores system role slugs (owner/admin/manager/member/viewer) or custom role slugs
        role: {
            type: String,
            required: true,
            lowercase: true,
            trim: true,
            default: 'viewer',
        },
        roleRef: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Role',
            default: null,
        },
        featureFlags: {
            type: featureFlagsSchema,
            default: () => ({}),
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
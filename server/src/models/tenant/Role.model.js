import mongoose from 'mongoose';
import { ALLOWED_RESOURCES, ALLOWED_ACTIONS } from '../../config/permissions.js';

const permissionEntrySchema = new mongoose.Schema(
    {
        resource: {
            type: String,
            required: true,
            lowercase: true,
            trim: true,
            enum: ALLOWED_RESOURCES,
        },
        actions: {
            type: [
                {
                    type: String,
                    lowercase: true,
                    trim: true,
                    enum: ALLOWED_ACTIONS,
                },
            ],
            validate: {
                validator: (arr) => Array.isArray(arr) && arr.length > 0,
                message: 'At least one action is required per permission entry',
            },
        },
    },
    { _id: false }
);

const roleSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: true,
            trim: true,
        },
        slug: {
            type: String,
            required: true,
            unique: true,
            lowercase: true,
            trim: true,
            match: [/^[a-z0-9-]+$/, 'Role slug may only contain lowercase letters, numbers, and hyphens'],
        },
        description: {
            type: String,
            default: '',
            trim: true,
        },
        permissions: {
            type: [permissionEntrySchema],
            default: [],
        },
        isSystem: {
            type: Boolean,
            default: false,
        },
    },
    { timestamps: true }
);

// Bind schema dynamically to the active tenant's isolated MongoDB connection
export const getRoleModel = (tenantDb) => {
    if (!tenantDb) {
        throw new Error('tenantDb connection is required to get Role model');
    }
    return tenantDb.models.Role || tenantDb.model('Role', roleSchema);
};
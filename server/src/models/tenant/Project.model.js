import mongoose from 'mongoose';

const projectSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: [true, 'Project name is required'],
            trim: true,
            minlength: 2,
            maxlength: 120,
        },
        description: {
            type: String,
            default: '',
            trim: true,
            maxlength: 1000,
        },
        status: {
            type: String,
            enum: ['active', 'archived', 'completed'],
            default: 'active',
            index: true,
        },
        createdBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: [true, 'createdBy user reference is required'],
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

export default projectSchema;
import mongoose from 'mongoose';

const userSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: [true, 'User name is required'],
            trim: true,
            minlength: 2,
            maxlength: 100,
        },
        email: {
            type: String,
            required: [true, 'Email is required'],
            unique: true,
            lowercase: true,
            trim: true,
            index: true,
        },
        passwordHash: {
            type: String,
            required: [true, 'Password hash is required'],
            select: false,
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

userSchema.methods.toSafeObject = function () {
    return {
        id: this._id,
        name: this.name,
        email: this.email,
        role: this.role,
        status: this.status,
        createdAt: this.createdAt,
    };
};

// Bind schema dynamically to the active tenant's isolated MongoDB connection
export const getUserModel = (tenantDb) => {
    if (!tenantDb) {
        throw new Error('tenantDb connection is required to get User model');
    }
    return tenantDb.models.User || tenantDb.model('User', userSchema);
};

export default userSchema;
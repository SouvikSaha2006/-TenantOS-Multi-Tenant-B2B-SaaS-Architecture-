import mongoose from 'mongoose';
import { getMasterDb } from '../../config/masterDb.js';

const SUBDOMAIN_REGEX = /^[a-z0-9](?:[a-z0-9-]{1,61}[a-z0-9])?$/;
const HEX_COLOR_REGEX = /^#([0-9A-Fa-f]{3}|[0-9A-Fa-f]{6})$/;

const brandingSchema = new mongoose.Schema(
    {
        primaryColor: {
            type: String,
            default: '#2563EB',
            match: [HEX_COLOR_REGEX, 'primaryColor must be a valid hex color'],
        },
        secondaryColor: {
            type: String,
            default: '#1E293B',
            match: [HEX_COLOR_REGEX, 'secondaryColor must be a valid hex color'],
        },
        logoUrl: {
            type: String,
            default: '',
            trim: true,
        },
        faviconUrl: {
            type: String,
            default: '',
            trim: true,
        },
    },
    { _id: false }
);

const tenantSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: [true, 'Tenant name is required'],
            trim: true,
            minlength: 2,
            maxlength: 100,
        },
        subdomain: {
            type: String,
            required: [true, 'Subdomain is required'],
            unique: true,
            lowercase: true,
            trim: true,
            index: true,
            match: [
                SUBDOMAIN_REGEX,
                'Subdomain must be 3-63 lowercase alphanumeric characters or hyphens',
            ],
        },
        dbUri: {
            type: String,
            required: [true, 'Tenant database URI is required'],
            trim: true,
            select: false,
        },
        status: {
            type: String,
            enum: ['active', 'suspended', 'pending'],
            default: 'active',
            index: true,
        },
        branding: {
            type: brandingSchema,
            default: () => ({}),
        },
        billing: {
            stripeCustomerId: {
                type: String,
                default: null,
            },
            stripeSubscriptionId: {
                type: String,
                default: null,
            },
            plan: {
                type: String,
                enum: ['free', 'pro', 'enterprise'],
                default: 'free',
            },
        },
    },
    {
        timestamps: true,
    }
);

tenantSchema.methods.toPublicConfig = function () {
    return {
        id: this._id,
        name: this.name,
        subdomain: this.subdomain,
        status: this.status,
        branding: this.branding,
    };
};

export const getTenantModel = () => {
    const masterDb = getMasterDb();
    return masterDb.models.Tenant || masterDb.model('Tenant', tenantSchema);
};

export default tenantSchema;
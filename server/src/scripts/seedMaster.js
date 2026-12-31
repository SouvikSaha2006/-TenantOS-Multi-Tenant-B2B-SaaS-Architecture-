import 'dotenv/config';
import { connectMasterDb, closeMasterDb } from '../config/masterDb.js';
import { getTenantModel } from '../models/master/Tenant.model.js';

const DEMO_TENANTS = [
    {
        name: 'Crestline Cloud',
        subdomain: 'crestline',
        dbUri: 'mongodb://127.0.0.1:27017/tenantos_crestline',
        status: 'active',
        branding: {
            primaryColor: '#2563EB',
            secondaryColor: '#1E293B',
            logoUrl: 'https://placehold.co/180x48/2563EB/FFFFFF?text=Crestline+Cloud',
            faviconUrl: '',
        },
        billing: {
            plan: 'pro',
        },
    },
    {
        name: 'Verdant Labs',
        subdomain: 'verdant',
        dbUri: 'mongodb://127.0.0.1:27017/tenantos_verdant',
        status: 'active',
        branding: {
            primaryColor: '#10B981',
            secondaryColor: '#064E3B',
            logoUrl: 'https://placehold.co/180x48/10B981/FFFFFF?text=Verdant+Labs',
            faviconUrl: '',
        },
        billing: {
            plan: 'enterprise',
        },
    },
];

const seedMaster = async () => {
    try {
        await connectMasterDb();
        const Tenant = getTenantModel();

        for (const tenantData of DEMO_TENANTS) {
            const tenant = await Tenant.findOneAndUpdate(
                { subdomain: tenantData.subdomain },
                { $set: tenantData },
                { upsert: true, new: true, runValidators: true }
            );
            console.log(`Seeded tenant: ${tenant.name} (${tenant.subdomain})`);
        }

        console.log('Master DB seeding complete.');
    } catch (error) {
        console.error('Master DB seeding failed:', error.message);
        process.exitCode = 1;
    } finally {
        await closeMasterDb();
    }
};

seedMaster();
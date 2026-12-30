import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { connectMasterDb, closeMasterDb } from '../config/masterDb.js';
import { getTenantModel } from '../models/master/Tenant.model.js';
import { getTenantConnection, closeAllTenantConnections } from '../config/tenantDbManager.js';
import { SYSTEM_ROLE_TEMPLATES, normalizeRoleSlug } from '../config/permissions.js';
import { getRoleModel } from '../models/tenant/Role.model.js';
import { getUserModel } from '../models/tenant/User.model.js';
import { getProjectModel } from '../models/tenant/Project.model.js';

const DEFAULT_PASSWORD = 'password123';

const tenantSeedData = {
    'company-a': {
        users: [
            {
                name: 'Alice Owner',
                email: 'alice@companya.com',
                role: 'owner',
                featureFlags: { betaDashboard: true, billingAccess: true },
            },
            {
                name: 'Aaron Admin',
                email: 'admin@companya.com',
                role: 'admin',
                featureFlags: { betaDashboard: true, billingAccess: true },
            },
            {
                name: 'Maya Member',
                email: 'member@companya.com',
                role: 'member',
                featureFlags: { betaDashboard: true, billingAccess: false },
            },
            {
                name: 'Bob Viewer',
                email: 'bob@companya.com',
                role: 'viewer',
                featureFlags: { betaDashboard: false, billingAccess: false },
            },
        ],
        projects: [
            {
                name: 'Alpha Cloud Migration',
                description: 'Company A enterprise infrastructure rollout',
                status: 'active',
            },
            {
                name: 'A-Series Billing Portal',
                description: 'Internal invoice tracking for Company A',
                status: 'completed',
            },
        ],
    },
    'company-b': {
        users: [
            {
                name: 'Brian Owner',
                email: 'brian@companyb.com',
                role: 'owner',
                featureFlags: { betaDashboard: true, billingAccess: true },
            },
            {
                name: 'Bella Admin',
                email: 'admin@companyb.com',
                role: 'admin',
                featureFlags: { betaDashboard: true, billingAccess: true },
            },
            {
                name: 'Ben Viewer',
                email: 'viewer@companyb.com',
                role: 'viewer',
                featureFlags: { betaDashboard: false, billingAccess: false },
            },
        ],
        projects: [
            {
                name: 'Beta Analytics Engine',
                description: 'Company B real-time telemetry pipeline',
                status: 'active',
            },
            {
                name: 'B-Labs Mobile App',
                description: 'Customer portal redesign for Company B',
                status: 'active',
            },
        ],
    },
};

const seedTenants = async () => {
    try {
        await connectMasterDb();
        const Tenant = getTenantModel();
        const passwordHash = await bcrypt.hash(DEFAULT_PASSWORD, 10);

        for (const [subdomain, data] of Object.entries(tenantSeedData)) {
            const tenant = await Tenant.findOne({ subdomain }).select('+dbUri');
            if (!tenant) {
                console.warn(`Skipping '${subdomain}': not found in Master DB. Run npm run seed:master first.`);
                continue;
            }

            const tenantDb = await getTenantConnection(tenant.subdomain, tenant.dbUri);
            const Role = getRoleModel(tenantDb);
            const User = getUserModel(tenantDb);
            const Project = getProjectModel(tenantDb);

            const roleMap = {};
            for (const [slug, template] of Object.entries(SYSTEM_ROLE_TEMPLATES)) {
                const roleDoc = await Role.findOneAndUpdate(
                    { slug },
                    {
                        $set: {
                            name: template.name,
                            description: template.description,
                            permissions: template.permissions,
                            isSystem: true,
                        },
                    },
                    { upsert: true, new: true, runValidators: true }
                );
                roleMap[slug] = roleDoc;
            }

            let ownerUser = null;

            for (const u of data.users) {
                const normalizedSlug = normalizeRoleSlug(u.role);
                const roleDoc = roleMap[normalizedSlug];

                const user = await User.findOneAndUpdate(
                    { email: u.email },
                    {
                        $set: {
                            name: u.name,
                            role: u.role,
                            roleRef: roleDoc ? roleDoc._id : null,
                            featureFlags: u.featureFlags,
                            status: 'active',
                            passwordHash,
                        },
                    },
                    { upsert: true, new: true, runValidators: true }
                );
                if (u.role === 'owner') ownerUser = user;
            }

            for (const p of data.projects) {
                await Project.findOneAndUpdate(
                    { name: p.name },
                    {
                        $set: {
                            description: p.description,
                            status: p.status,
                            createdBy: ownerUser._id,
                        },
                    },
                    { upsert: true, new: true, runValidators: true }
                );
            }

            console.log(
                `Seeded [${subdomain}] (${tenantDb.name}): ${Object.keys(roleMap).length} roles, ${data.users.length} users, ${data.projects.length} projects`
            );
        }

        console.log('All tenant databases seeded successfully.');
    } catch (error) {
        console.error('Tenant seeding failed:', error.message);
        process.exitCode = 1;
    } finally {
        await closeAllTenantConnections();
        await closeMasterDb();
    }
};

seedTenants();
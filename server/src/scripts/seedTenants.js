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
    crestline: {
        users: [
            {
                name: 'Souvik',
                email: 'souvik@crestline.io',
                role: 'owner',
                featureFlags: { betaDashboard: true, billingAccess: true },
            },
            {
                name: 'Syentika',
                email: 'syentika@crestline.io',
                role: 'admin',
                featureFlags: { betaDashboard: true, billingAccess: true },
            },
            {
                name: 'Divya',
                email: 'divya@crestline.io',
                role: 'member',
                featureFlags: { betaDashboard: true, billingAccess: false },
            },
            {
                name: 'Guest Viewer',
                email: 'viewer@crestline.io',
                role: 'viewer',
                featureFlags: { betaDashboard: false, billingAccess: false },
            },
        ],
        projects: [
            {
                name: 'Zero-Trust Edge Rollout',
                description: 'Crestline Cloud regional API gateway and WAF deployment',
                status: 'active',
            },
            {
                name: 'Metered Invoice Portal',
                description: 'Automated usage billing reconciliation for Crestline Cloud customers',
                status: 'completed',
            },
            {
                name: 'SOC2 Audit Readiness',
                description: 'Tenant data segregation verification and access control logs',
                status: 'active',
            },
        ],
    },
    verdant: {
        users: [
            {
                name: 'Syentika',
                email: 'syentika@verdantlabs.io',
                role: 'owner',
                featureFlags: { betaDashboard: true, billingAccess: true },
            },
            {
                name: 'Divya',
                email: 'divya@verdantlabs.io',
                role: 'admin',
                featureFlags: { betaDashboard: true, billingAccess: true },
            },
            {
                name: 'Souvik',
                email: 'souvik@verdantlabs.io',
                role: 'viewer',
                featureFlags: { betaDashboard: false, billingAccess: false },
            },
        ],
        projects: [
            {
                name: 'Real-Time Telemetry Pipeline',
                description: 'Verdant Labs streaming metrics collector and SLA alerting',
                status: 'active',
            },
            {
                name: 'Partner Portal Redesign',
                description: 'White-labeled mobile and web console for Verdant Labs partners',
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
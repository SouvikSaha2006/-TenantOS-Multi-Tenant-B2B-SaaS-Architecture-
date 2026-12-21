import 'dotenv/config';
import crypto from 'crypto';
import mongoose from 'mongoose';
import { getUserModel } from '../models/tenant/User.model.js';
import { getProjectModel } from '../models/tenant/Project.model.js';

// Matches the scrypt hashing logic in auth.controller.js
const hashPassword = (password) => {
  const salt = crypto.randomBytes(16).toString('hex');
  const derivedKey = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derivedKey}`;
};

const tenantSeeds = [
  {
    subdomain: 'company-a',
    dbUri: process.env.TENANT_A_DB_URI || 'mongodb://127.0.0.1:27017/tenantos_company_a',
    users: [
      {
        name: 'Alice Admin',
        email: 'alice@company-a.test',
        password: 'Password123!',
        role: 'owner',
      },
      {
        name: 'Aaron Member',
        email: 'aaron@company-a.test',
        password: 'Password123!',
        role: 'member',
      },
    ],
    projects: [
      { name: 'Company A - Core Launch', description: 'Private roadmap for Company A', status: 'active' },
      { name: 'Company A - Q4 Audit', description: 'Internal compliance tracking', status: 'completed' },
    ],
  },
  {
    subdomain: 'company-b',
    dbUri: process.env.TENANT_B_DB_URI || 'mongodb://127.0.0.1:27017/tenantos_company_b',
    users: [
      {
        name: 'Bob Admin',
        email: 'bob@company-b.test',
        password: 'Password123!',
        role: 'owner',
      },
      {
        name: 'Bella Viewer',
        email: 'bella@company-b.test',
        password: 'Password123!',
        role: 'viewer',
      },
    ],
    projects: [
      { name: 'Company B - Analytics v2', description: 'Strictly isolated for Company B', status: 'active' },
    ],
  },
];

const seedUsersAndProjects = async () => {
  for (const tenant of tenantSeeds) {
    let conn;
    try {
      conn = await mongoose.createConnection(tenant.dbUri).asPromise();
      const User = getUserModel(conn);
      const Project = getProjectModel(conn);

      let ownerUser = null;
      for (const u of tenant.users) {
        const userDoc = await User.findOneAndUpdate(
          { email: u.email },
          {
            $set: {
              name: u.name,
              email: u.email,
              passwordHash: hashPassword(u.password),
              role: u.role,
              status: 'active',
            },
          },
          { upsert: true, new: true, runValidators: true }
        );
        if (u.role === 'owner') ownerUser = userDoc;
        console.log(`[${tenant.subdomain}] Seeded user: ${userDoc.email} (${userDoc.role})`);
      }

      for (const p of tenant.projects) {
        const projDoc = await Project.findOneAndUpdate(
          { name: p.name },
          {
            $set: {
              name: p.name,
              description: p.description,
              status: p.status,
              createdBy: ownerUser._id,
            },
          },
          { upsert: true, new: true, runValidators: true }
        );
        console.log(`[${tenant.subdomain}] Seeded project: ${projDoc.name}`);
      }
    } catch (error) {
      console.error(`[${tenant.subdomain}] Seed error:`, error.message);
      process.exitCode = 1;
    } finally {
      if (conn) await conn.close();
    }
  }

  console.log('Multi-tenant user and project seeding complete.');
};

seedUsersAndProjects();
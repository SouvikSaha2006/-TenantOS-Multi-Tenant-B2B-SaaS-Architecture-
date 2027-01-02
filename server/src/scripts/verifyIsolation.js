import 'dotenv/config';
import mongoose from 'mongoose';
import { getUserModel } from '../models/tenant/User.model.js';
import { getProjectModel } from '../models/tenant/Project.model.js';

const TENANT_A_URI = process.env.TENANT_A_DB_URI || 'mongodb://127.0.0.1:27017/tenantos_company_a';
const TENANT_B_URI = process.env.TENANT_B_DB_URI || 'mongodb://127.0.0.1:27017/tenantos_company_b';

const assertNoLeak = (label, condition) => {
  if (!condition) {
    throw new Error(`ISOLATION FAILURE: ${label}`);
  }
  console.log(`PASS: ${label}`);
};

const verifyIsolation = async () => {
  let connA;
  let connB;

  try {
    connA = await mongoose.createConnection(TENANT_A_URI).asPromise();
    connB = await mongoose.createConnection(TENANT_B_URI).asPromise();

    const UserA = getUserModel(connA);
    const UserB = getUserModel(connB);
    const ProjectA = getProjectModel(connA);
    const ProjectB = getProjectModel(connB);

    const [aEmails, bEmails] = await Promise.all([
      UserA.distinct('email'),
      UserB.distinct('email'),
    ]);

    const leakedUsers = aEmails.filter((email) => bEmails.includes(email));
    assertNoLeak(
      'No duplicate/leaked user emails across company-a and company-b',
      leakedUsers.length === 0
    );

    const [aProjects, bProjects] = await Promise.all([
      ProjectA.distinct('name'),
      ProjectB.distinct('name'),
    ]);

    const leakedProjects = aProjects.filter((name) => bProjects.includes(name));
    assertNoLeak(
      'No overlapping project names across company-a and company-b',
      leakedProjects.length === 0
    );

    console.log('All database isolation checks passed.');
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  } finally {
    if (connA) await connA.close();
    if (connB) await connB.close();
  }
};

verifyIsolation();
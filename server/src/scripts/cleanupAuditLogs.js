import 'dotenv/config';
import mongoose from 'mongoose';
import { getAuditLogModel } from '../models/tenant/AuditLog.model.js';

const RETENTION_DAYS = Number(process.env.AUDIT_RETENTION_DAYS || 90);
const cutoffDate = new Date(Date.now() - RETENTION_DAYS * 24 * 60 * 60 * 1000);

const tenantDbs = [
  {
    subdomain: 'company-a',
    dbUri: process.env.TENANT_A_DB_URI || 'mongodb://127.0.0.1:27017/tenantos_company_a',
  },
  {
    subdomain: 'company-b',
    dbUri: process.env.TENANT_B_DB_URI || 'mongodb://127.0.0.1:27017/tenantos_company_b',
  },
];

const cleanupAuditLogs = async () => {
  console.log(`Cleaning audit logs older than ${RETENTION_DAYS} days (before ${cutoffDate.toISOString()})`);

  for (const tenant of tenantDbs) {
    let conn;
    try {
      conn = await mongoose.createConnection(tenant.dbUri).asPromise();
      const AuditLog = getAuditLogModel(conn);

      const result = await AuditLog.deleteMany({ createdAt: { $lt: cutoffDate } });
      console.log(`[${tenant.subdomain}] Deleted ${result.deletedCount} expired audit log(s).`);
    } catch (error) {
      console.error(`[${tenant.subdomain}] Cleanup failed:`, error.message);
      process.exitCode = 1;
    } finally {
      if (conn) await conn.close();
    }
  }

  console.log('Audit log cleanup finished.');
};

cleanupAuditLogs();
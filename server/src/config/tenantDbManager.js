import mongoose from 'mongoose';

const tenantConnections = new Map();

export const getTenantConnection = async (subdomain, dbUri) => {
    if (!subdomain || !dbUri) {
        throw new Error('subdomain and dbUri are required to resolve a tenant DB connection');
    }

    const existing = tenantConnections.get(subdomain);
    if (existing && existing.readyState === 1) {
        return existing;
    }

    const connection = mongoose.createConnection(dbUri, {
        maxPoolSize: 5,
        serverSelectionTimeoutMS: 5000,
    });

    connection.on('connected', () => {
        console.log(`Tenant DB connected [${subdomain}]: ${connection.name}`);
    });

    connection.on('error', (err) => {
        console.error(`Tenant DB error [${subdomain}]:`, err.message);
    });

    connection.on('disconnected', () => {
        console.warn(`Tenant DB disconnected [${subdomain}]`);
        tenantConnections.delete(subdomain);
    });

    await connection.asPromise();
    tenantConnections.set(subdomain, connection);

    return connection;
};

export const getActiveTenantCount = () => tenantConnections.size;

export const closeAllTenantConnections = async () => {
    const closePromises = [];
    for (const [subdomain, conn] of tenantConnections.entries()) {
        console.log(`Closing Tenant DB [${subdomain}]...`);
        closePromises.push(conn.close());
    }
    await Promise.allSettled(closePromises);
    tenantConnections.clear();
};
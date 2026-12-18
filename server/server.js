import 'dotenv/config';
import app from './src/app.js';
import { connectMasterDb, closeMasterDb } from './src/config/masterDb.js';
import { closeAllTenantConnections } from './src/config/tenantDbManager.js';

const PORT = process.env.PORT || 5000;

let server;

const startServer = async () => {
    try {
        await connectMasterDb();

        server = app.listen(PORT, () => {
            console.log(
                `TenantOS server running in ${process.env.NODE_ENV || 'development'} mode on port ${PORT}`
            );
        });
    } catch (error) {
        console.error('Failed to start TenantOS server:', error.message);
        process.exit(1);
    }
};

const shutdown = async (signal) => {
    console.log(`\nReceived ${signal}. Shutting down gracefully...`);
    const cleanup = async () => {
        await closeAllTenantConnections();
        await closeMasterDb();
        process.exit(0);
    };

    if (server) {
        server.close(cleanup);
    } else {
        await cleanup();
    }
};

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

startServer();
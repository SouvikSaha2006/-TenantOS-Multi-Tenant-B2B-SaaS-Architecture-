import mongoose from 'mongoose';

let masterConnection = null;

export const connectMasterDb = async () => {
    if (masterConnection && masterConnection.readyState === 1) {
        return masterConnection;
    }

    const masterUri = process.env.MASTER_DB_URI;
    if (!masterUri) {
        throw new Error('MASTER_DB_URI is not defined in environment variables');
    }

    masterConnection = mongoose.createConnection(masterUri, {
        maxPoolSize: 10,
        serverSelectionTimeoutMS: 5000,
    });

    masterConnection.on('connected', () => {
        console.log(`Master DB connected: ${masterConnection.name}`);
    });

    masterConnection.on('error', (err) => {
        console.error('Master DB connection error:', err.message);
    });

    masterConnection.on('disconnected', () => {
        console.warn('Master DB disconnected');
    });

    await masterConnection.asPromise();
    return masterConnection;
};

export const getMasterDb = () => {
    if (!masterConnection || masterConnection.readyState !== 1) {
        throw new Error('Master DB is not connected. Call connectMasterDb() first.');
    }
    return masterConnection;
};

export const closeMasterDb = async () => {
    if (masterConnection) {
        await masterConnection.close();
        masterConnection = null;
    }
};
import jwt from 'jsonwebtoken';

const getJwtSecret = () => {
    const secret = process.env.JWT_SECRET;
    if (!secret) {
        throw new Error('JWT_SECRET is not defined in environment variables');
    }
    return secret;
};

export const signTenantToken = ({ userId, tenantId, subdomain, role }) => {
    return jwt.sign(
        {
            sub: String(userId),
            tenantId: String(tenantId),
            subdomain,
            role,
        },
        getJwtSecret(),
        { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
    );
};

export const verifyTenantToken = (token) => {
    return jwt.verify(token, getJwtSecret());
};
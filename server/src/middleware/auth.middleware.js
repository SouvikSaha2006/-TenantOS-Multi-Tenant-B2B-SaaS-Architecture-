import crypto from 'crypto';

const base64UrlDecode = (segment) =>
  JSON.parse(Buffer.from(segment, 'base64url').toString('utf8'));

export const verifyJwt = (token, secret) => {
  const parts = token.split('.');
  if (parts.length !== 3) throw new Error('Malformed token');

  const [headerB64, payloadB64, sigB64] = parts;
  const expectedSig = crypto
    .createHmac('sha256', secret)
    .update(`${headerB64}.${payloadB64}`)
    .digest('base64url');

  const sigBuf = Buffer.from(sigB64);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    throw new Error('Invalid token signature');
  }

  const payload = base64UrlDecode(payloadB64);
  const now = Math.floor(Date.now() / 1000);
  if (payload.exp && now >= payload.exp) {
    throw new Error('Token expired');
  }
  return payload;
};

export const createRequireAuth = (jwtSecret = process.env.JWT_SECRET || 'dev-tenantos-secret') =>
  (req, res, next) => {
    const authHeader = req.headers.authorization || '';
    if (!authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ success: false, message: 'Missing Bearer token' });
    }

    try {
      const payload = verifyJwt(authHeader.slice(7).trim(), jwtSecret);
      const activeTenantId = (req.tenant?._id || req.tenant?.id || '').toString();

      if (activeTenantId && payload.tenantId !== activeTenantId) {
        return res.status(403).json({
          success: false,
          message: 'Token tenantId does not match resolved tenant workspace',
        });
      }

      req.user = {
        userId: payload.userId,
        tenantId: payload.tenantId,
        role: payload.role,
      };
      return next();
    } catch (error) {
      return res.status(401).json({ success: false, message: error.message });
    }
  };
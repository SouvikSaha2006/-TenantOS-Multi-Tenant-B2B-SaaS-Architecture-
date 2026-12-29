import crypto from 'crypto';
import { getUserModel } from '../models/tenant/User.model.js';

// Helper: Hash password using Node's built-in crypto (zero extra dependencies)
export const hashPassword = (password) => {
  const salt = crypto.randomBytes(16).toString('hex');
  const derivedKey = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derivedKey}`;
};

// Helper: Verify password against stored salt:hash
export const verifyPassword = (password, storedHash) => {
  const [salt, key] = storedHash.split(':');
  if (!salt || !key) return false;
  const keyBuffer = Buffer.from(key, 'hex');
  const derivedKey = crypto.scryptSync(password, salt, 64);
  return crypto.timingSafeEqual(keyBuffer, derivedKey);
};

// Helper: Base64URL encode for JWT creation (replace with jsonwebtoken once added to package.json)
const base64UrlEncode = (obj) =>
  Buffer.from(JSON.stringify(obj)).toString('base64url');

const signJwt = (payload, secret, expiresInSeconds = 86400) => {
  const header = { alg: 'HS256', typ: 'JWT' };
  const now = Math.floor(Date.now() / 1000);
  const fullPayload = { ...payload, iat: now, exp: now + expiresInSeconds };

  const headerB64 = base64UrlEncode(header);
  const payloadB64 = base64UrlEncode(fullPayload);
  const signature = crypto
    .createHmac('sha256', secret)
    .update(`${headerB64}.${payloadB64}`)
    .digest('base64url');

  return `${headerB64}.${payloadB64}.${signature}`;
};

// POST /api/auth/register
export const registerUser = async (req, res, next) => {
  try {
    const { name, email, password, role } = req.body;
    const tenantDb = req.tenantDb;
    const tenant = req.tenant;

    if (!tenantDb || !tenant) {
      return res.status(400).json({
        success: false,
        message: 'Tenant context (req.tenant, req.tenantDb) is missing',
      });
    }

    if (!name || !email || !password) {
      return res.status(400).json({
        success: false,
        message: 'name, email, and password are required',
      });
    }

    const User = getUserModel(tenantDb);
    const normalizedEmail = email.trim().toLowerCase();

    const existing = await User.findOne({ email: normalizedEmail });
    if (existing) {
      return res.status(409).json({
        success: false,
        message: 'A user with this email already exists in this tenant',
      });
    }

    const user = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      passwordHash: hashPassword(password),
      role: role || 'member',
    });

    const jwtSecret = process.env.JWT_SECRET || 'dev-tenantos-secret';
    const token = signJwt(
      {
        userId: user._id.toString(),
        tenantId: (tenant._id || tenant.id).toString(),
        role: user.role,
      },
      jwtSecret
    );

    return res.status(201).json({
      success: true,
      data: {
        token,
        user: {
          id: user._id,
          name: user.name,
          email: user.email,
          role: user.role,
          status: user.status,
        },
      },
    });
  } catch (error) {
    next(error);
  }
};

// POST /api/auth/login
export const loginUser = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    const tenantDb = req.tenantDb;
    const tenant = req.tenant;

    if (!tenantDb || !tenant) {
      return res.status(400).json({
        success: false,
        message: 'Tenant context (req.tenant, req.tenantDb) is missing',
      });
    }

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'email and password are required',
      });
    }

    const User = getUserModel(tenantDb);
    const user = await User.findOne({ email: email.trim().toLowerCase() });

    if (!user || !verifyPassword(password, user.passwordHash)) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password',
      });
    }

    if (user.status === 'suspended') {
      return res.status(403).json({
        success: false,
        message: 'This user account is suspended',
      });
    }

    const jwtSecret = process.env.JWT_SECRET || 'dev-tenantos-secret';
    const token = signJwt(
      {
        userId: user._id.toString(),
        tenantId: (tenant._id || tenant.id).toString(),
        role: user.role,
      },
      jwtSecret
    );

    return res.status(200).json({
      success: true,
      data: {
        token,
        user: {
          id: user._id,
          name: user.name,
          email: user.email,
          role: user.role,
          status: user.status,
        },
      },
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/auth/me
export const getCurrentUser = async (req, res, next) => {
  try {
    if (!req.tenantDb || !req.user?.userId) {
      return res.status(401).json({
        success: false,
        message: 'Unauthorized',
      });
    }

    const User = getUserModel(req.tenantDb);
    const user = await User.findById(req.user.userId).select('-passwordHash');

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found in this tenant workspace',
      });
    }

    return res.status(200).json({
      success: true,
      data: user,
    });
  } catch (error) {
    next(error);
  }
};

// POST /api/auth/activate
export const activateInvite = async (req, res, next) => {
  try {
    const { email, tempPassword, newPassword } = req.body;

    if (!req.tenantDb || !email || !tempPassword || !newPassword) {
      return res.status(400).json({
        success: false,
        message: 'email, tempPassword, and newPassword are required',
      });
    }

    const User = getUserModel(req.tenantDb);
    const user = await User.findOne({ email: email.trim().toLowerCase() });

    if (!user || !verifyPassword(tempPassword, user.passwordHash)) {
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials',
      });
    }

    user.passwordHash = hashPassword(newPassword);
    user.status = 'active';
    await user.save();

    return res.status(200).json({
      success: true,
      message: 'Account activated',
    });
  } catch (error) {
    next(error);
  }
};
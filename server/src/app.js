import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import { usageTracker } from './middleware/usageTracker.middleware.js';
import { handleStripeWebhook } from './controllers/billing.controller.js';
import tenantRoutes from './routes/tenant.routes.js';
import authRoutes from './routes/auth.routes.js';
import projectRoutes from './routes/project.routes.js';
import roleRoutes from './routes/role.routes.js';
import billingRoutes from './routes/billing.routes.js';

const app = express();

// Core middleware
app.use(helmet());
app.use(cors({ origin: true, credentials: true }));

// Stripe webhook MUST receive raw Buffer before express.json() parses the body
app.post(
    '/api/billing/webhook',
    express.raw({ type: 'application/json' }),
    handleStripeWebhook
);

app.use(express.json());
app.use(morgan('dev'));
app.use(usageTracker);

// Health check
app.get('/api/health', (req, res) => {
    res.status(200).json({
        status: 'ok',
        service: 'TenantOS Backend',
        timestamp: new Date().toISOString(),
    });
});

// Tenant, Auth, Project, Dynamic RBAC & Metered Billing routes
app.use('/api/tenant', tenantRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/projects', projectRoutes);
app.use('/api/roles', roleRoutes);
app.use('/api/billing', billingRoutes);

// 404 handler
app.use((req, res) => {
    res.status(404).json({
        success: false,
        message: `Route not found: ${req.method} ${req.originalUrl}`,
    });
});

// Global error handler
app.use((err, req, res, next) => {
    const statusCode = err.statusCode || 500;
    res.status(statusCode).json({
        success: false,
        message: err.message || 'Internal Server Error',
    });
});

export default app;
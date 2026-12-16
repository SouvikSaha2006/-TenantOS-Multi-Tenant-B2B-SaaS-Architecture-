import 'dotenv/config';
import mongoose from 'mongoose';

// Fallback inline schema if Tenant.model.js is not imported directly,
// matching the Master DB Tenant contract (name, subdomain, dbUri, status, branding).
const tenantSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    subdomain: { type: String, required: true, unique: true, lowercase: true, trim: true },
    dbUri: { type: String, required: true, trim: true },
    status: { type: String, enum: ['active', 'suspended'], default: 'active' },
    branding: {
      primaryColor: { type: String, default: '#2563EB' },
      logoUrl: { type: String, default: '' },
    },
  },
  { timestamps: true }
);

const Tenant = mongoose.models.Tenant || mongoose.model('Tenant', tenantSchema);

const sampleTenants = [
  {
    name: 'Company A Corp',
    subdomain: 'company-a',
    dbUri: process.env.TENANT_A_DB_URI || 'mongodb://127.0.0.1:27017/tenantos_company_a',
    status: 'active',
    branding: {
      primaryColor: '#2563EB',
      logoUrl: 'https://placehold.co/160x48/2563EB/FFFFFF?text=Company+A',
    },
  },
  {
    name: 'Company B Labs',
    subdomain: 'company-b',
    dbUri: process.env.TENANT_B_DB_URI || 'mongodb://127.0.0.1:27017/tenantos_company_b',
    status: 'active',
    branding: {
      primaryColor: '#10B981',
      logoUrl: 'https://placehold.co/160x48/10B981/FFFFFF?text=Company+B',
    },
  },
];

const seedTenants = async () => {
  const masterUri = process.env.MASTER_DB_URI || 'mongodb://127.0.0.1:27017/tenantos_master';

  try {
    await mongoose.connect(masterUri);
    console.log('Connected to Master DB');

    for (const tenantData of sampleTenants) {
      const updated = await Tenant.findOneAndUpdate(
        { subdomain: tenantData.subdomain },
        { $set: tenantData },
        { upsert: true, new: true, runValidators: true }
      );
      console.log(`Seeded tenant: ${updated.name} (${updated.subdomain})`);
    }

    console.log('Tenant seeding completed successfully.');
    process.exit(0);
  } catch (error) {
    console.error('Error seeding tenants:', error.message);
    process.exit(1);
  }
};

seedTenants();
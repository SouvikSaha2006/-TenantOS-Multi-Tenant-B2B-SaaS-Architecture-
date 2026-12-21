// Standalone mock data & helpers (backend merge ke baad apiFetch() se connect karein)
let mockUsers = [
  {
    id: 1,
    email: 'admin@company-a.com',
    role: 'Admin',
    flags: { betaDashboard: true, billingAccess: true },
  },
  {
    id: 2,
    email: 'rahul@company-a.com',
    role: 'Manager',
    flags: { betaDashboard: true, billingAccess: false },
  },
  {
    id: 3,
    email: 'neha@company-a.com',
    role: 'Viewer',
    flags: { betaDashboard: false, billingAccess: false },
  },
];

export const getTenantUsers = async () => [...mockUsers];

export const inviteTenantUser = async ({ email, role }) => {
  const newUser = {
    id: Date.now(),
    email: email.trim(),
    role,
    flags: { betaDashboard: false, billingAccess: false },
  };
  mockUsers = [...mockUsers, newUser];
  return newUser;
};

export const updateUserRole = async (userId, role) => {
  mockUsers = mockUsers.map((u) => (u.id === userId ? { ...u, role } : u));
  return mockUsers.find((u) => u.id === userId);
};

export const toggleUserFeatureFlag = async (userId, flagKey) => {
  mockUsers = mockUsers.map((u) =>
    u.id === userId
      ? { ...u, flags: { ...u.flags, [flagKey]: !u.flags[flagKey] } }
      : u
  );
  return mockUsers.find((u) => u.id === userId);
};
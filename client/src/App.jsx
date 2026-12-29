import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { TenantProvider, useTenant } from './context/TenantContext';
import { AuthProvider } from './context/AuthContext';
import { ThemeWrapper } from './components/ThemeWrapper';
import { ToastProvider } from './components/Toast';
import { Loader } from './components/Loader';
import { ProtectedRoute } from './components/ProtectedRoute';
import { DashboardLayout } from './layouts/DashboardLayout';
import { PERMISSIONS } from './utils/permissions';

import { WorkspaceHub } from './pages/WorkspaceHub';
import { TenantNotFound } from './pages/TenantNotFound';
import { Login } from './pages/Login';
import { Dashboard } from './pages/Dashboard';
import { Projects } from './pages/Projects';
import { SecurityLab } from './pages/SecurityLab';
import { RoleManagement } from './pages/RoleManagement';
import { Billing } from './pages/Billing';
import { Settings } from './pages/Settings';

function TenantRouter() {
  const { isMainDomain, tenant, subdomain, loading, error, errorCode, refreshTenant } = useTenant();

  if (isMainDomain) {
    return (
      <Routes>
        <Route path="/" element={<WorkspaceHub />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    );
  }

  if (loading) {
    return (
      <Loader
        fullPage
        label={`Resolving workspace "${subdomain}"...`}
        endpoint="GET /api/tenant/context"
      />
    );
  }

  if (error || !tenant) {
    return (
      <TenantNotFound
        subdomain={subdomain}
        error={error}
        errorCode={errorCode}
        onRetry={refreshTenant}
      />
    );
  }

  return (
    <Routes>
      <Route path="/login" element={<Login />} />

      <Route
        element={
          <ProtectedRoute>
            <DashboardLayout />
          </ProtectedRoute>
        }
      >
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/projects" element={<Projects />} />
        <Route path="/security-lab" element={<SecurityLab />} />
        <Route
          path="/roles"
          element={
            <ProtectedRoute permission={PERMISSIONS.MANAGE_ROLES}>
              <RoleManagement />
            </ProtectedRoute>
          }
        />
        <Route
          path="/billing"
          element={
            <ProtectedRoute permission={PERMISSIONS.EDIT_BILLING}>
              <Billing />
            </ProtectedRoute>
          }
        />
        <Route
          path="/settings"
          element={
            <ProtectedRoute permission={PERMISSIONS.MANAGE_ROLES}>
              <Settings />
            </ProtectedRoute>
          }
        />
      </Route>

      <Route path="/" element={<Navigate to="/dashboard" replace />} />
      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
}

export function App() {
  return (
    <BrowserRouter>
      <TenantProvider>
        <AuthProvider>
          <ThemeWrapper>
            <ToastProvider>
              <TenantRouter />
            </ToastProvider>
          </ThemeWrapper>
        </AuthProvider>
      </TenantProvider>
    </BrowserRouter>
  );
}

export default App;

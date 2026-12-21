import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { TenantProvider, useTenant } from './context/TenantContext';
import { AuthProvider } from './context/AuthContext';
import { PERMISSIONS } from './utils/permissions';
import ThemeWrapper from './components/ThemeWrapper';
import Loader from './components/Loader';
import ProtectedRoute from './components/ProtectedRoute';
import DashboardLayout from './layouts/DashboardLayout';
import Login from './pages/Login';
import TenantNotFound from './pages/TenantNotFound';
import Dashboard from './pages/Dashboard';
import RoleManagement from './pages/RoleManagement';
import Billing from './pages/Billing';

function AppRoutes() {
  const { loading, error } = useTenant();

  if (loading) return <Loader />;
  if (error) return <TenantNotFound message={error} />;

  return (
    <ThemeWrapper>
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
        </Route>

        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </ThemeWrapper>
  );
}

export default function App() {
  return (
    <TenantProvider>
      <AuthProvider>
        <BrowserRouter>
          <AppRoutes />
        </BrowserRouter>
      </AuthProvider>
    </TenantProvider>
  );
}
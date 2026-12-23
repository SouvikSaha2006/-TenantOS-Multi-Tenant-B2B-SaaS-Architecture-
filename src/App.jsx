import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { TenantProvider, useTenant } from './context/TenantContext';
import ThemeWrapper from './components/ThemeWrapper';
import Loader from './components/Loader';
import Login from './pages/Login';
import TenantNotFound from './pages/TenantNotFound';

function AppRoutes() {
  const { loading, error } = useTenant();

  if (loading) return <Loader />;
  if (error) return <TenantNotFound message={error} />;

  return (
    <ThemeWrapper>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </ThemeWrapper>
  );
}

export default function App() {
  return (
    <TenantProvider>
      <BrowserRouter>
        <AppRoutes />
      </BrowserRouter>
    </TenantProvider>
  );
}
import { useAuth } from '../context/AuthContext';

export default function ProtectedElement({ permission, children, fallback = null }) {
  const { hasPermission } = useAuth();
  if (!hasPermission(permission)) return fallback;
  return children;
}
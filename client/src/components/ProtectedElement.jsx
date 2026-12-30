import { useAuth } from '../context/AuthContext';

/**
 * RBAC UI gating helper.
 * Exact prop contract preserved for frontend-feature compatibility.
 */
export function ProtectedElement({ permission, children, fallback = null }) {
  const { hasPermission } = useAuth();

  if (!permission || hasPermission(permission)) {
    return children;
  }

  return fallback;
}

export default ProtectedElement;

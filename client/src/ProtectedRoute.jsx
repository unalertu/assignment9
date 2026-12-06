import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "./AuthContext.jsx";

export default function ProtectedRoute() {
  const { token, restoring } = useAuth();
  const { pathname, search, hash } = useLocation();

  if (restoring) return <p role="status">Checking your session...</p>;
  if (!token) {
    return <Navigate to="/login" replace state={{ from: pathname + search + hash }} />;
  }
  return <Outlet />;
}

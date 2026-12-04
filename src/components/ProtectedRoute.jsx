import { Navigate } from "react-router-dom";
import { clearAuthSession, isAuthenticated } from "../utils/authStorage";

function ProtectedRoute({ children }) {
  if (!isAuthenticated()) {
    clearAuthSession();
    return <Navigate to="/login" replace />;
  }

  return children;
}

export default ProtectedRoute;

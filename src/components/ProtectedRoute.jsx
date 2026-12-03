import React from "react";
import { Navigate } from "react-router-dom";

function ProtectedRoute({ children }) {
  const token = sessionStorage.getItem("authToken");
  const profile = sessionStorage.getItem("userProfile");

  // If no session token or profile exists, block access and send to /login
  if (!token || !profile) {
    return <Navigate to="/login" replace />;
  }

  return children;
}

export default ProtectedRoute;
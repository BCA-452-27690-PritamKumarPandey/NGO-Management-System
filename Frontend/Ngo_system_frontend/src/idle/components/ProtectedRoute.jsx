import React from "react";
import { Navigate, useLocation } from "react-router-dom";

/**
 * ProtectedRoute
 * --------------
 * Wraps route content and redirects unauthenticated or unauthorized users
 * to `/login`. `allowedRoles` is an array of roles permitted to view the child.
 * Console warnings are informative for development; logic is preserved.
 */
const ProtectedRoute = ({ children, allowedRoles }) => {
  const location = useLocation();
  let user = null;

  try {
    const storedUser = localStorage.getItem("user");
    if (storedUser) {
      user = JSON.parse(storedUser);
    }
  } catch (error) {
    user = null; // ensure user stays null if parsing fails
  }

  if (!user) {
    // No user found, redirecting to login
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  // Case-insensitive role check
  const userRole = user?.role?.toLowerCase();
  const hasAccess = allowedRoles.some(role => role.toLowerCase() === userRole);
  
  if (!hasAccess) {
    // Unauthorized access attempt
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return children;
};

export default ProtectedRoute;

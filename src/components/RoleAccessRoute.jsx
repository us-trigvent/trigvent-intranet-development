import { Navigate, useLocation } from "react-router-dom";
import { useSelector } from "react-redux";
import { canAccessPath } from "../utils/roleAccess";

export default function RoleAccessRoute({ children }) {
  const location = useLocation();
  const { user } = useSelector((state) => state.auth);

  if (!user) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  if (!canAccessPath(user, location.pathname)) {
    return <Navigate to="/dashboard" replace />;
  }

  return children;
}

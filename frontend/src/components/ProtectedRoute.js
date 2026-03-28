import { Navigate } from 'react-router-dom';

const ProtectedRoute = ({ children, user, allowedRole }) => {
    if (!user) {
        return <Navigate to="/login" replace />;
    }

    if (allowedRole && user.role !== allowedRole) {
        return <Navigate to="/unauthorized" replace />;
    }

    return children;
};

export default ProtectedRoute;

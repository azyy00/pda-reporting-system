import { Navigate } from 'react-router-dom';

const ProtectedRoute = ({ children, allowedRole }) => {
    const userString = localStorage.getItem('user');
    if (!userString) {
        return <Navigate to="/login" replace />;
    }

    const user = JSON.parse(userString);
    if (allowedRole && user.role !== allowedRole) {
        return <Navigate to="/unauthorized" replace />;
    }

    return children;
};

export default ProtectedRoute;
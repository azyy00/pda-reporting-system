import React, { useState, useEffect } from 'react';
import 'bootstrap/dist/css/bootstrap.min.css';
import { BrowserRouter as Router, Route, Routes, Navigate } from 'react-router-dom';
import Login from './components/Login.js';
import Home from './components/Home.js';
import Reporting from './components/Reporting.js';
import Navbar from './components/Navbar.js';
import Map from './components/Map.js';
import ApprovedReports from './components/approved-report.js';
import ReportingList from './components/reporting-list.js';
import ListReport from './plumber-side/list-report.js';
import PlumberNavbar from './plumber-side/plumberNavbar.js';
import PlumberMap from './plumber-side/plumber-map.js';
import PlumberProfile from './plumber-side/plumber-profile.js';
import AcceptedReport from './plumber-side/accepted-report.js';

const ProtectedRoute = ({ children, isAuthenticated, allowedRole, userRole }) => {
    if (!isAuthenticated) {
    }
    
    if (allowedRole && allowedRole !== userRole) {
        return <Navigate to={userRole === 'plumber' ? '/plumber/requests' : '/home'} replace />;
    }
    
    return children;
};

const App = () => {
    const [isAuthenticated, setIsAuthenticated] = useState(false);
    const [userRole, setUserRole] = useState('');

    useEffect(() => {
        const auth = localStorage.getItem('isAuthenticated');
        const role = localStorage.getItem('userRole');
        setIsAuthenticated(auth === 'true');
        setUserRole(role || '');
    }, []);

    const handleLogin = (role) => {
        setIsAuthenticated(true);
        setUserRole(role);
        localStorage.setItem('isAuthenticated', 'true');
        localStorage.setItem('userRole', role);
    };

    const handleLogout = () => {
        setIsAuthenticated(false);
        setUserRole('');
        localStorage.clear();
        sessionStorage.clear();
        
        const backdrop = document.querySelector('.modal-backdrop');
        if (backdrop) {
            backdrop.remove();
        }
        document.body.classList.remove('modal-open');
        document.body.style.overflow = 'auto';
        
        window.location.href = '/login';
    };

    return (
        <Router>
            <div>
                {isAuthenticated && (
                    userRole === 'plumber' ? 
                        <PlumberNavbar onLogout={handleLogout} /> : 
                        <Navbar onLogout={handleLogout} />
                )}
                
                <Routes>
                    {/* Public Routes */}
                    <Route 
                        path="/login" 
                        element={
                            isAuthenticated ? 
                                <Navigate to={userRole === 'plumber' ? '/plumber/requests' : '/home'} /> : 
                                <Login onLogin={handleLogin} />
                        } 
                    />

                    {/* Plumber Routes */}
                    <Route
                        path="/plumber/requests"
                        element={
                            <ProtectedRoute isAuthenticated={isAuthenticated} allowedRole="plumber" userRole={userRole}>
                                <ListReport />
                            </ProtectedRoute>
                        }
                    />
                     <Route
                        path="/plumber/accept-report"
                        element={
                            <ProtectedRoute isAuthenticated={isAuthenticated} allowedRole="plumber" userRole={userRole}>
                                <AcceptedReport />
                            </ProtectedRoute>
                        }
                    />
                    <Route 
                        path="/plumber/profile" 
                        element={
                            <ProtectedRoute isAuthenticated={isAuthenticated} allowedRole="plumber" userRole={userRole}>
                                <PlumberProfile />
                            </ProtectedRoute>
                        } 
                    />
                    <Route 
                        path="/plumber/accepted" 
                        element={
                            <ProtectedRoute isAuthenticated={isAuthenticated} allowedRole="plumber" userRole={userRole}>
                                <AcceptedReport />
                            </ProtectedRoute>
                        } 
                    />
                    
                    {/* Admin Routes */}
                    <Route
                        path="/home"
                        element={
                            <ProtectedRoute isAuthenticated={isAuthenticated} allowedRole="admin" userRole={userRole}>
                                <Home />
                            </ProtectedRoute>
                        }
                    />
                    <Route
                        path="/report"
                        element={
                            <ProtectedRoute isAuthenticated={isAuthenticated} allowedRole="admin" userRole={userRole}>
                                <Reporting />
                            </ProtectedRoute>
                        }
                    />
                    <Route
                        path="/reporting-list"
                        element={
                            <ProtectedRoute isAuthenticated={isAuthenticated} allowedRole="admin" userRole={userRole}>
                                <ReportingList />
                            </ProtectedRoute>
                        }
                    />
                    <Route
                        path="/approved-reports"
                        element={
                            <ProtectedRoute isAuthenticated={isAuthenticated} allowedRole="admin" userRole={userRole}>
                                <ApprovedReports />
                            </ProtectedRoute>
                        }
                    />

                    {/* Shared Routes with Role-specific Components */}
                    <Route 
                        path="/map" 
                        element={
                            <ProtectedRoute isAuthenticated={isAuthenticated} userRole={userRole}>
                                {userRole === 'plumber' ? <PlumberMap /> : <Map />}
                            </ProtectedRoute>
                        } 
                    />

                    {/* Default Routes */}
                    <Route path="/" element={<Navigate to="/login" />} />
                    <Route path="*" element={<Navigate to="/login" />} />
                </Routes>
            </div>
        </Router>
    );
};

export default App;
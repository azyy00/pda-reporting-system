import React, { useState, useEffect } from 'react';
import 'bootstrap/dist/css/bootstrap.min.css';
import { BrowserRouter as Router, Route, Routes, Navigate } from 'react-router-dom';
import Login from './components/Login.js';
import Home from './components/Home.js';
import Reporting from './components/Reporting.js';
import Navbar from './components/Navbar.js';
import Map from './components/Map.js';
import AdminProfile from './components/AdminProfile.js';
import ApprovedReports from './components/approved-report.js';
import ReportingList from './components/reporting-list.js';
import ListReport from './plumber-side/list-report.js';
import PlumberNavbar from './plumber-side/plumberNavbar.js';
import PlumberMap from './plumber-side/plumber-map.js';
import PlumberProfile from './plumber-side/plumber-profile.js';
import AcceptedReport from './plumber-side/accepted-report.js';
import { apiUrl } from './utils/api.js';

const ProtectedRoute = ({ children, isAuthenticated, allowedRole, userRole, isLoading }) => {
    if (isLoading) {
        return (
            <div className="app-shell app-shell-guest">
                <div style={{ minHeight: '100vh', display: 'grid', placeItems: 'center' }}>
                    <div>Loading session...</div>
                </div>
            </div>
        );
    }

    if (!isAuthenticated) {
        return <Navigate to="/login" replace />;
    }
    
    if (allowedRole && allowedRole !== userRole) {
        return <Navigate to={userRole === 'plumber' ? '/plumber/requests' : '/home'} replace />;
    }
    
    return children;
};

const App = () => {
    const [currentUser, setCurrentUser] = useState(null);
    const [isAuthLoading, setIsAuthLoading] = useState(true);

    const isAuthenticated = Boolean(currentUser);
    const userRole = currentUser?.role || '';

    useEffect(() => {
        const restoreSession = async () => {
            try {
                const response = await fetch(apiUrl('/api/session'), {
                    credentials: 'include'
                });

                if (!response.ok) {
                    setCurrentUser(null);
                    return;
                }

                const data = await response.json();
                setCurrentUser(data.user || null);
            } catch (error) {
                console.error('Failed to restore session:', error);
                setCurrentUser(null);
            } finally {
                setIsAuthLoading(false);
            }
        };

        restoreSession();
    }, []);

    const handleLogin = (user) => {
        setCurrentUser(user || null);
    };

    const handleLogout = async () => {
        try {
            await fetch(apiUrl('/api/logout'), {
                method: 'POST',
                credentials: 'include'
            });
        } catch (error) {
            console.error('Failed to logout cleanly:', error);
        }

        setCurrentUser(null);
        
        const backdrop = document.querySelector('.modal-backdrop');
        if (backdrop) {
            backdrop.remove();
        }
        document.body.classList.remove('modal-open');
        document.body.style.overflow = 'auto';
        
        window.location.href = '/login';
    };

    useEffect(() => {
        const roleClasses = ['role-admin', 'role-plumber', 'role-guest', 'is-authenticated'];
        document.body.classList.remove(...roleClasses);

        if (isAuthenticated) {
            document.body.classList.add('is-authenticated');
            document.body.classList.add(userRole === 'plumber' ? 'role-plumber' : 'role-admin');
        } else {
            document.body.classList.add('role-guest');
        }

        return () => {
            document.body.classList.remove(...roleClasses);
        };
    }, [isAuthenticated, userRole]);

    return (
        <Router>
            <div className={`app-shell ${isAuthenticated ? `app-shell-${userRole || 'guest'}` : 'app-shell-guest'}`}>
                {isAuthenticated && (
                    userRole === 'plumber' ? 
                        <PlumberNavbar onLogout={handleLogout} /> : 
                        <Navbar onLogout={handleLogout} currentUser={currentUser} />
                )}
                
                <Routes>
                    {/* Public Routes */}
                    <Route 
                        path="/login" 
                        element={
                            isAuthLoading ? (
                                <div style={{ minHeight: '100vh', display: 'grid', placeItems: 'center' }}>Loading session...</div>
                            ) : isAuthenticated ? 
                                <Navigate to={userRole === 'plumber' ? '/plumber/requests' : '/home'} /> : 
                                <Login onLogin={handleLogin} />
                        } 
                    />

                    {/* Plumber Routes */}
                    <Route
                        path="/plumber/requests"
                        element={
                            <ProtectedRoute isAuthenticated={isAuthenticated} allowedRole="plumber" userRole={userRole} isLoading={isAuthLoading}>
                                <ListReport currentUser={currentUser} />
                            </ProtectedRoute>
                        }
                    />
                     <Route
                        path="/plumber/accept-report"
                        element={
                            <ProtectedRoute isAuthenticated={isAuthenticated} allowedRole="plumber" userRole={userRole} isLoading={isAuthLoading}>
                                <AcceptedReport currentUser={currentUser} />
                            </ProtectedRoute>
                        }
                    />
                    <Route 
                        path="/plumber/profile" 
                        element={
                            <ProtectedRoute isAuthenticated={isAuthenticated} allowedRole="plumber" userRole={userRole} isLoading={isAuthLoading}>
                                <PlumberProfile currentUser={currentUser} onUserUpdate={setCurrentUser} />
                            </ProtectedRoute>
                        } 
                    />
                    <Route 
                        path="/plumber/accepted" 
                        element={
                            <ProtectedRoute isAuthenticated={isAuthenticated} allowedRole="plumber" userRole={userRole} isLoading={isAuthLoading}>
                                <AcceptedReport currentUser={currentUser} />
                            </ProtectedRoute>
                        } 
                    />
                    
                    {/* Admin Routes */}
                    <Route
                        path="/home"
                        element={
                            <ProtectedRoute isAuthenticated={isAuthenticated} allowedRole="admin" userRole={userRole} isLoading={isAuthLoading}>
                                <Home />
                            </ProtectedRoute>
                        }
                    />
                    <Route
                        path="/report"
                        element={
                            <ProtectedRoute isAuthenticated={isAuthenticated} allowedRole="admin" userRole={userRole} isLoading={isAuthLoading}>
                                <Reporting currentUser={currentUser} />
                            </ProtectedRoute>
                        }
                    />
                    <Route
                        path="/profile"
                        element={
                            <ProtectedRoute isAuthenticated={isAuthenticated} allowedRole="admin" userRole={userRole} isLoading={isAuthLoading}>
                                <AdminProfile currentUser={currentUser} onUserUpdate={setCurrentUser} />
                            </ProtectedRoute>
                        }
                    />
                    <Route
                        path="/reporting-list"
                        element={
                            <ProtectedRoute isAuthenticated={isAuthenticated} allowedRole="admin" userRole={userRole} isLoading={isAuthLoading}>
                                <ReportingList />
                            </ProtectedRoute>
                        }
                    />
                    <Route
                        path="/approved-reports"
                        element={
                            <ProtectedRoute isAuthenticated={isAuthenticated} allowedRole="admin" userRole={userRole} isLoading={isAuthLoading}>
                                <ApprovedReports />
                            </ProtectedRoute>
                        }
                    />

                    {/* Shared Routes with Role-specific Components */}
                    <Route 
                        path="/map" 
                        element={
                            <ProtectedRoute isAuthenticated={isAuthenticated} userRole={userRole} isLoading={isAuthLoading}>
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

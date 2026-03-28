import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import 'bootstrap/dist/css/bootstrap.min.css';
import pdaLogo from '../assets/pda_logo.png';
import './styles/Navbar.css';

const Navbar = ({ onLogout, currentUser }) => {
    const navigate = useNavigate();
    const location = useLocation();
    const [isCollapsed, setIsCollapsed] = useState(true);
    const [showModal, setShowModal] = useState(false);

    const roleLabel = currentUser?.role === 'plumber' ? 'Plumber' : 'Administrator';

    const handleLogout = async () => {
        try {
            await onLogout();
            setShowModal(false);
            navigate('/login', { replace: true });
        } catch (error) {
            console.error('Logout failed:', error);
        }
    };

    const isActive = (path) => location.pathname === path;

    return (
        <>
            {/* Admin Logout Modal */}
            {showModal && (
                <div className="admin-modal-wrapper">
                    <div className="modal-backdrop" onClick={() => setShowModal(false)} />
                    <div className="admin-modal-container">
                        <div className="admin-modal-content">
                            <div className="modal-header">
                                <button 
                                    type="button" 
                                    className="btn-close"
                                    onClick={() => setShowModal(false)}
                                />
                            </div>
                            <div className="modal-body text-center">
                                <i className="bi bi-box-arrow-right text-danger mb-3" style={{ fontSize: '3rem' }} />
                                <h4>Logout Confirmation</h4>
                                <p className="text-muted">Are you sure you want to logout?</p>
                            </div>
                            <div className="modal-footer">
                                <button 
                                    className="btn btn-light"
                                    onClick={() => setShowModal(false)}
                                >
                                    <i className="bi bi-x-lg me-2" />
                                    Cancel
                                </button>
                                <button 
                                    className="btn btn-danger"
                                    onClick={handleLogout}
                                >
                                    <i className="bi bi-check-lg me-2" />
                                    Logout
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            <nav className="navbar navbar-expand-lg navbar-light custom-navbar shadow-sm">
                <div className="container-fluid">
                    <Link className="navbar-brand d-flex align-items-center" to="/home">
                        <img 
                            src={pdaLogo} 
                            alt="PDA Logo" 
                            width="40" 
                            height="40" 
                            className="d-inline-block align-text-top me-2 navbar-logo"
                        />
                        <span className="brand-text">Partido Development Administration</span>
                    </Link>

                    <button 
                        className="navbar-toggler" 
                        type="button" 
                        onClick={() => setIsCollapsed(!isCollapsed)}
                        aria-expanded={!isCollapsed}
                        aria-label="Toggle navigation"
                    >
                        <span className="navbar-toggler-icon"></span>
                    </button>

                    <div className={`collapse navbar-collapse ${!isCollapsed ? 'show' : ''}`}>
                        <ul className="navbar-nav ms-auto mb-2 mb-lg-0">
                            <li className="nav-item">
                                <Link 
                                    className={`nav-link nav-item-hover ${isActive('/report') ? 'active' : ''}`}
                                    to="/report"
                                >
                                    <i className="bi bi-file-text me-1"></i>
                                    Report
                                </Link>
                            </li>
                            <li className="nav-item">
                                <Link 
                                    className={`nav-link nav-item-hover ${isActive('/map') ? 'active' : ''}`} 
                                    to="/map"
                                >
                                    <i className="bi bi-geo-alt me-1"></i>
                                    Map
                                </Link>
                            </li>
                            <li className="nav-item">
                                <Link
                                    className={`nav-link nav-item-hover admin-profile-link ${isActive('/profile') ? 'active' : ''}`}
                                    to="/profile"
                                >
                                    <span className="admin-profile-link-avatar">
                                        <i className="bi bi-person-circle"></i>
                                    </span>
                                    <span className="admin-profile-link-copy">
                                        <strong>{currentUser?.username || 'Profile'}</strong>
                                        <small>{roleLabel}</small>
                                    </span>
                                </Link>
                            </li>
                            <li className="nav-item">
                                <button 
                                    className="btn btn-outline-danger ms-2 logout-btn" 
                                    onClick={() => setShowModal(true)}
                                >
                                    <i className="bi bi-box-arrow-right me-1" />
                                    Logout
                                </button>
                            </li>
                        </ul>
                    </div>
                </div>
            </nav>
        </>
    );
};

export default Navbar;

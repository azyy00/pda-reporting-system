import React, { useRef, useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import './styles/plumberNavbar.css';

const PlumberNavbar = ({ onLogout }) => {
    const [showModal, setShowModal] = useState(false);
    const [isLoggingOut, setIsLoggingOut] = useState(false);

    useEffect(() => {
        const handleScroll = () => {
            const navbar = document.querySelector('.plumber-navbar');
            if (window.scrollY > 10) {
                navbar.classList.add('scrolled');
            } else {
                navbar.classList.remove('scrolled');
            }
        };

        window.addEventListener('scroll', handleScroll);
        return () => window.removeEventListener('scroll', handleScroll);
    }, []);

    const handleLogout = async () => {
        try {
            setIsLoggingOut(true);
            if (onLogout) {
                await onLogout();
            }
            setShowModal(false);
        } catch (error) {
            console.error('Logout failed:', error);
        } finally {
            setIsLoggingOut(false);
        }
    };

    return (
        <>
            {/* Top Header */}
            <nav className="navbar navbar-dark bg-primary sticky-top navbar-expand-lg plumber-navbar">
                <div className="container-fluid d-flex justify-content-between align-items-center">
                    <Link className="navbar-brand" to="/plumber/requests">
                        <i className="bi bi-tools"></i>
                        <span>Plumber Dashboard</span>
                    </Link>
                    <div className="d-flex align-items-center gap-3">
                        <Link to="/plumber/profile" className="nav-link profile-link">
                            <i className="bi bi-person-circle"></i>
                        </Link>
                    </div>
                </div>
            </nav>

            {/* Plumber Logout Modal */}
            {showModal && (
                <div className="plumber-modal-wrapper">
                    <div className="modal-backdrop" onClick={() => setShowModal(false)} />
                    <div className="plumber-modal-container">
                        <div className="plumber-modal-content">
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
                                    disabled={isLoggingOut}
                                >
                                    <i className="bi bi-check-lg me-2" />
                                    Logout
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Footer Navigation */}
            <nav className="navbar fixed-bottom navbar-light bg-light plumber-footer-nav">
                <div className="container-fluid p-0">
                    <div className="row w-100 g-0">
                        <div className="col text-center">
                            <Link to="/plumber/requests" className="nav-link">
                                <i className="bi bi-list-ul"></i>
                                <small>Reports</small>
                            </Link>
                        </div>
                        <div className="col text-center">
                            <Link to="/plumber/accepted" className="nav-link">
                                <i className="bi bi-check2-circle"></i>
                                <small>Accepted</small>
                            </Link>
                        </div>
                        <div className="col text-center">
                            <Link to="/map" className="nav-link">
                                <i className="bi bi-geo-alt"></i>
                                <small>Map</small>
                            </Link>
                        </div>
                        <div className="col text-center">
                            <button 
                                className="btn btn-outline-danger ms-2 logout-btn"
                                onClick={() => setShowModal(true)}
                            >
                                <i className="bi bi-box-arrow-right"></i>
                                <small>Logout</small>
                            </button>
                        </div>
                    </div>
                </div>
            </nav>
        </>
    );
};

export default PlumberNavbar;
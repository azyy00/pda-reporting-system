import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import 'bootstrap/dist/css/bootstrap.min.css';
import * as bootstrap from 'bootstrap';
import pdaLogo from '../assets/pda_logo.png';
import './Navbar.css';
// We'll create this file for custom styles

const Navbar = ({ onLogout }) => {
    const navigate = useNavigate();
    const location = useLocation();
    const [isCollapsed, setIsCollapsed] = useState(true);
    const [showDropdown, setShowDropdown] = useState(false);
    const [isLoggingOut, setIsLoggingOut] = useState(false);
    const modalRef = useRef(null);
    const toastRef = useRef(null);
    const [modal, setModal] = useState(null);
    const [toast, setToast] = useState(null);

    // Initialize Bootstrap Modal and Toast
    useEffect(() => {
        if (modalRef.current && toastRef.current) {
            const modalInstance = new bootstrap.Modal(modalRef.current, {
                backdrop: 'static', // Add this
                keyboard: false     // Add this
            });
            const toastInstance = new bootstrap.Toast(toastRef.current, {
                delay: 3000
            });
            setModal(modalInstance);
            setToast(toastInstance);

            // Cleanup function
            return () => {
                if (modalInstance) {
                    modalInstance.dispose();
                }
                if (toastInstance) {
                    toastInstance.dispose();
                }
            };
        }
    }, []);

    // Close dropdown when clicking outside
    useEffect(() => {
        const handleClickOutside = (event) => {
            if (!event.target.closest('.nav-item.dropdown')) {
                setShowDropdown(false);
            }
        };

        document.addEventListener('click', handleClickOutside);
        return () => {
            document.removeEventListener('click', handleClickOutside);
        };
    }, []);

    // Close dropdown when route changes
    useEffect(() => {
        setShowDropdown(false);
    }, [location.pathname]);

    // Add this useEffect for scroll handling
    useEffect(() => {
        const handleScroll = () => {
            const navbar = document.querySelector('.custom-navbar');
            if (window.scrollY > 0) {
                navbar.classList.add('scrolled');
            } else {
                navbar.classList.remove('scrolled');
            }
        };

        window.addEventListener('scroll', handleScroll);
        return () => {
            window.removeEventListener('scroll', handleScroll);
        };
    }, []);

    const handleLogout = async () => {
        try {
            setIsLoggingOut(true);
            
            // Show toast notification
            if (toast) {
                toast.show();
            }
            
            // Hide modal first
            if (modal) {
                modal.hide();
            }
            
            // Call the onLogout prop
            if (onLogout) {
                await onLogout();
            }
            
            // Cleanup
            const backdrop = document.querySelector('.modal-backdrop');
            if (backdrop) {
                backdrop.remove();
            }
            document.body.classList.remove('modal-open');
            document.body.style.overflow = 'auto';
            
            // Add delay to show toast before navigation
            await new Promise(resolve => setTimeout(resolve, 1000));
            
            // Navigate to login
            navigate('/login', { replace: true });
            
        } catch (error) {
            console.error('Logout failed:', error);
        } finally {
            setIsLoggingOut(false);
        }
    };

    const openLogoutModals= () => {
        if (modal) {
            modal.show();
        } else {
            // Fallback if modal isn't initialized
            if (window.confirm('Are you sure you want to logout?')) {
                handleLogout();
            }
        }
    };

    const isActive = (path) => location.pathname === path;

    const handleDropdownClick = (e) => {
        e.stopPropagation(); // Prevent click from bubbling up
        setShowDropdown(!showDropdown);
    };

    return (
        <>
            {/* Toast Notification */}
            <div className="toast-container position-fixed top-0 end-0 p-3">
                <div 
                    className="toast align-items-center text-white bg-success border-0" 
                    role="alert" 
                    aria-live="assertive" 
                    aria-atomic="true"
                    ref={toastRef}
                >
                    <div className="d-flex">
                        <div className="toast-body">
                            <i className="bi bi-check-circle me-2"></i>
                            Logging out successfully...
                        </div>
                        <button type="button" className="btn-close btn-close-white me-2 m-auto" data-bs-dismiss="toast" aria-label="Close"></button>
                    </div>
                </div>
            </div>

            {/* Logout Modal */}
            <div className="modal fade" ref={modalRef} tabIndex="-1" aria-labelledby="logoutModalLabel" aria-hidden="true">
                <div className="modal-dialog alm-modal-dialog">
                    <div className="modal-content alm-modal-content">
                        <div className="modal-header alm-modal-header">
                            <button 
                                type="button" 
                                className="btn-close" 
                                data-bs-dismiss="modal" 
                                aria-label="Close"
                            ></button>
                        </div>
                        <div className="modal-body alm-modal-body text-center pb-4">
                            <i className="bi bi-box-arrow-right text-danger mb-3" style={{ fontSize: '3rem' }}></i>
                            <h4 className="modal-title mb-3" id="logoutModalLabel">Logout Confirmation</h4>
                            <p className="text-muted">Are you sure you want to logout from the system?</p>
                        </div>
                        <div className="modal-footer alm-modal-footer border-top-0 justify-content-center gap-2">
                            <button 
                                type="button" 
                                className="btn btn-light px-4"
                                data-bs-dismiss="modal"
                            >
                                <i className="bi bi-x-lg me-2"></i>
                                No, Cancel
                            </button>
                            <button 
                                type="button" 
                                className="btn btn-danger px-4"
                                onClick={handleLogout}
                                disabled={isLoggingOut}
                            >
                                <i className="bi bi-check-lg me-2"></i>
                                Yes, Logout
                            </button>
                        </div>
                    </div>
                </div>
            </div>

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
                            <li className="nav-item dropdown">
                                <button 
                                    className={`btn nav-link nav-item-hover dropdown-toggle d-flex align-items-center ${showDropdown ? 'active' : ''}`}
                                    onClick={handleDropdownClick}
                                    aria-expanded={showDropdown}
                                >
                                    <i className="bi bi-file-text me-1"></i>
                                    Report
                                    <i className={`bi bi-chevron-down ms-1 small ${showDropdown ? 'rotate' : ''}`}></i>
                                </button>
                                <ul className={`dropdown-menu ${showDropdown ? 'show' : ''}`}>
                                    <li>
                                        <Link 
                                            className="dropdown-item" 
                                            to="/report"
                                        >
                                            <i className="bi bi-journal-plus me-2"></i>
                                            New Report
                                        </Link>
                                    </li>
                                    <li>
                                        <Link 
                                            className="dropdown-item" 
                                            to="/reporting-list"
                                        >
                                            <i className="bi bi-list-check me-2"></i>
                                            Pending Reports
                                        </Link>
                                    </li>
                                    <li>
                                        <Link 
                                            className="dropdown-item" 
                                            to="/approved-reports"
                                        >
                                            <i className="bi bi-journal-check me-2"></i>
                                            Approved Reports
                                        </Link>
                                    </li>
                                </ul>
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
                                <button 
                                    className="btn btn-outline-danger ms-2 logout-btn" 
                                    onClick={openLogoutModals}
                                >
                                    <i className="bi bi-box-arrow-right me-1"></i>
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
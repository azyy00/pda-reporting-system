import React, { useRef, useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import './styles/plumberNavbar.css';
import { Modal } from 'bootstrap';
import '../components/Navbar.css';

const PlumberNavbar = ({ onLogout }) => {
    const [isLoggingOut, setIsLoggingOut] = useState(false);
    const modalRef = useRef(null);

    useEffect(() => {
        const handleScroll = () => {
            const navbar = document.querySelector('.navbar-modern');
            if (window.scrollY > 10) {
                navbar.classList.add('scrolled');
            } else {
                navbar.classList.remove('scrolled');
            }
        };

        window.addEventListener('scroll', handleScroll);
        return () => window.removeEventListener('scroll', handleScroll);
    }, []);

    const openLogoutModal = () => {
        const modalEle = modalRef.current;
        const bsModal = new Modal(modalEle);
        bsModal.show();
    };

    const handleLogout = () => {
        try {
            setIsLoggingOut(true);
            
            // Cleanup modal artifacts
            const backdrop = document.querySelector('.modal-backdrop');
            if (backdrop) {
                backdrop.remove();
            }
            document.body.classList.remove('modal-open');
            
            // Clear states
            localStorage.clear();
            sessionStorage.clear();
            
            // Call onLogout prop
            if (onLogout) {
                onLogout();
            }
            
        } catch (error) {
            console.error('Logout error:', error);
        } finally {
            setIsLoggingOut(false);
        }
    };

    return (
        <>
            {/* Top Header */}
            <nav className="navbar navbar-dark bg-primary sticky-top navbar-expand-lg navbar-modern">
                <div className="container-fluid d-flex justify-content-between align-items-center">
                    <Link className="navbar-brand d-flex align-items-center" to="/plumber/requests">
                        <i className="bi bi-tools me-2"></i>
                        <span>Plumber Dashboard</span>
                    </Link>
                    
                    <div className="d-flex align-items-center gap-3">
                        <Link to="/plumber/profile" className="nav-link profile-link">
                            <i className="bi bi-person-circle"></i>
                        </Link>
                    </div>
                </div>
            </nav>

            {/* Logout Confirmation Modal */}
            <div 
               className="modal fade logout-modal plumber-logout-modal" 
               ref={modalRef} 
               tabIndex="-1" 
               aria-labelledby="logoutModalLabel" 
               aria-hidden="true"
               data-bs-backdrop="static"
               data-bs-keyboard="false"
                 data-bs-touch="true"
            >
                <div className="modal-dialog modal-dialog-centered">
                    <div className="modal-content">
                        <div className="modal-header plm-modal-header">
                            <button 
                                type="button" 
                                className="btn-close" 
                                data-bs-dismiss="modal" 
                                aria-label="Close"
                            ></button>
                        </div>
                        <div className="modal-body plm-modal-body text-center pb-4">
                            <i className="bi bi-box-arrow-right text-danger mb-3" style={{ fontSize: '3rem' }}></i>
                            <h4 className="modal-title mb-3" id="logoutModalLabel">Logout Confirmation</h4>
                            <p className="text-muted">Are you sure you want to logout from the system?</p>
                        </div>
                        <div className="modal-footer plm-modal-footer border-top-0 justify-content-center gap-2">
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

            {/* Footer Navigation */}
            <nav className="navbar fixed-bottom navbar-light bg-light">
                <div className="container-fluid p-0">
                    <div className="row w-100 g-0">
                        <div className="col text-center">
                            <Link to="/plumber/requests" className="nav-link">
                                <i className="bi bi-list-ul d-block"></i>
                                <small>Reports</small>
                            </Link>
                        </div>
                        <div className="col text-center">
                            <Link to="/plumber/accepted" className="nav-link">
                                <i className="bi bi-check2-circle d-block"></i>
                                <small>Accepted</small>
                            </Link>
                        </div>
                        <div className="col text-center">
                            <Link to="/map" className="nav-link">
                                <i className="bi bi-geo-alt d-block"></i>
                                <small>Map</small>
                            </Link>
                        </div>
                        <div className="col text-center">
                            <button 
                                onClick={openLogoutModal}
                                className="btn btn-outline-danger ms-2 logout-btn"
                            >
                                <i className="bi bi-box-arrow-right d-block"></i>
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
import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import ReportIcon from '../assets/profile-picture.png';
import './styles/R.css';
import './styles/modal.css';
import { motion } from 'framer-motion';
import 'bootstrap/dist/css/bootstrap.min.css';
import 'bootstrap/dist/js/bootstrap.bundle.min.js';
import ReportNav from './ReportNav.js';

const ReportingList = () => {
    const [reports, setReports] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState(null);
    const [selectedReport, setSelectedReport] = useState(null);
    const [approvalStatus, setApprovalStatus] = useState({ show: false, message: '', type: '' });
    const modalRef = useRef(null);
    const toastRef = useRef(null);
    const [modal, setModal] = useState(null);
    const navigate = useNavigate();
    const [accomplishedDetails, setAccomplishedDetails] = useState(null);
    const accomplishedModalRef = useRef(null);
    const [toastInstance, setToastInstance] = useState(null);
    const [accomplishedModal, setAccomplishedModal] = useState(null);
    const [isRefreshing, setIsRefreshing] = useState(false);

    const waitForBootstrap = async () => {
        if (typeof window.bootstrap !== 'undefined') {
            return window.bootstrap;
        }

        return new Promise((resolve, reject) => {
            const maxAttempts = 50;
            let attempts = 0;
            
            const checkBootstrap = () => {
                attempts++;
                if (typeof window.bootstrap !== 'undefined') {
                    resolve(window.bootstrap);
                } else if (attempts >= maxAttempts) {
                    reject(new Error('Bootstrap failed to load'));
                } else {
                    setTimeout(checkBootstrap, 100);
                }
            };
            
            checkBootstrap();
        });
    };

    const preloadBootstrap = async () => {
        try {
            await waitForBootstrap();
        } catch (error) {
            console.error('Bootstrap preload failed:', error);
        }
    };

    useEffect(() => {
        preloadBootstrap();
    }, [preloadBootstrap]);

    const initializeModal = async (modalElement) => {
        if (!modalElement) return null;
        
        try {
            const bootstrap = await waitForBootstrap();
            
            // Ensure any existing modal is properly disposed
            const existingModal = bootstrap.Modal.getInstance(modalElement);
            if (existingModal) {
                existingModal.dispose();
            }

            return new bootstrap.Modal(modalElement, {
                backdrop: 'static',
                keyboard: false
            });
        } catch (error) {
            console.error('Failed to initialize modal:', error);
            return null;
        }
    };

    const handleViewAccomplished = async (report) => {
        try {
            const response = await fetch(`http://localhost:5000/api/reports/${report.id}/accomplished`);
            if (!response.ok) {
                throw new Error('Failed to fetch accomplished report details');
            }
            const data = await response.json();
            setAccomplishedDetails({
                mainReport: report,
                accomplishmentDetails: data
            });
            
            // Initialize and show modal
            if (accomplishedModalRef.current) {
                const modalInstance = await initializeModal(accomplishedModalRef.current);
                if (modalInstance) {
                    modalInstance.show();
                } else {
                    throw new Error('Failed to initialize modal');
                }
            }
        } catch (error) {
            console.error('Error:', error);
            showApprovalToast(error.message || 'Error viewing accomplished report', 'error');
        }
    };

    const fetchReports = async () => {
        try {
            setIsLoading(true);
            const response = await fetch('http://localhost:5000/api/reports');
            if (response.ok) {
                const data = await response.json();
                setReports(data);
                setError(null);
            } else {
                throw new Error('Failed to fetch reports');
            }
        } catch (error) {
            console.error('Error fetching reports:', error);
            setError('Failed to load reports. Please try again later.');
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        fetchReports();
    }, []);

    useEffect(() => {
        const initializeComponents = async () => {
            if (modalRef.current && toastRef.current && accomplishedModalRef.current) {
                try {
                    const bootstrap = await waitForBootstrap();
                    
                    // Initialize modals
                    const modalInstance = new bootstrap.Modal(modalRef.current);
                    const accomplishedModalInstance = new bootstrap.Modal(accomplishedModalRef.current);
                    
                    setModal(modalInstance);
                    setAccomplishedModal(accomplishedModalInstance);

                    // Initialize Toast
                    const toast = new bootstrap.Toast(toastRef.current, {
                        autohide: true,
                        delay: 3000
                    });
                    setToastInstance(toast);

                    return () => {
                        modalInstance.dispose();
                        accomplishedModalInstance.dispose();
                        toast.dispose();
                    };
                } catch (error) {
                    console.error('Failed to initialize Bootstrap components:', error);
                }
            }
        };

        initializeComponents();
    }, []);

    const handleView = async (report) => {
        try {
            const response = await fetch(`http://localhost:5000/api/reports/${report.id}`);
            if (response.ok) {
                const reportDetails = await response.json();
                if (reportDetails.location) {
                    // Format the proof data properly before navigation
                    const formattedProof = reportDetails.proof ? 
                        (reportDetails.proof.startsWith('data:') ? 
                            reportDetails.proof : 
                            `data:${reportDetails.proof_type};base64,${reportDetails.proof}`) 
                        : null;

                    navigate('/map', { 
                        state: { 
                            location: reportDetails.location,
                            reportId: report.id,
                            report: {
                                ...reportDetails,
                                proof: formattedProof,
                                status: report.status,
                                plumber_username: report.plumber_username
                            }
                        } 
                    });
                } else {
                    throw new Error('No location found');
                }
            } else {
                throw new Error('Report not found');
            }
        } catch (error) {
            console.error('Error:', error);
            showApprovalToast(error.message || 'Error viewing location', 'error');
        }
    };

    const showApprovalToast = (message, type = 'success') => {
        setApprovalStatus({ show: true, message, type });
        if (toastInstance) {
            toastInstance.show();
        }
    };

    const handleApprove = async (reportId, clientName) => {
        try {
            setIsLoading(true);
            
            // Get the report details first
            const reportResponse = await fetch(`http://localhost:5000/api/reports/${reportId}`);
            if (!reportResponse.ok) {
                throw new Error('Failed to fetch report details');
            }
            const reportData = await reportResponse.json();

            // Compress images if they exist
            let compressedProof = reportData.proof;
            let compressedAccomplishProof = reportData.accomplish_proof;

            if (reportData.proof) {
                // Create a canvas to compress the image
                const img = new Image();
                img.src = reportData.proof.startsWith('data:') ? 
                    reportData.proof : 
                    `data:${reportData.proof_type};base64,${reportData.proof}`;
                
                await new Promise((resolve, reject) => {
                    img.onload = resolve;
                    img.onerror = reject;
                });

                const canvas = document.createElement('canvas');
                const ctx = canvas.getContext('2d');
                
                // Set maximum dimensions
                const maxWidth = 800;
                const maxHeight = 800;
                let width = img.width;
                let height = img.height;

                if (width > height) {
                    if (width > maxWidth) {
                        height *= maxWidth / width;
                        width = maxWidth;
                    }
                } else {
                    if (height > maxHeight) {
                        width *= maxHeight / height;
                        height = maxHeight;
                    }
                }

                canvas.width = width;
                canvas.height = height;
                ctx.drawImage(img, 0, 0, width, height);
                
                // Convert to base64 with reduced quality
                compressedProof = canvas.toDataURL('image/jpeg', 0.6);
            }

            // Compress accomplish proof if it exists
            if (reportData.accomplish_proof) {
                const img = new Image();
                img.src = reportData.accomplish_proof;
                
                await new Promise((resolve, reject) => {
                    img.onload = resolve;
                    img.onerror = reject;
                });

                const canvas = document.createElement('canvas');
                const ctx = canvas.getContext('2d');
                
                const maxWidth = 800;
                const maxHeight = 800;
                let width = img.width;
                let height = img.height;

                if (width > height) {
                    if (width > maxWidth) {
                        height *= maxWidth / width;
                        width = maxWidth;
                    }
                } else {
                    if (height > maxHeight) {
                        width *= maxHeight / height;
                        height = maxHeight;
                    }
                }

                canvas.width = width;
                canvas.height = height;
                ctx.drawImage(img, 0, 0, width, height);
                
                compressedAccomplishProof = canvas.toDataURL('image/jpeg', 0.6);
            }

            // Send approval request with compressed images
            const response = await fetch(`http://localhost:5000/api/report/${reportId}/approve`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    ...reportData,
                    proof: compressedProof,
                    accomplish_proof: compressedAccomplishProof
                })
            });

            if (response.ok) {
                setReports(reports.filter(report => report.id !== reportId));
                showApprovalToast(`Report from ${clientName} has been approved successfully`);
                if (modal) {
                    modal.hide();
                }
                if (accomplishedModal) {
                    accomplishedModal.hide();
                }
            } else {
                throw new Error('Failed to approve report');
            }
        } catch (error) {
            console.error('Error approving report:', error);
            showApprovalToast('Failed to approve report. Please try again.', 'error');
        } finally {
            setIsLoading(false);
            setSelectedReport(null);
        }
    };

    /* eslint-disable no-unused-vars */
    const openApprovalModal = (report) => {
        setSelectedReport(report);
        if (modal) {
            modal.show();
        }
    };

    const NotificationBadge = ({ count }) => {
        if (count === 0) return null;
        return (
            <span className="notification-badge">
                {count}
            </span>
        );
    };
    /* eslint-enable no-unused-vars */

    const handleRefresh = async () => {
        setIsRefreshing(true);
        try {
            await fetchReports();
        } finally {
            setIsRefreshing(false);
        }
    };

    if (isLoading) {
        return (
            <div className="loading-state">
                <div className="spinner"></div>
                <p>Loading reports...</p>
            </div>
        );
    }

    if (error) {
        return (
            <div className="error-state">
                <i className="bi bi-exclamation-circle"></i>
                <p>{error}</p>
                <button 
                    onClick={() => window.location.reload()}
                    className="retry-button"
                >
                    Retry
                </button>
            </div>
        );
    }

    return (
        <div className="d-flex">
            <ReportNav />
            <div className="container mt-4" style={{ marginLeft: '250px', width: 'calc(100% - 250px)' }}>
                {/* Approval Modal */}
                <div className="modal fade" ref={modalRef} tabIndex="-1" aria-labelledby="approvalModalLabel" aria-hidden="true">
                    <div className="modal-dialog modal-dialog-centered">
                        <div className="modal-content">
                            <div className="modal-header">
                                <h5 className="modal-title" id="approvalModalLabel">Confirm Approval</h5>
                                <button 
                                    type="button" 
                                    className="btn-close" 
                                    onClick={() => modal && modal.hide()}
                                    aria-label="Close"
                                ></button>
                            </div>
                            <div className="modal-body">
                                {selectedReport && (
                                    <div className="approval-confirmation">
                                        <i className="bi bi-check-circle-fill text-success mb-3" style={{ fontSize: '2rem' }}></i>
                                        <p>Are you sure you want to approve the maintenance report from:</p>
                                        <h4 className="client-name mb-3">{selectedReport.client_name}</h4>
                                        <div className="report-summary">
                                            <p><strong>Service:</strong> {selectedReport['nature of service']}</p>
                                            <p><strong>Location:</strong> {selectedReport.address}</p>
                                            <p><strong>Date:</strong> {new Date(selectedReport.date).toLocaleDateString()}</p>
                                        </div>
                                    </div>
                                )}
                            </div>
                            <div className="modal-footer">
                                <button 
                                    type="button" 
                                    className="btn btn-secondary" 
                                    onClick={() => modal && modal.hide()}
                                >
                                    Cancel
                                </button>
                                <button 
                                    type="button" 
                                    className="btn btn-success"
                                    onClick={() => selectedReport && handleApprove(selectedReport.id, selectedReport.client_name)}
                                    disabled={isLoading}
                                >
                                    {isLoading ? (
                                        <>
                                            <span className="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>
                                            Approving...
                                        </>
                                    ) : (
                                        <>
                                            <i className="bi bi-check-lg me-2"></i>
                                            Confirm Approval
                                        </>
                                    )}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Toast Notification */}
                <div className="toast-container position-fixed bottom-0 end-0 p-3">
                    <div 
                        ref={toastRef}
                        className={`toast align-items-center text-white bg-${approvalStatus.type === 'error' ? 'danger' : 'success'} border-0`}
                        role="alert" 
                        aria-live="assertive" 
                        aria-atomic="true"
                    >
                        <div className="d-flex">
                            <div className="toast-body">
                                <i className={`bi bi-${approvalStatus.type === 'error' ? 'exclamation-circle' : 'check-circle'} me-2`}></i>
                                {approvalStatus.message}
                            </div>
                            <button type="button" className="btn-close btn-close-white me-2 m-auto" data-bs-dismiss="toast" aria-label="Close"></button>
                        </div>
                    </div>
                </div>

                <motion.div 
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="container mt-4"
                >
                    <div className="modern-dashboard">
                        <header className="dashboard-header" role="banner">
                            <div className="header-content">
                                <div className="header-title">
                                    <i className="bi bi-clipboard-check" aria-hidden="true"></i>
                                    <div>
                                        <h1>Maintenance Reports</h1>
                                        <p>Review and manage active maintenance requests</p>
                                    </div>
                                </div>
                                <div className="header-controls d-flex align-items-center gap-3">
                                    <div className="search-container">
                                      
                                    </div>
                                </div>
                                <div className="d-flex align-items-center gap-3">
                                    <button 
                                        className="btn btn-primary refresh-button"
                                        onClick={handleRefresh}
                                        disabled={isRefreshing}
                                        aria-label={isRefreshing ? "Refreshing content..." : "Refresh content"}
                                        title="Click to refresh the list"
                                    >
                                        <div className="d-flex align-items-center gap-2">
                                            <i className={`bi bi-arrow-repeat ${isRefreshing ? 'spin' : ''}`}></i>
                                            <span className="button-text">
                                                {isRefreshing ? 'Refreshing...' : 'Refresh'}
                                            </span>
                                        </div>
                                    </button>
                                    <div className="report-counter" role="status" aria-label={`${reports.length} Reports pending`}>
                                        {reports.length} {reports.length === 1 ? 'Report' : 'Reports'}
                                    </div>
                                </div>
                            </div>
                        </header>

                        {reports.length > 0 ? (
                            <div className="reports-grid" role="list">
                                {reports.map((report, index) => (
                                    <motion.div 
                                        key={report.id || index}
                                        initial={{ y: 20, opacity: 0 }}
                                        animate={{ y: 0, opacity: 1 }}
                                        transition={{ delay: index * 0.1 }}
                                        className="report-card"
                                        role="listitem"
                                    >
                                        <div className="card-content-wrapper">
                                            <div className="report-image-section">
                                                <div className="report-image-container">
                                                    {report.proof ? (
                                                        <img 
                                                            src={report.proof.startsWith('data:') ? report.proof : `data:${report.proof_type};base64,${report.proof}`}
                                                            alt={`Maintenance report proof for ${report.client_name}`}
                                                            className="report-proof-image"
                                                            onError={(e) => {
                                                                e.target.onerror = null;
                                                                e.target.src = ReportIcon;
                                                            }}
                                                        />
                                                    ) : (
                                                        <div className="no-proof-placeholder">
                                                            <i className="bi bi-image" aria-hidden="true"></i>
                                                            <span>No image available</span>
                                                        </div>
                                                    )}
                                                </div>
                                            </div>

                                            <div className="report-content-section">
                                                <div className="card-header">
                                                    <h2 className="client-name">
                                                        {report.client_name}
                                                    </h2>
                                                    <span className={`status-pill ${
                                                        report.status === 'working' ? 'status-working' : 
                                                        report.status === 'completed' ? 'status-completed' : ''
                                                    }`}>
                                                        {report.status === 'working' ? 'Working on it' : 
                                                        report.status === 'completed' ? 'Completed' : 'Pending Review'}
                                                    </span>
                                                </div>

                                                {/* Update the notification section */}
                                                {(report.status === 'working' || report.status === 'completed') && report.plumber_username && (
                                                    <div className="plumber-notification">
                                                        <i className={`bi ${report.status === 'completed' ? 'bi-check-circle-fill' : 'bi-person-check-fill'}`}></i>
                                                        <span>
                                                            {report.status === 'completed' 
                                                                ? `${report.plumber_username} completed this report`
                                                                : `${report.plumber_username} accepted this report`
                                                            }
                                                        </span>
                                                    </div>
                                                )}

                                                <div className="report-info">
                                                    <div className="info-group">
                                                        <div className="info-row">
                                                            <span className="info-label">Date</span>
                                                            <span className="info-content">
                                                                {new Date(report.date).toLocaleDateString(undefined, {
                                                                    year: 'numeric',
                                                                    month: 'long',
                                                                    day: 'numeric'
                                                                })}
                                                            </span>
                                                        </div>
                                                        <div className="info-row">
                                                            <span className="info-label">Location</span>
                                                            <span className="info-content">{report.address}</span>
                                                        </div>
                                                    </div>
                                                    <div className="info-group">
                                                        <div className="info-row">
                                                            <span className="info-label">Contact</span>
                                                            <span className="info-content">{report['contact no.'] || 'Not provided'}</span>
                                                        </div>
                                                        <div className="info-row">
                                                            <span className="info-label">Service</span>
                                                            <span className="info-content service-type">{report['nature of service']}</span>
                                                        </div>
                                                    </div>
                                                    <div className="description-section">
                                                        <div className="info-row">
                                                            <span className="info-label">Details</span>
                                                            <p className="info-content description-text">
                                                                {report.service_description || 'No description provided'}
                                                            </p>
                                                        </div>
                                                    </div>
                                                </div>

                                                <div className="card-actions">
                                                    <button 
                                                        className="btn btn-primary"
                                                        onClick={() => handleView(report)}
                                                        aria-label={`View location for ${report.client_name}'s report`}
                                                    >
                                                        <i className="bi bi-map" aria-hidden="true"></i>
                                                        View Location
                                                    </button>
                                                    
                                                    {report.status === 'completed' && (
                                                        <button 
                                                            className="btn btn-info"
                                                            onClick={() => handleViewAccomplished(report)}
                                                            aria-label={`View accomplished report from ${report.client_name}`}
                                                        >
                                                            <i className="bi bi-file-earmark-check" aria-hidden="true"></i>
                                                            View Accomplished Report
                                                        </button>
                                                    )}
                                                </div>
                                            </div>
                                        </div>
                                    </motion.div>
                                ))}
                            </div>
                        ) : (
                            <motion.div 
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                className="empty-state"
                                role="status"
                            >
                                <i className="bi bi-inbox" aria-hidden="true"></i>
                                <h2>No Reports Yet</h2>
                                <p>There are currently no maintenance reports to review</p>
                            </motion.div>
                        )}
                    </div>
                </motion.div>

                <div 
                    className="modal fade accomplished-modal" 
                    ref={accomplishedModalRef} 
                    tabIndex="-1" 
                    aria-labelledby="accomplishedModalLabel" 
                    aria-hidden="true"
                >
                    <div className="modal-dialog modal-dialog-centered modal-lg">
                        <div className="modal-content">
                            {accomplishedDetails && (
                                <>
                                    <div className="modal-header bg-primary text-white">
                                        <h5 className="modal-title" id="accomplishedModalLabel">
                                            <i className="bi bi-file-earmark-check me-2"></i>
                                            Accomplished Report Details
                                        </h5>
                                        <button 
                                            type="button" 
                                            className="btn-close" 
                                            data-bs-dismiss="modal" 
                                            aria-label="Close"
                                        ></button>
                                    </div>
                                    <div className="modal-body">
                                        <div className="arm-modal-body">
                                            {/* Maintenance Order Section */}
                                            <div className="arm-modal-section">
                                                <h3 className="arm-section-title">
                                                    <i className="bi bi-clipboard-data"></i>
                                                    Maintenance Order Details
                                                </h3>
                                                <div className="maintenance-details-grid">
                                                    <div className="detail-item">
                                                        <div className="detail-label">Client Name</div>
                                                        <div className="detail-value">{accomplishedDetails.mainReport.client_name}</div>
                                                    </div>
                                                    <div className="detail-item">
                                                        <div className="detail-label">Contact Number</div>
                                                        <div className="detail-value">{accomplishedDetails.mainReport['contact no.']}</div>
                                                    </div>
                                                    <div className="detail-item">
                                                        <div className="detail-label">Location</div>
                                                        <div className="detail-value">{accomplishedDetails.mainReport.address}</div>
                                                    </div>
                                                    <div className="detail-item">
                                                        <div className="detail-label">Service Type</div>
                                                        <div className="detail-value">{accomplishedDetails.mainReport['nature of service']}</div>
                                                    </div>
                                                </div>

                                                <div className="description-container mt-3">
                                                    <div className="detail-label">Service Description</div>
                                                    <div className="detail-value">
                                                        {accomplishedDetails.mainReport.service_description || 'No description provided'}
                                                    </div>
                                                </div>
                                            </div>

                                            {/* Accomplishment Section */}
                                            <div className="arm-modal-section">
                                                <h3 className="arm-section-title">
                                                    <i className="bi bi-check2-circle"></i>
                                                    Accomplishment Details
                                                </h3>
                                                <div className="maintenance-details-grid">
                                                    <div className="detail-item">
                                                        <div className="detail-label">Departure Time</div>
                                                        <div className="detail-value">
                                                            {accomplishedDetails.accomplishmentDetails.departure_time}
                                                        </div>
                                                    </div>
                                                    <div className="detail-item">
                                                        <div className="detail-label">Arrival Time</div>
                                                        <div className="detail-value">
                                                            {accomplishedDetails.accomplishmentDetails.arrival_time}
                                                        </div>
                                                    </div>
                                                    <div className="detail-item">
                                                        <div className="detail-label">Completion Date</div>
                                                        <div className="detail-value">
                                                            {new Date(accomplishedDetails.accomplishmentDetails.accomplish_date).toLocaleDateString()}
                                                        </div>
                                                    </div>
                                                    <div className="detail-item">
                                                        <div className="detail-label">Plumber</div>
                                                        <div className="detail-value">
                                                            <i className="bi bi-person-check me-1"></i>
                                                            {accomplishedDetails.mainReport.plumber_username}
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>

                                            {/* Proof Section */}
                                            <div className="arm-modal-section">
                                                <h3 className="arm-section-title">
                                                    <i className="bi bi-images"></i>
                                                    Service Documentation
                                                </h3>
                                                <div className="proof-grid">
                                                    <div className="proof-item">
                                                        <span className="proof-label">Before Service</span>
                                                        <img 
                                                            src={accomplishedDetails.mainReport.proof?.startsWith('data:') 
                                                                ? accomplishedDetails.mainReport.proof 
                                                                : `data:${accomplishedDetails.mainReport.proof_type};base64,${accomplishedDetails.mainReport.proof}`}
                                                            alt="Before service" 
                                                            className="proof-image"
                                                        />
                                                    </div>
                                                    <div className="proof-item">
                                                        <span className="proof-label">After Service</span>
                                                        <img 
                                                            src={accomplishedDetails.accomplishmentDetails.accomplish_proof?.startsWith('data:') 
                                                                ? accomplishedDetails.accomplishmentDetails.accomplish_proof 
                                                                : `data:${accomplishedDetails.accomplishmentDetails.proof_type};base64,${accomplishedDetails.accomplishmentDetails.accomplish_proof}`}
                                                            alt="After service" 
                                                            className="proof-image"
                                                        />
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                    <div className="modal-footer arm-modal-footer">
                                        <button 
                                            type="button" 
                                            className="approve-button"
                                            onClick={() => handleApprove(accomplishedDetails.mainReport.id, accomplishedDetails.mainReport.client_name)}
                                        >
                                            <i className="bi bi-check-circle me-2"></i>
                                            Approve Report
                                        </button>
                                    </div>
                                </>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default ReportingList;

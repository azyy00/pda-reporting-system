import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import ReportIcon from '../assets/profile-picture.png';
import './styles/reporting-list.css';
import './styles/modal.css';
import { motion } from 'framer-motion';
import 'bootstrap/dist/css/bootstrap.min.css';
import 'bootstrap/dist/js/bootstrap.bundle.min.js';
import ReportNav from './ReportNav.js';
import { resolveMediaSource } from '../utils/media.js';
import { apiUrl } from '../utils/api.js';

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

const ReportingList = () => {
    const [reports, setReports] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState(null);
    const [selectedReport, setSelectedReport] = useState(null);
    const [detailReport, setDetailReport] = useState(null);
    const [approvalStatus, setApprovalStatus] = useState({ show: false, message: '', type: '' });
    const modalRef = useRef(null);
    const toastRef = useRef(null);
    const [modal, setModal] = useState(null);
    const navigate = useNavigate();
    const [accomplishedDetails, setAccomplishedDetails] = useState(null);
    const [toastInstance, setToastInstance] = useState(null);
    const [isRefreshing, setIsRefreshing] = useState(false);

    useEffect(() => {
        if (!detailReport && !accomplishedDetails) {
            return undefined;
        }

        const originalOverflow = document.body.style.overflow;
        const handleEscape = (event) => {
            if (event.key === 'Escape') {
                if (accomplishedDetails) {
                    setAccomplishedDetails(null);
                } else {
                    setDetailReport(null);
                }
            }
        };

        document.body.style.overflow = 'hidden';
        window.addEventListener('keydown', handleEscape);

        return () => {
            document.body.style.overflow = originalOverflow;
            window.removeEventListener('keydown', handleEscape);
        };
    }, [detailReport, accomplishedDetails]);

    useEffect(() => {
        const preloadBootstrap = async () => {
            try {
                await waitForBootstrap();
            } catch (error) {
                console.error('Bootstrap preload failed:', error);
            }
        };

        preloadBootstrap();
    }, []);

    const handleViewAccomplished = async (report) => {
        try {
            const response = await fetch(apiUrl(`/api/reports/${report.id}/accomplished`));
            if (!response.ok) {
                throw new Error('Failed to fetch accomplished report details');
            }
            const data = await response.json();
            setAccomplishedDetails({
                mainReport: report,
                accomplishmentDetails: data
            });
        } catch (error) {
            console.error('Error:', error);
            showApprovalToast(error.message || 'Error viewing accomplished report', 'error');
        }
    };

    const fetchReports = async () => {
        try {
            setIsLoading(true);
            const response = await fetch(apiUrl('/api/reports'));
            if (response.ok) {
                const data = await response.json();
                setReports(
                    [...data].sort((left, right) => new Date(right.date) - new Date(left.date))
                );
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
            if (modalRef.current && toastRef.current) {
                try {
                    const bootstrap = await waitForBootstrap();
                    
                    const modalInstance = new bootstrap.Modal(modalRef.current);
                    
                    setModal(modalInstance);

                    const toast = new bootstrap.Toast(toastRef.current, {
                        autohide: true,
                        delay: 3000
                    });
                    setToastInstance(toast);

                    return () => {
                        modalInstance.dispose();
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
            const response = await fetch(apiUrl(`/api/reports/${report.id}`));
            if (response.ok) {
                const reportDetails = await response.json();
                if (reportDetails.location) {
                    // Format the proof data properly before navigation
                    const formattedProof = resolveMediaSource(reportDetails.proof, reportDetails.proof_type);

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

    const openReportModal = (report) => {
        setDetailReport(report);
    };

    const closeReportModal = () => {
        setDetailReport(null);
    };

    const closeAccomplishedModal = () => {
        setAccomplishedDetails(null);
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
            const reportResponse = await fetch(apiUrl(`/api/reports/${reportId}`));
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
                img.src = resolveMediaSource(reportData.proof, reportData.proof_type);
                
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
            const response = await fetch(apiUrl(`/api/report/${reportId}/approve`), {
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
                setReports((currentReports) => currentReports.filter((report) => report.id !== reportId));
                showApprovalToast(`Report from ${clientName} has been approved successfully`);
                if (modal) {
                    modal.hide();
                }
                setAccomplishedDetails(null);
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

    const openApprovalModal = (report) => {
        setSelectedReport(report);
        if (modal) {
            modal.show();
        }
    };

    const handleApproveFromDetails = (report) => {
        closeReportModal();
        window.setTimeout(() => {
            openApprovalModal(report);
        }, 120);
    };

    const handleViewLocationFromDetails = (report) => {
        closeReportModal();
        handleView(report);
    };

    const handleViewAccomplishedFromDetails = (report) => {
        closeReportModal();
        handleViewAccomplished(report);
    };

    const handleRefresh = async () => {
        setIsRefreshing(true);
        try {
            await fetchReports();
        } finally {
            setIsRefreshing(false);
        }
    };

    const formatReportDate = (value) =>
        new Date(value).toLocaleDateString(undefined, {
            year: 'numeric',
            month: 'short',
            day: 'numeric'
        });

    const getStatusLabel = (status) => {
        if (status === 'working') {
            return 'Working on it';
        }

        if (status === 'completed') {
            return 'Completed';
        }

        return 'Pending Review';
    };

    const getStatusClass = (status) => {
        if (status === 'working') {
            return 'status-working';
        }

        if (status === 'completed') {
            return 'status-completed';
        }

        return 'status-pending';
    };

    const getImageSource = (binaryValue, mimeType = 'image/jpeg') =>
        resolveMediaSource(binaryValue, mimeType);

    const getProofSource = (report) => getImageSource(report.proof, report.proof_type) || ReportIcon;

    const getAccomplishProofSource = (details) =>
        getImageSource(details?.accomplish_proof, details?.proof_type);

    const formatLongDate = (value) =>
        new Date(value).toLocaleDateString(undefined, {
            year: 'numeric',
            month: 'long',
            day: 'numeric'
        });

    if (isLoading) {
        return (
            <div className="admin-page-shell reporting-list-page">
                <ReportNav />
                <div className="admin-page-content">
                    <section className="admin-page-panel">
                        <div className="loading-state">
                            <div className="spinner"></div>
                            <p>Loading reports...</p>
                        </div>
                    </section>
                </div>
            </div>
        );
    }

    if (error) {
        return (
            <div className="admin-page-shell reporting-list-page">
                <ReportNav />
                <div className="admin-page-content">
                    <section className="admin-page-panel">
                        <div className="error-state">
                            <i className="bi bi-exclamation-circle"></i>
                            <p>{error}</p>
                            <button 
                                onClick={fetchReports}
                                className="retry-button"
                            >
                                Retry
                            </button>
                        </div>
                    </section>
                </div>
            </div>
        );
    }

    return (
        <div className="admin-page-shell reporting-list-page">
            <ReportNav />
            <div className="admin-page-content">
                {detailReport && (
                    <div
                        className="report-view-modal-overlay"
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="pendingReportModalTitle"
                        onClick={closeReportModal}
                    >
                        <div
                            className="report-view-modal"
                            onClick={(event) => event.stopPropagation()}
                        >
                            <div className="report-view-modal-header">
                                <div className="report-view-modal-copy">
                                    <span className="report-view-modal-kicker">Pending report details</span>
                                    <h2 id="pendingReportModalTitle">{detailReport.client_name}</h2>
                                    <p>{detailReport.address || 'No address provided'}</p>
                                </div>
                                <button
                                    type="button"
                                    className="report-view-modal-close"
                                    onClick={closeReportModal}
                                    aria-label="Close report details"
                                >
                                    <i className="bi bi-x-lg" aria-hidden="true"></i>
                                </button>
                            </div>

                            <div className="report-view-modal-body">
                                <div className="report-view-proof-panel">
                                    <div className="report-view-proof-frame">
                                        {detailReport.proof ? (
                                            <img
                                                src={getProofSource(detailReport)}
                                                alt={`Proof for ${detailReport.client_name}`}
                                                className="report-view-proof-image"
                                                onError={(event) => {
                                                    event.target.onerror = null;
                                                    event.target.src = ReportIcon;
                                                }}
                                            />
                                        ) : (
                                            <div className="report-view-proof-empty">
                                                <i className="bi bi-image" aria-hidden="true"></i>
                                                <span>No proof image uploaded</span>
                                            </div>
                                        )}
                                    </div>

                                    {(detailReport.status === 'working' || detailReport.status === 'completed') &&
                                        detailReport.plumber_username && (
                                            <div className="plumber-notification report-view-notification">
                                                <i
                                                    className={`bi ${
                                                        detailReport.status === 'completed'
                                                            ? 'bi-check-circle-fill'
                                                            : 'bi-person-check-fill'
                                                    }`}
                                                ></i>
                                                <span>
                                                    {detailReport.status === 'completed'
                                                        ? `${detailReport.plumber_username} completed this report`
                                                        : `${detailReport.plumber_username} accepted this report`}
                                                </span>
                                            </div>
                                        )}

                                    <div className="report-view-description-card">
                                        <span className="report-view-label">Incident description</span>
                                        <p className="report-view-description">
                                            {detailReport.service_description || 'No description provided'}
                                        </p>
                                    </div>
                                </div>

                                <div className="report-view-details-panel">
                                    <div className="report-view-summary-bar">
                                        <span className={`status-pill ${getStatusClass(detailReport.status)}`}>
                                            {getStatusLabel(detailReport.status)}
                                        </span>
                                        <span className="service-chip">
                                            {detailReport['nature of service'] || 'Service not specified'}
                                        </span>
                                    </div>

                                    <div className="report-view-grid">
                                        <div className="report-view-field">
                                            <span className="report-view-label">Client</span>
                                            <strong className="report-view-value">{detailReport.client_name}</strong>
                                        </div>
                                        <div className="report-view-field">
                                            <span className="report-view-label">Date filed</span>
                                            <strong className="report-view-value">
                                                {formatReportDate(detailReport.date)}
                                            </strong>
                                        </div>
                                        <div className="report-view-field">
                                            <span className="report-view-label">Contact number</span>
                                            <span className="report-view-value">
                                                {detailReport['contact no.'] || 'Not provided'}
                                            </span>
                                        </div>
                                        <div className="report-view-field">
                                            <span className="report-view-label">Coordinates</span>
                                            <span className="report-view-value">
                                                {detailReport.location || 'No coordinates saved'}
                                            </span>
                                        </div>
                                        <div className="report-view-field report-view-field-wide">
                                            <span className="report-view-label">Complete address</span>
                                            <span className="report-view-value">
                                                {detailReport.address || 'No address provided'}
                                            </span>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            <div className="report-view-modal-footer">
                                <p className="report-view-footer-note">
                                    Open the route map when you are ready to inspect the exact incident point.
                                </p>
                                <div className="report-view-footer-actions">
                                    {detailReport.status !== 'completed' && (
                                        <button
                                            type="button"
                                            className="btn btn-outline-success compact-action-button"
                                            onClick={() => handleApproveFromDetails(detailReport)}
                                        >
                                            <i className="bi bi-check2-circle" aria-hidden="true"></i>
                                            Approve report
                                        </button>
                                    )}
                                    <button
                                        type="button"
                                        className="btn btn-primary compact-action-button"
                                        onClick={() => handleViewLocationFromDetails(detailReport)}
                                    >
                                        <i className="bi bi-map" aria-hidden="true"></i>
                                        View map
                                    </button>
                                    {detailReport.status === 'completed' && (
                                        <button
                                            type="button"
                                            className="btn btn-success compact-action-button"
                                            onClick={() => handleViewAccomplishedFromDetails(detailReport)}
                                        >
                                            <i className="bi bi-file-earmark-check" aria-hidden="true"></i>
                                            View accomplished
                                        </button>
                                    )}
                                </div>
                            </div>
                        </div>
                    </div>
                )}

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

                <motion.section 
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="admin-page-panel reporting-list-panel"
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
                            <div className="reports-list" role="list">
                                {reports.map((report, index) => (
                                    <motion.article
                                        key={report.id || index}
                                        initial={{ y: 20, opacity: 0 }}
                                        animate={{ y: 0, opacity: 1 }}
                                        transition={{ delay: index * 0.04 }}
                                        className="report-row"
                                        role="listitem"
                                    >
                                        <div className="report-row-media">
                                            <div className="report-thumb">
                                                <img
                                                    src={getProofSource(report)}
                                                    alt={`Maintenance report proof for ${report.client_name}`}
                                                    className="report-thumb-image"
                                                    onError={(event) => {
                                                        event.target.onerror = null;
                                                        event.target.src = ReportIcon;
                                                    }}
                                                />
                                            </div>
                                        </div>

                                        <div className="report-row-main">
                                            <div className="report-row-top">
                                                <div className="report-row-heading">
                                                    <div className="report-row-title-line">
                                                        <h2 className="report-row-name">{report.client_name}</h2>
                                                        <span className="service-chip">
                                                            {report['nature of service'] || 'Service not specified'}
                                                        </span>
                                                    </div>
                                                    <p className="report-row-address">
                                                        <i className="bi bi-geo-alt" aria-hidden="true"></i>
                                                        <span>{report.address || 'No address provided'}</span>
                                                    </p>
                                                </div>
                                                <div className="report-row-meta">
                                                    <span className={`status-pill ${getStatusClass(report.status)}`}>
                                                        {getStatusLabel(report.status)}
                                                    </span>
                                                    <span className="report-row-date">
                                                        <i className="bi bi-calendar3" aria-hidden="true"></i>
                                                        {formatReportDate(report.date)}
                                                    </span>
                                                </div>
                                            </div>

                                            {(report.status === 'working' || report.status === 'completed') &&
                                                report.plumber_username && (
                                                    <div className="plumber-notification">
                                                        <i
                                                            className={`bi ${
                                                                report.status === 'completed'
                                                                    ? 'bi-check-circle-fill'
                                                                    : 'bi-person-check-fill'
                                                            }`}
                                                        ></i>
                                                        <span>
                                                            {report.status === 'completed'
                                                                ? `${report.plumber_username} completed this report`
                                                                : `${report.plumber_username} accepted this report`}
                                                        </span>
                                                    </div>
                                                )}

                                            <div className="report-row-details">
                                                <span className="metric-chip">
                                                    <strong>Contact:</strong> {report['contact no.'] || 'Not provided'}
                                                </span>
                                                <span className="metric-chip">
                                                    <strong>Coordinates:</strong> {report.location || 'No pin saved'}
                                                </span>
                                            </div>

                                            <p className="report-row-description">
                                                {report.service_description || 'No description provided'}
                                            </p>
                                        </div>

                                        <div className="report-row-actions">
                                            <button
                                                type="button"
                                                className="btn btn-light compact-action-button btn-view-report"
                                                onClick={() => openReportModal(report)}
                                                aria-label={`View pending report details for ${report.client_name}`}
                                            >
                                                <i className="bi bi-file-earmark-text" aria-hidden="true"></i>
                                                View report
                                            </button>
                                            <button
                                                type="button"
                                                className="btn btn-primary compact-action-button"
                                                onClick={() => handleView(report)}
                                                aria-label={`Open route map for ${report.client_name}`}
                                            >
                                                <i className="bi bi-map" aria-hidden="true"></i>
                                                View map
                                            </button>
                                            {report.status === 'completed' && (
                                                <button
                                                    type="button"
                                                    className="btn btn-success compact-action-button"
                                                    onClick={() => handleViewAccomplished(report)}
                                                    aria-label={`View accomplished report from ${report.client_name}`}
                                                >
                                                    <i className="bi bi-file-earmark-check" aria-hidden="true"></i>
                                                    Accomplished
                                                </button>
                                            )}
                                        </div>
                                    </motion.article>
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
                </motion.section>

                {accomplishedDetails && (
                    <div
                        className="arm-overlay"
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="accomplishedModalLabel"
                        onClick={closeAccomplishedModal}
                    >
                        <div
                            className="arm-shell"
                            onClick={(event) => event.stopPropagation()}
                        >
                            <div className="arm-modal-content">
                                    <div className="arm-modal-header">
                                        <div className="arm-modal-header-copy">
                                            <span className="arm-modal-kicker">Completed field report</span>
                                            <div className="arm-modal-title-row">
                                                <h5 className="modal-title arm-modal-title" id="accomplishedModalLabel">
                                                    Accomplished Report
                                                </h5>
                                                <span className="arm-modal-status-chip">Ready for approval</span>
                                            </div>
                                            <p>
                                                {accomplishedDetails.mainReport.client_name} •{' '}
                                                {accomplishedDetails.mainReport['nature of service']} •{' '}
                                                {accomplishedDetails.mainReport.address}
                                            </p>
                                        </div>
                                        <button 
                                            type="button" 
                                            className="arm-modal-close"
                                            onClick={closeAccomplishedModal}
                                            aria-label="Close accomplished report"
                                        >
                                            <i className="bi bi-x-lg" aria-hidden="true"></i>
                                        </button>
                                    </div>
                                    <div className="arm-modal-body">
                                        <div className="arm-modal-layout">
                                            <div className="arm-modal-main">
                                                <div className="arm-modal-section">
                                                    <div className="arm-section-heading">
                                                        <div>
                                                            <span className="arm-section-kicker">Maintenance order</span>
                                                            <h3 className="arm-section-title">Submitted report details</h3>
                                                        </div>
                                                    </div>
                                                    <div className="maintenance-details-grid">
                                                        <div className="detail-item">
                                                            <div className="detail-label">Client Name</div>
                                                            <div className="detail-value">{accomplishedDetails.mainReport.client_name}</div>
                                                        </div>
                                                        <div className="detail-item">
                                                            <div className="detail-label">Contact Number</div>
                                                            <div className="detail-value">{accomplishedDetails.mainReport['contact no.'] || 'Not provided'}</div>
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

                                                    <div className="arm-modal-description">
                                                        <div className="detail-label">Service Description</div>
                                                        <div className="detail-value">
                                                            {accomplishedDetails.mainReport.service_description || 'No description provided'}
                                                        </div>
                                                    </div>
                                                </div>

                                                <div className="arm-modal-section">
                                                    <div className="arm-section-heading">
                                                        <div>
                                                            <span className="arm-section-kicker">Work log</span>
                                                            <h3 className="arm-section-title">Accomplishment details</h3>
                                                        </div>
                                                    </div>
                                                    <div className="maintenance-details-grid">
                                                        <div className="detail-item">
                                                            <div className="detail-label">Departure Time</div>
                                                            <div className="detail-value">
                                                                {accomplishedDetails.accomplishmentDetails.departure_time || 'Not provided'}
                                                            </div>
                                                        </div>
                                                        <div className="detail-item">
                                                            <div className="detail-label">Arrival Time</div>
                                                            <div className="detail-value">
                                                                {accomplishedDetails.accomplishmentDetails.arrival_time || 'Not provided'}
                                                            </div>
                                                        </div>
                                                        <div className="detail-item">
                                                            <div className="detail-label">Completion Date</div>
                                                            <div className="detail-value">
                                                                {formatLongDate(accomplishedDetails.accomplishmentDetails.accomplish_date)}
                                                            </div>
                                                        </div>
                                                        <div className="detail-item">
                                                            <div className="detail-label">Assigned Plumber</div>
                                                            <div className="detail-value">
                                                                {accomplishedDetails.mainReport.plumber_username || 'Not assigned'}
                                                            </div>
                                                        </div>
                                                    </div>
                                                </div>

                                                <div className="arm-modal-section">
                                                    <div className="arm-section-heading">
                                                        <div>
                                                            <span className="arm-section-kicker">Documentation</span>
                                                            <h3 className="arm-section-title">Before and after proof</h3>
                                                        </div>
                                                    </div>
                                                    <div className="arm-proof-grid">
                                                        <div className="arm-proof-card">
                                                            <span className="arm-proof-label">Before service</span>
                                                            {getProofSource(accomplishedDetails.mainReport) ? (
                                                                <img 
                                                                    src={getProofSource(accomplishedDetails.mainReport)}
                                                                    alt="Before service" 
                                                                    className="arm-proof-image"
                                                                    onError={(event) => {
                                                                        event.target.onerror = null;
                                                                        event.target.src = ReportIcon;
                                                                    }}
                                                                />
                                                            ) : (
                                                                <div className="arm-proof-empty">
                                                                    <i className="bi bi-image" aria-hidden="true"></i>
                                                                    <span>No before-service image</span>
                                                                </div>
                                                            )}
                                                        </div>
                                                        <div className="arm-proof-card">
                                                            <span className="arm-proof-label">After service</span>
                                                            {getAccomplishProofSource(accomplishedDetails.accomplishmentDetails) ? (
                                                                <img 
                                                                    src={getAccomplishProofSource(accomplishedDetails.accomplishmentDetails)}
                                                                    alt="After service" 
                                                                    className="arm-proof-image"
                                                                    onError={(event) => {
                                                                        event.target.onerror = null;
                                                                        event.target.src = ReportIcon;
                                                                    }}
                                                                />
                                                            ) : (
                                                                <div className="arm-proof-empty">
                                                                    <i className="bi bi-image" aria-hidden="true"></i>
                                                                    <span>No after-service image</span>
                                                                </div>
                                                            )}
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>

                                            <aside className="arm-modal-sidebar">
                                                <div className="arm-sidebar-card arm-sidebar-card-primary">
                                                    <span className="arm-sidebar-kicker">Dispatch summary</span>
                                                    <h6>Ready for admin review</h6>
                                                    <p>
                                                        The plumber has submitted completion details and proof images
                                                        for this maintenance order.
                                                    </p>
                                                </div>

                                                <div className="arm-sidebar-card">
                                                    <div className="arm-sidebar-stat">
                                                        <span>Completion date</span>
                                                        <strong>{formatLongDate(accomplishedDetails.accomplishmentDetails.accomplish_date)}</strong>
                                                    </div>
                                                    <div className="arm-sidebar-stat">
                                                        <span>Plumber</span>
                                                        <strong>{accomplishedDetails.mainReport.plumber_username || 'Not assigned'}</strong>
                                                    </div>
                                                    <div className="arm-sidebar-stat">
                                                        <span>Service type</span>
                                                        <strong>{accomplishedDetails.mainReport['nature of service']}</strong>
                                                    </div>
                                                </div>

                                                <div className="arm-sidebar-card">
                                                    <span className="arm-sidebar-kicker">Exact route point</span>
                                                    <strong className="arm-sidebar-code">
                                                        {accomplishedDetails.mainReport.location || 'No coordinates saved'}
                                                    </strong>
                                                </div>
                                            </aside>
                                        </div>
                                    </div>
                                    <div className="arm-modal-footer">
                                        <div className="arm-modal-footer-copy">
                                            <span>Approve this after confirming the work log and supporting proof.</span>
                                        </div>
                                        <button 
                                            type="button" 
                                            className="approve-button"
                                            onClick={() => handleApprove(accomplishedDetails.mainReport.id, accomplishedDetails.mainReport.client_name)}
                                        >
                                            <i className="bi bi-check-circle" aria-hidden="true"></i>
                                            Approve Report
                                        </button>
                                    </div>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};

export default ReportingList;

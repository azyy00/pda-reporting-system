import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import './styles/accept-report.css';
import { useNavigate } from 'react-router-dom';
import { Modal } from 'bootstrap';
import { resolveMediaSource } from '../utils/media.js';
import { apiUrl } from '../utils/api.js';

const AcceptedReport = ({ currentUser }) => {
    const [acceptedReports, setAcceptedReports] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [selectedReport, setSelectedReport] = useState(null);
    const navigate = useNavigate();
    const modalRef = useRef(null);
    const accomplishModalRef = useRef(null);
    const [selectedReportDetails, setSelectedReportDetails] = useState(null);
    const [departureTime, setDepartureTime] = useState('');
    const [arrivalTime, setArrivalTime] = useState('');
    const [accomplishedDate, setAccomplishedDate] = useState('');
    const [accomplishmentProof, setAccomplishmentProof] = useState(null);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [isRefreshing, setIsRefreshing] = useState(false);

    const fetchAcceptedReports = useCallback(async () => {
        try {
            const response = await fetch(apiUrl('/api/reports'));
            const data = await response.json();
            // Filter reports assigned to this plumber and with 'working' status
            const myReports = data.filter(report => 
                report.plumber_id === currentUser?.id && report.status === 'working'
            );
            setAcceptedReports(myReports);
            setError(null);
            setLoading(false);
        } catch (err) {
            setError('Failed to load your accepted reports');
            setLoading(false);
        }
    }, [currentUser?.id]);

    useEffect(() => {
        fetchAcceptedReports();
    }, [fetchAcceptedReports]);

    const handleViewLocation = (report) => {
        if (report.location) {
            navigate('/map', {
                state: {
                    location: report.location,
                    reportId: report.id,
                    reportDetails: {
                        client_name: report.client_name,
                        address: report.address,
                        contact_no: report['contact no.'],
                        service: report['nature of service'],
                        proof: report.proof,
                        date: report.date,
                        status: 'working',
                        service_description: report.service_description,
                        description: report.description
                    }
                }
            });
        } else {
            alert('Location information not available');
        }
    };

/* eslint-disable no-unused-vars */
    const toggleReportDetails = (report) => {
        setSelectedReport(selectedReport?.id === report.id ? null : report);
    };
/* eslint-enable no-unused-vars */

    const openDetailsModal = (report) => {
        setSelectedReportDetails(report);
        const modalEle = modalRef.current;
        const bsModal = new Modal(modalEle);
        bsModal.show();
    };

    const openAccomplishModal = (report) => {
        setSelectedReportDetails(report);
        const modalEle = accomplishModalRef.current;
        const bsModal = new Modal(modalEle);
        bsModal.show();
    };

    const handleSubmitAccomplishment = async (e) => {
        e.preventDefault();
        if (!selectedReportDetails) return;
    
        setIsSubmitting(true);
        try {
            const file = document.querySelector('.ar-file-input').files[0];
            if (!file) {
                throw new Error('Please select an image file');
            }
    
            // Validate inputs
            if (!departureTime || !arrivalTime || !accomplishedDate) {
                throw new Error('Please fill in all required fields');
            }
    
            // Format date to YYYY-MM-DD
            const formattedDate = new Date(accomplishedDate).toISOString().split('T')[0];
    
            // Process image
            const resizedImage = await new Promise((resolve, reject) => {
                const reader = new FileReader();
                reader.onload = (event) => {
                    const img = new Image();
                    img.onload = () => {
                        const canvas = document.createElement('canvas');
                        const ctx = canvas.getContext('2d');
                        
                        let width = img.width;
                        let height = img.height;
                        
                        if (width > 800) {
                            height = Math.floor(height * (800 / width));
                            width = 800;
                        }
                        if (height > 600) {
                            width = Math.floor(width * (600 / height));
                            height = 600;
                        }
                        
                        canvas.width = width;
                        canvas.height = height;
                        ctx.drawImage(img, 0, 0, width, height);
                        
                        resolve(canvas.toDataURL('image/jpeg', 0.8));
                    };
                    img.onerror = () => reject(new Error('Failed to process image'));
                    img.src = event.target.result;
                };
                reader.onerror = () => reject(new Error('Failed to read file'));
                reader.readAsDataURL(file);
            });
    
            const accomplishmentData = {
                departureTime,
                arrivalTime,
                accomplishedDate: formattedDate,
                proof: resizedImage
            };
    
            console.log('Sending data:', { ...accomplishmentData, proofLength: resizedImage.length });
    
            const response = await fetch(apiUrl(`/api/reports/${selectedReportDetails.id}/accomplish`), {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(accomplishmentData)
            });
    
            const data = await response.json();
    
            if (!response.ok) {
                throw new Error(data.message || data.error || 'Failed to submit accomplishment');
            }
    
            // Success handling
            const modalInstance = Modal.getInstance(accomplishModalRef.current);
            modalInstance.hide();
            await fetchAcceptedReports();
    
            // Reset form
            setDepartureTime('');
            setArrivalTime('');
            setAccomplishedDate('');
            setAccomplishmentProof(null);
    
            alert('Accomplishment report submitted successfully');
        } catch (error) {
            console.error('Submission error:', error);
            alert(error.message || 'Failed to submit accomplishment report');
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleRefresh = async () => {
        setIsRefreshing(true);
        await fetchAcceptedReports();
        setIsRefreshing(false);
    };

    if (loading) return (
        <div className="plumber-screen ar-container">
            <div className="plumber-loading-card ar-loading-screen">
                <div className="spinner"></div>
                <p>Loading your accepted jobs...</p>
            </div>
        </div>
    );

    if (error) return (
        <div className="plumber-screen ar-container">
            <div className="plumber-error-card ar-error-screen">
                <i className="bi bi-exclamation-circle-fill"></i>
                <p>{error}</p>
                <button onClick={fetchAcceptedReports} className="plumber-screen-ghost">
                    <i className="bi bi-arrow-clockwise me-2"></i>
                    Retry
                </button>
            </div>
        </div>
    );

    return (
        <div className="plumber-screen ar-container plumber-accepted-screen">
            <header className="plumber-screen-header ar-header">
                <div className="ar-topline">
                    <span className="plumber-screen-kicker">
                        <i className="bi bi-check2-circle"></i>
                        Active assignments
                    </span>
                    <div className="plumber-screen-actions ar-header-actions">
                        <span className="plumber-screen-chip">
                            <i className="bi bi-briefcase-fill"></i>
                            {acceptedReports.length} Active
                        </span>
                        <button className="plumber-screen-ghost" onClick={handleRefresh} disabled={isRefreshing}>
                            <i className={`bi bi-arrow-clockwise ${isRefreshing ? 'spin' : ''} me-2`}></i>
                            {isRefreshing ? 'Refreshing' : 'Refresh'}
                        </button>
                    </div>
                </div>
                <div className="plumber-screen-title ar-title-block">
                    <h1>My Accepted Jobs</h1>
                    <p>Track assigned work, open the route, and submit accomplished service reports.</p>
                </div>
            </header>

            <section className="plumber-summary-card">
                <div className="plumber-summary-grid">
                    <div className="plumber-summary-stat">
                        <span>Assigned</span>
                        <strong>{acceptedReports.length}</strong>
                    </div>
                    <div className="plumber-summary-stat">
                        <span>Status</span>
                        <strong>{acceptedReports.length ? 'On duty' : 'Available'}</strong>
                    </div>
                    <div className="plumber-summary-stat">
                        <span>Plumber</span>
                        <strong>{currentUser?.username || 'Field plumber'}</strong>
                    </div>
                </div>
            </section>

            <AnimatePresence>
                {acceptedReports.length > 0 ? (
                    <div className="ar-list">
                        {acceptedReports.map((report) => (
                            <motion.div
                                key={report.id}
                                layout
                                initial={{ opacity: 0, y: 10 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, y: -10 }}
                                className="ar-list-item"
                            >
                                <div
                                    className="ar-card-header compact row-style"
                                    onClick={() => openDetailsModal(report)}
                                    role="button"
                                    tabIndex={0}
                                    onKeyDown={(event) => {
                                        if (event.key === 'Enter' || event.key === ' ') {
                                            event.preventDefault();
                                            openDetailsModal(report);
                                        }
                                    }}
                                >
                                    <div className="ar-client-info compact">
                                        <div className="ar-row-heading">
                                            <h2>{report['nature of service'] || 'Assigned job'}</h2>
                                            <span className="ar-report-date">
                                                <i className="bi bi-calendar-event"></i>
                                                {new Date(report.date).toLocaleDateString()}
                                            </span>
                                        </div>
                                        <p className="ar-row-meta">
                                            {report.client_name}
                                            {report.address ? ` - ${report.address}` : ''}
                                        </p>
                                    </div>
                                </div>

                                <div className="ar-card-actions compact">
                                    <button 
                                        className="ar-btn ar-btn-details row-button row-button-outline"
                                        onClick={() => handleViewLocation(report)}
                                    >
                                        View in map
                                    </button>
                                    <button 
                                        className="ar-btn ar-btn-complete row-button"
                                        onClick={() => openAccomplishModal(report)}
                                    >
                                        Accomplish Job
                                    </button>
                                </div>
                            </motion.div>
                        ))}
                    </div>
                ) : (
                    <motion.div 
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        className="ar-empty"
                    >
                        <i className="bi bi-clipboard-x"></i>
                        <h2>No Active Jobs</h2>
                        <p>You haven't accepted any jobs yet.</p>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Details Modal */}
            <div 
                className="modal fade ar-tiktok-modal" 
                ref={modalRef} 
                tabIndex="-1" 
                aria-labelledby="detailsModalLabel" 
                aria-hidden="true"
            >
                <div className="modal-dialog modal-dialog-centered">
                    <div className="modal-content">
                        {selectedReportDetails && (
                            <>
                                <div className="modal-header">
                                    <h5 className="modal-title" id="detailsModalLabel">
                                        Report Details
                                    </h5>
                                    <button 
                                        type="button" 
                                        className="btn-close" 
                                        data-bs-dismiss="modal" 
                                        aria-label="Close"
                                    ></button>
                                </div>
                                <div className="modal-body">
                                    <div className="ar-modal-content">
                                        <div className="ar-modal-info-grid">
                                            <div className="ar-modal-info-item">
                                                <span className="ar-modal-label">Name:</span>
                                                <span className="ar-modal-value">{selectedReportDetails.client_name}</span>
                                            </div>
                                            <div className="ar-modal-info-item">
                                                <span className="ar-modal-label">Contact:</span>
                                                <span className="ar-modal-value">{selectedReportDetails['contact no.']}</span>
                                            </div>
                                            <div className="ar-modal-info-item">
                                                <span className="ar-modal-label">Service:</span>
                                                <span className="ar-modal-value">{selectedReportDetails['nature of service']}</span>
                                            </div>
                                            <div className="ar-modal-info-item">
                                                <span className="ar-modal-label">Address:</span>
                                                <span className="ar-modal-value">{selectedReportDetails.address}</span>
                                            </div>
                                        </div>

                                        {selectedReportDetails.service_description && (
                                            <div className="ar-modal-description">
                                                <span className="ar-modal-label">Description:</span>
                                                <p>{selectedReportDetails.service_description}</p>
                                            </div>
                                        )}

                                        {selectedReportDetails.proof && (
                                            <div className="ar-modal-image-section">
                                                <span className="ar-modal-label">Image:</span>
                                                <div className="ar-modal-image">
                                                    <img 
                                                        src={resolveMediaSource(
                                                            selectedReportDetails.proof,
                                                            selectedReportDetails.proof_type
                                                        )}
                                                        alt="Service request proof" 
                                                    />
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                </div>
                                <div className="modal-footer">
                                    <button 
                                        type="button" 
                                        className="ar-btn ar-btn-location"
                                        onClick={() => handleViewLocation(selectedReportDetails)}
                                        data-bs-dismiss="modal"
                                    >
                                        <i className="bi bi-map"></i>
                                        View Location
                                    </button>
                                </div>
                            </>
                        )}
                    </div>
                </div>
            </div>

            {/* Accomplish Modal */}
            <div 
                className="modal fade ar-tiktok-modal" 
                ref={accomplishModalRef} 
                tabIndex="-1" 
                aria-labelledby="accomplishModalLabel" 
                aria-hidden="true"
            >
                <div className="modal-dialog modal-dialog-centered">
                    <div className="modal-content">
                        {selectedReportDetails && (
                            <>
                                <div className="modal-header">
                                    <h5 className="modal-title" id="accomplishModalLabel">
                                        Accomplish Report
                                    </h5>
                                    <button 
                                        type="button" 
                                        className="btn-close" 
                                        data-bs-dismiss="modal" 
                                        aria-label="Close"
                                    ></button>
                                </div>
                                <div className="modal-body">
                                    <form className="ar-accomplish-form" onSubmit={handleSubmitAccomplishment}>
                                        <div className="ar-form-group">
                                            <label>Actual Time of Departure:</label>
                                            <input 
                                                type="time"
                                                className="ar-time-input"
                                                value={departureTime}
                                                onChange={(e) => setDepartureTime(e.target.value)}
                                                required
                                            />
                                        </div>

                                        <div className="ar-form-group">
                                            <label>Actual Time of Arrival:</label>
                                            <input 
                                                type="time"
                                                className="ar-time-input"
                                                value={arrivalTime}
                                                onChange={(e) => setArrivalTime(e.target.value)}
                                                required
                                            />
                                        </div>

                                        <div className="ar-form-group">
                                            <label>Accomplished Date:</label>
                                            <input 
                                                type="date"
                                                className="ar-date-input"
                                                value={accomplishedDate}
                                                onChange={(e) => setAccomplishedDate(e.target.value)}
                                                required
                                            />
                                        </div>

                                        <div className="ar-form-group">
                                            <label>Proof:</label>
                                            <div className="ar-file-upload">
                                                <input 
                                                    type="file" 
                                                    className="ar-file-input"
                                                    accept="image/*"
                                                    onChange={(e) => setAccomplishmentProof(e.target.files[0])}
                                                    required
                                                />
                                                <div className="ar-upload-placeholder">
                                                    {accomplishmentProof ? accomplishmentProof.name : 'INSERT IMG...'}
                                                </div>
                                            </div>
                                        </div>

                                        <div className="modal-footer">
                                            <button 
                                                type="submit"
                                                className="ar-btn ar-btn-submit"
                                                disabled={isSubmitting}
                                            >
                                                {isSubmitting ? 'Submitting...' : 'Submit Report'}
                                            </button>
                                        </div>
                                    </form>
                                </div>
                            </>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default AcceptedReport;

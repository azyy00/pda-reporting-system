import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import './styles/report.css';
import { motion } from 'framer-motion';
import { apiUrl } from '../utils/api.js';

const ListReport = ({ currentUser }) => {
    const [reports, setReports] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [isRefreshing, setIsRefreshing] = useState(false);
    const navigate = useNavigate();

    const fetchReports = useCallback(async () => {
        try {
            const response = await fetch(apiUrl('/api/reports'));
            const data = await response.json();
            
            // Filter out reports that are already accepted, working, or completed
            const availableReports = data.filter(report => 
                !report.status || 
                (report.status !== 'working' && report.status !== 'completed')
            );
            
            setReports(availableReports);
            setError(null);
            setLoading(false);
        } catch (err) {
            setError('Failed to load reports');
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchReports();
    }, [fetchReports]);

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
                        status: report.status,
                        service_description: report.service_description || report.description
                    }
                }
            });
        } else {
            alert('Location information not available');
        }
    };

    const handleAcceptJob = async (report) => {
        try {
            // Check if user exists and has an ID
            if (!currentUser || !currentUser.id) {
                alert('Please log in again to accept jobs.');
                navigate('/login');
                return;
            }

            const response = await fetch(apiUrl(`/api/reports/${report.id}/accept`), {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    plumberId: currentUser.id
                })
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || 'Failed to accept job');
            }

            setReports((currentReports) => currentReports.filter((currentReport) => currentReport.id !== report.id));
            alert('Job accepted successfully!');
            
        } catch (error) {
            console.error('Error accepting job:', error);
            if (error.message.includes('log in')) {
                navigate('/login');
            } else {
                alert(error.message || 'Failed to accept job. Please try again.');
            }
        }
    };

    const handleRefresh = async () => {
        setIsRefreshing(true);
        await fetchReports();
        setIsRefreshing(false);
    };

    if (loading) return (
        <div className="plumber-screen plumber-reports-container">
            <div className="plumber-loading-card plumber-loading-state">
                <div className="spinner" />
                <p>Loading incoming reports...</p>
            </div>
        </div>
    );

    if (error) return (
        <div className="plumber-screen plumber-reports-container">
            <div className="plumber-error-card plumber-error-state">
                <i className="bi bi-exclamation-triangle-fill"></i>
                <p>{error}</p>
                <button onClick={fetchReports} className="plumber-screen-ghost">
                    <i className="bi bi-arrow-clockwise me-2"></i>
                    Retry
                </button>
            </div>
        </div>
    );

    return (
        <div className="plumber-screen plumber-reports-container plumber-requests-screen">
            <header className="plumber-screen-header plumber-reports-header">
                <div className="plumber-reports-topline">
                    <span className="plumber-screen-kicker">
                        <i className="bi bi-lightning-charge-fill"></i>
                        Mobile dispatch
                    </span>
                    <div className="plumber-screen-actions plumber-reports-actions">
                        <span className="plumber-screen-chip">
                            <i className="bi bi-bell-fill"></i>
                            {reports.length} Open
                        </span>
                        <button className="plumber-screen-ghost" onClick={handleRefresh} disabled={isRefreshing}>
                            <i className={`bi bi-arrow-clockwise ${isRefreshing ? 'spin' : ''} me-2`}></i>
                            {isRefreshing ? 'Refreshing' : 'Refresh'}
                        </button>
                    </div>
                </div>
                <div className="plumber-screen-title plumber-reports-title">
                    <h1>Available Reports</h1>
                    <p>Review new incidents, open the map, and accept the next field job.</p>
                </div>
            </header>

            <section className="plumber-summary-card">
                <div className="plumber-summary-grid">
                    <div className="plumber-summary-stat">
                        <span>Available</span>
                        <strong>{reports.length}</strong>
                    </div>
                    <div className="plumber-summary-stat">
                        <span>Priority</span>
                        <strong>{reports.length > 0 ? 'Ready now' : 'Clear board'}</strong>
                    </div>
                    <div className="plumber-summary-stat">
                        <span>Signed in</span>
                        <strong>{currentUser?.username || 'Plumber'}</strong>
                    </div>
                </div>
            </section>

            <div className="plumber-reports-list">
                {reports?.map((report) => (
                    <motion.div 
                        key={`report-${report.id}`}
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.3 }}
                        className="plumber-report-list-item">
                        <div className="plumber-report-body">
                            <div className="plumber-report-header compact row-style">
                                <div className="plumber-report-title-group">
                                    <div className="plumber-report-row-heading">
                                        <h2>{report['nature of service'] || 'Service request'}</h2>
                                        <div className="plumber-report-date row-date">
                                            <i className="bi bi-calendar-event"></i>
                                            {new Date(report.date).toLocaleDateString()}
                                        </div>
                                    </div>
                                    <p className="plumber-report-row-meta">
                                        {report.client_name}
                                        {report.address ? ` - ${report.address}` : ''}
                                    </p>
                                </div>
                            </div>

                            <div className="plumber-report-actions compact row-actions">
                                <button 
                                    onClick={() => handleViewLocation(report)}
                                    className="plumber-btn-primary row-button row-button-outline"
                                >
                                    View in map
                                </button>
                                <button 
                                    onClick={() => handleAcceptJob(report)}
                                    className="plumber-btn-success row-button"
                                >
                                    Accept Job
                                </button>
                            </div>
                        </div>
                    </motion.div>
                ))}
            </div>

            {reports.length === 0 && (
                <div className="plumber-empty-card plumber-empty-state">
                    <i className="bi bi-inbox"></i>
                    <h2>No Pending Reports</h2>
                    <p>New incidents will appear here as soon as dispatch creates them.</p>
                </div>
            )}
        </div>
    );
};

export default ListReport;

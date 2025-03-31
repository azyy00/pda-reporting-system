import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import './styles/report.css';
import { motion } from 'framer-motion';

const ListReport = () => {
    const [reports, setReports] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const navigate = useNavigate();

    // Add state for user info
    const [user, setUser] = useState(null);
    
    useEffect(() => {
        // Check for user data when component mounts
        const userData = localStorage.getItem('user');
        if (userData) {
            const parsedUser = JSON.parse(userData);
            setUser(parsedUser);
        }
    }, []);

    useEffect(() => {
        fetchReports();
    }, []);

    const fetchReports = async () => {
        try {
            const response = await fetch('http://localhost:5000/api/reports');
            const data = await response.json();
            
            // Filter out reports that are already accepted, working, or completed
            const availableReports = data.filter(report => 
                !report.status || 
                (report.status !== 'working' && report.status !== 'completed')
            );
            
            setReports(availableReports);
            setLoading(false);
        } catch (err) {
            setError('Failed to load reports');
            setLoading(false);
        }
    };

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
            if (!user || !user.id) {
                alert('Please log in again to accept jobs.');
                navigate('/login');
                return;
            }

            const response = await fetch(`http://localhost:5000/api/reports/${report.id}/accept`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    plumberId: user.id
                })
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || 'Failed to accept job');
            }

            setReports(reports.filter(r => r.id !== report.id));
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

    if (loading) return <div className="loading-container"><div className="spinner" /></div>;
    if (error) return <div className="error-container">{error}</div>;

    return (
        <div className="plumber-reports-container">
            <header className="plumber-reports-header">
                <div className="d-flex align-items-center gap-2">
                    <i className="bi bi-clipboard-check text-primary"></i>
                    <h1>List of Reports</h1>
                </div>
                <div className="plumber-report-count">
                    <i className="bi bi-bell-fill me-1"></i>
                    {reports.length} New
                </div>
            </header>

            <div className="plumber-reports-grid">
                {reports?.map((report) => (
                    <motion.div 
                        key={`report-${report.id}`}
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.3 }}
                        className="plumber-report-card">

   
                    {report.proof && (
                            <div className="proof-image-container">
                                <img 
                                   src={report.proof.startsWith('data:') ? report.proof : `data:image/jpeg;base64,${report.proof}`}
                                   alt="Service request proof" 
                                   className="proof-thumbnail"
                                   onError={(e) => {
                                       e.target.onerror = null;
                                       e.target.src = 'fallback-image-url.jpg'; // Add a fallback image
                                   }}
                                />
                            </div>
                        )}
                        
                        <div className="plumber-report-header">
                            <h2>{report.client_name}</h2>
                            <span className="plumber-priority-badge">
                                <i className="bi bi-clock-history me-1"></i>
                                New
                            </span>
                        </div>

                        <div className="plumber-report-content">
                            <p className="service-type">
                                <i className="bi bi-tools me-1"></i>
                                {report['nature of service']}
                            </p>
                            <div className="report-info">
                                <div className="d-flex align-items-center gap-2">
                                    <i className="bi bi-geo-alt text-primary"></i>
                                    <span>{report.address}</span>
                                </div>
                                <div className="d-flex align-items-center gap-2">
                                    <i className="bi bi-telephone text-primary"></i>
                                    <span>{report['contact no.']}</span>
                                </div>
                            </div>
                        </div>

                        <div className="plumber-report-actions">
                            <button 
                                onClick={() => handleViewLocation(report)}
                                className="plumber-btn-primary"
                            >
                                <i className="bi bi-map me-1"></i>
                                View Location
                            </button>
                            <button 
                                onClick={() => handleAcceptJob(report)}
                                className="plumber-btn-success"
                            >
                                <i className="bi bi-check2-circle me-1"></i>
                                Accept Job
                            </button>
                        </div>
                    </motion.div>
                ))}
            </div>

            {reports.length === 0 && (
                <div className="text-center p-4">
                    <i className="bi bi-inbox text-muted" style={{ fontSize: '2rem' }}></i>
                    <p className="text-muted mt-2">No pending reports</p>
                </div>
            )}
        </div>
    );
};

export default ListReport;
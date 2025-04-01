import React, { useState, useEffect, useRef } from 'react';
import 'bootstrap/dist/css/bootstrap.min.css';
import './styles/approved-report.css'; // Updated import path
import ReportNav from './ReportNav.js';

const ApprovedReports = () => {
    const [approvedReports, setApprovedReports] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [searchTerm, setSearchTerm] = useState('');
    const [sortConfig, setSortConfig] = useState({ key: 'date', direction: 'desc' });
    const [selectedReport, setSelectedReport] = useState(null);
    const [isRefreshing, setIsRefreshing] = useState(false);
    const printRef = useRef(null);
    const [refreshTrigger, setRefreshTrigger] = useState(0);

    useEffect(() => {
        fetchApprovedReports();
    }, [refreshTrigger]);

    const fetchApprovedReports = async () => {
        setIsRefreshing(true);
        try {
            const response = await fetch('http://localhost:5000/api/approved-reports', {
                headers: {
                    'Cache-Control': 'no-cache, no-store, must-revalidate',
                    'Pragma': 'no-cache',
                    'Expires': '0'
                }
            });
            if (!response.ok) throw new Error('Failed to fetch approved reports');
            const data = await response.json();
            setApprovedReports(data);
            setError(null);
        } catch (error) {
            setError(error.message);
        } finally {
            setIsRefreshing(false);
            setLoading(false);
        }
    };

    const sortData = (key) => {
        setSortConfig({
            key,
            direction: sortConfig.key === key && sortConfig.direction === 'asc' ? 'desc' : 'asc'
        });
    };

    const filteredReports = approvedReports.filter(report => 
        Object.values(report).some(value => 
            String(value).toLowerCase().includes(searchTerm.toLowerCase())
        )
    );

    const sortedReports = [...filteredReports].sort((a, b) => {
        if (sortConfig.key === 'date') {
            return sortConfig.direction === 'asc' 
                ? new Date(a.date) - new Date(b.date)
                : new Date(b.date) - new Date(a.date);
        }
        return sortConfig.direction === 'asc'
            ? String(a[sortConfig.key]).localeCompare(String(b[sortConfig.key]))
            : String(b[sortConfig.key]).localeCompare(String(a[sortConfig.key]));
    });

    const handlePrintReport = (report) => {
        setSelectedReport(report);
        const printContent = document.createElement('div');
        printContent.innerHTML = `
            <div style="padding: 20px;">
                <h2 style="text-align: center; margin-bottom: 20px;">Maintenance Report</h2>
                <div style="margin-bottom: 20px;">
                    <h4>Client Information</h4>
                    <p><strong>Name:</strong> ${report.client_name}</p>
                    <p><strong>Address:</strong> ${report.address}</p>
                    <p><strong>Contact:</strong> ${report.contact_no}</p>
                </div>
                <div style="margin-bottom: 20px;">
                    <h4>Service Details</h4>
                    <p><strong>Date:</strong> ${new Date(report.date).toLocaleDateString()}</p>
                    <p><strong>Service Type:</strong> ${report.nature_of_service}</p>
                    <p><strong>Description:</strong> ${report.service_description}</p>
                </div>
                <div style="margin-bottom: 20px;">
                    <h4>Service Completion</h4>
                    <p><strong>Departure Time:</strong> ${report.departure_time}</p>
                    <p><strong>Arrival Time:</strong> ${report.arrival_time}</p>
                    <p><strong>Accomplish Date:</strong> ${new Date(report.accomplish_date).toLocaleDateString()}</p>
                </div>
            </div>
        `;

        const printWindow = window.open('', '', 'height=600,width=800');
        printWindow.document.write('<html><head><title>Print Report</title>');
        printWindow.document.write('</head><body>');
        printWindow.document.write(printContent.innerHTML);
        printWindow.document.write('</body></html>');
        printWindow.document.close();
        printWindow.print();
    };

    const handleRefresh = () => {
        setIsRefreshing(true);
        fetchApprovedReports()
            .then(() => {
                // Successfully refreshed
                setIsRefreshing(false);
            })
            .catch((error) => {
                console.error('Error refreshing:', error);
                setIsRefreshing(false);
                setError('Failed to refresh reports');
            });
    };

    const highlightText = (text, searchTerm) => {
        if (!searchTerm) return text;
        const parts = String(text).split(new RegExp(`(${searchTerm})`, 'gi'));
        return parts.map((part, index) => 
            part.toLowerCase() === searchTerm.toLowerCase() ? 
                <span key={index} className="highlight">{part}</span> : part
        );
    };

    if (loading) {
        return (
            <div className="loading-container">
                <div className="spinner-border text-primary" role="status">
                    <span className="visually-hidden">Loading...</span>
                </div>
                <p className="mt-2">Loading approved reports...</p>
            </div>
        );
    }

    if (error) {
        return (
            <div className="alert alert-danger m-4" role="alert">
                <i className="bi bi-exclamation-triangle-fill me-2"></i>
                {error}
            </div>
        );
    }

    return (
        <div className="d-flex">
            <ReportNav />
            <div className="approved-reports-container" style={{ marginLeft: '250px', width: 'calc(100% - 250px)' }}>
                <div className="header-section">
                    <div className="d-flex justify-content-between align-items-center mb-4">
                        <h2 className="text-primary mb-0">
                            <i className="bi bi-check-circle-fill me-2"></i>
                            Approved Reports
                        </h2>
                        <div className="header-controls d-flex align-items-center gap-3">
                            <form className="d-flex" role="search" onSubmit={(e) => {
                                e.preventDefault();
                            }}>
                                <input
                                    className="form-control me-2"
                                    type="search"
                                    placeholder="Search by client name, address, service, or any other field..."
                                    aria-label="Search reports"
                                    value={searchTerm}
                                    onChange={(e) => setSearchTerm(e.target.value)}
                                    style={{ minWidth: "400px" }}
                                />
                                <button 
                                    className="btn" 
                                    type="submit" 
                                    style={{ 
                                        border: 'none',
                                        padding: '12px'  // Reduced padding
                                    }}
                                >
                                    <i className="bi bi-search text-primary"></i>
                                </button>
                            </form>
                            <button 
                                className="btn btn-primary refresh-button"
                                onClick={handleRefresh}
                                disabled={isRefreshing}
                                aria-label="Refresh reports"
                            >
                                <div className="d-flex align-items-center gap-2">
                                    <i className={`bi bi-arrow-clockwise ${isRefreshing ? 'spin' : ''}`}></i>
                                    <span>{isRefreshing ? 'Refreshing...' : 'Refresh'}</span>
                                </div>
                            </button>
                        </div>
                    </div>
                    <div className="search-info-container">
                        <div className="alert alert-info mb-0" role="alert">
                            <i className="bi bi-info-circle-fill me-2"></i>
                            Showing {sortedReports.length} of {approvedReports.length} reports
                            {searchTerm && (
                                <span className="ms-2">
                                    (Filtered by: "{searchTerm}")
                                </span>
                            )}
                        </div>
                    </div>
                </div>

                <div className="table-responsive">
                    <table className="table table-hover">
                        <thead className="table-light">
                            <tr>
                                <th onClick={() => sortData('client_name')} className="sortable-header">
                                    Client Name {sortConfig.key === 'client_name' && (
                                        <i className={`bi bi-arrow-${sortConfig.direction === 'asc' ? 'up' : 'down'}`}></i>
                                    )}
                                </th>
                                <th>Address</th>
                                <th>Contact No.</th>
                                <th onClick={() => sortData('date')} className="sortable-header">
                                    Date {sortConfig.key === 'date' && (
                                        <i className={`bi bi-arrow-${sortConfig.direction === 'asc' ? 'up' : 'down'}`}></i>
                                    )}
                                </th>
                                <th>Description</th>
                                <th>Service</th>
                                <th>Incident Image</th>
                                <th>Service Time</th>
                                <th>Accomplish Date</th>
                                <th>Accomplish Proof</th>
                                <th>Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {sortedReports.map((report, index) => (
                                <tr key={index} className="align-middle">
                                    <td>{highlightText(report.client_name, searchTerm)}</td>
                                    <td>{highlightText(report.address, searchTerm)}</td>
                                    <td>{highlightText(report.contact_no, searchTerm)}</td>
                                    <td>{new Date(report.date).toLocaleDateString()}</td>
                                    <td>{highlightText(report.service_description, searchTerm)}</td>
                                    <td>{highlightText(report.nature_of_service, searchTerm)}</td>
                                    <td>
                                        {report.proof && (
                                            <img 
                                                src={report.proof.startsWith('data:') ? report.proof : `data:image/jpeg;base64,${report.proof}`}
                                                alt="Incident"
                                                className="img-thumbnail"
                                                style={{ maxWidth: '50px', cursor: 'pointer' }}
                                                onClick={() => {
                                                    const newWindow = window.open();
                                                    newWindow.document.write(`
                                                        <!DOCTYPE html>
                                                        <html>
                                                            <head>
                                                                <title>Incident Image</title>
                                                                <style>
                                                                    body { 
                                                                        margin: 0; 
                                                                        display: flex; 
                                                                        justify-content: center; 
                                                                        align-items: center; 
                                                                        min-height: 100vh; 
                                                                        background: #000;
                                                                    }
                                                                    img { 
                                                                        max-width: 95vw; 
                                                                        max-height: 95vh; 
                                                                        object-fit: contain;
                                                                    }
                                                                </style>
                                                            </head>
                                                            <body>
                                                                <img src="${report.proof.startsWith('data:') ? report.proof : `data:image/jpeg;base64,${report.proof}`}" 
                                                                     alt="Incident Image">
                                                            </body>
                                                        </html>
                                                    `);
                                                }}
                                                onError={(e) => {
                                                    console.error('Error loading image:', e);
                                                    e.target.src = 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" width="50" height="50"><rect width="50" height="50" fill="%23ddd"/><text x="50%" y="50%" text-anchor="middle" dy=".3em" fill="%23555">Error</text></svg>';
                                                }}
                                            />
                                        )}
                                    </td>
                                    <td>
                                        <small>
                                            <div><strong>Departure:</strong> {report.departure_time}</div>
                                            <div><strong>Arrival:</strong> {report.arrival_time}</div>
                                        </small>
                                    </td>
                                    <td>{new Date(report.accomplish_date).toLocaleDateString()}</td>
                                    <td>
                                        {report.accomplish_proof && (
                                            <img 
                                                src={report.accomplish_proof.startsWith('data:') ? report.accomplish_proof : `data:image/jpeg;base64,${report.accomplish_proof}`}
                                                alt="Accomplish Proof"
                                                className="img-thumbnail"
                                                style={{ maxWidth: '50px', cursor: 'pointer' }}
                                                onClick={() => {
                                                    const newWindow = window.open();
                                                    newWindow.document.write(`
                                                        <!DOCTYPE html>
                                                        <html>
                                                            <head>
                                                                <title>Accomplish Proof</title>
                                                                <style>
                                                                    body { 
                                                                        margin: 0; 
                                                                        display: flex; 
                                                                        justify-content: center; 
                                                                        align-items: center; 
                                                                        min-height: 100vh; 
                                                                        background: #000;
                                                                    }
                                                                    img { 
                                                                        max-width: 95vw; 
                                                                        max-height: 95vh; 
                                                                        object-fit: contain;
                                                                    }
                                                                </style>
                                                            </head>
                                                            <body>
                                                                <img src="${report.accomplish_proof.startsWith('data:') ? report.accomplish_proof : `data:image/jpeg;base64,${report.accomplish_proof}`}" 
                                                                     alt="Accomplish Proof">
                                                            </body>
                                                        </html>
                                                    `);
                                                }}
                                                onError={(e) => {
                                                    console.error('Error loading image:', e);
                                                    e.target.src = 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" width="50" height="50"><rect width="50" height="50" fill="%23ddd"/><text x="50%" y="50%" text-anchor="middle" dy=".3em" fill="%23555">Error</text></svg>';
                                                }}
                                            />
                                        )}
                                    </td>
                                    <td>
                                        <button 
                                            className="btn btn-sm btn-primary"
                                            onClick={() => handlePrintReport(report)}
                                            title="Print Report"
                                        >
                                            <i className="bi bi-printer"></i>
                                        </button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>

                <div className="d-none">
                    <div id="printable-content" ref={printRef}>
                        {selectedReport && (
                            <div className="print-layout">
                                {/* Print content will be styled separately */}
                            </div>
                        )}
                    </div>
                </div>

                {sortedReports.length === 0 && (
                    <div className="no-reports-message">
                        <i className="bi bi-inbox-fill"></i>
                        <p>No matching reports found</p>
                    </div>
                )}
            </div>
        </div>
    );
};

export default ApprovedReports;

